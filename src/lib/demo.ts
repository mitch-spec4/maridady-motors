import "server-only";
import { randomBytes } from "node:crypto";
import { demoApplicant, demoDealers, demoSeller, isDemoId } from "@/data/demo-dealers";
import { hashPassword } from "@/lib/accounts/password";
import { createUser, eraseUserAndData, getUserById, listUsers } from "@/lib/accounts/store";
import { deleteLead, listLeads, saveLead, type Lead } from "@/lib/leads";
import { listPaths, putJson, remove } from "@/lib/storage";
import { demoVehicles } from "@/lib/stock/seed";
import { DEMO_REMOVED, deleteStock, isInitialised, readAllStock, writeStock } from "@/lib/stock/store";
import { vehicleTitle } from "@/lib/stock/types";

/**
 * Demo content: the demo dealers and seller (fixed ids starting d3d0), their listings (demo: true) and sample
 * enquiries (demo: true). Removal only ever touches records carrying those markers, so real stock, members and
 * customer enquiries are never deleted, including real visitors' enquiries about demo cars.
 */
export async function demoCounts() {
  const [stock, users, leads] = await Promise.all([readAllStock(), listUsers().catch(() => []), listLeads().catch(() => [] as Lead[])]);
  return {
    vehicles: stock.filter((v) => v.demo).length,
    accounts: users.filter((u) => u.demo).length,
    enquiries: leads.filter((l) => l.demo).length,
    builtIn: demoVehicles.length,
    initialised: await isInitialised(),
  };
}

const buyers = [
  ["Brian Ochieng", "0700 000 101"], ["Faith Wambui", "0700 000 102"], ["Kevin Mutua", "0700 000 103"], ["Sharon Chebet", "0700 000 104"],
  ["Dennis Kiplagat", "0700 000 105"], ["Esther Nyambura", "0700 000 106"], ["Hassan Abdi", "0700 000 107"], ["Joyce Atieno", "0700 000 108"],
  ["Collins Kimani", "0700 000 109"], ["Ann Wairimu", "0700 000 110"], ["Victor Omondi", "0700 000 111"], ["Purity Jepkosgei", "0700 000 112"],
] as const;

/** Creates the demo accounts (one shared password, returned once), restores missing demo listings and adds sample enquiries. */
export async function loadDemo() {
  if (!(await isInitialised())) throw new Error("Import the listings first (Admin → Stock), then load the demo content.");
  if (process.env.DEMO_INVENTORY === "off") throw new Error("The demo inventory is switched off on this site (DEMO_INVENTORY=off).");
  await remove(DEMO_REMOVED).catch(() => undefined);
  const password = randomBytes(9).toString("base64url");
  const passwordHash = await hashPassword(password);
  let accounts = 0;
  const people = [
    ...demoDealers.map((d) => ({ id: d.id, name: d.name, email: d.email, phone: "0700 000 200", type: "dealer" as const, company: d.company, location: d.location })),
    { id: demoSeller.id, name: demoSeller.name, email: demoSeller.email, phone: "0700 000 201", type: "seller" as const, location: demoSeller.location },
    { id: demoApplicant.id, name: demoApplicant.name, email: demoApplicant.email, phone: "0700 000 202", type: "seller" as const, company: demoApplicant.company, dealerRequested: true },
  ];
  for (const p of people) {
    if (await getUserById(p.id)) continue;
    const made = await createUser({ ...p, passwordHash, demo: true });
    if (made !== "email-taken") accounts++;
  }
  // Existing demo accounts get the new password too, so the admin always has a working one.
  for (const p of people) {
    const u = await getUserById(p.id);
    if (u?.demo) await putJson(`users/${u.id}.json`, { ...u, passwordHash }, { overwrite: true });
  }

  let vehicles = 0;
  const stock = await readAllStock({ withDemo: true });
  for (const v of demoVehicles) {
    if (stock.some((x) => x.slug === v.slug)) continue;
    await putJson(`stock/${v.slug}.json`, v, { overwrite: false }).catch(() => undefined);
    vehicles++;
  }

  let enquiries = 0;
  const existing = (await listLeads()).filter((l) => l.demo).length;
  if (existing === 0) {
    const live = demoVehicles.filter((v) => v.status === "published" && v.ownerId && demoDealers.some((d) => d.id === v.ownerId));
    const statuses: Lead["status"][] = ["new", "new", "contacted", "new", "completed", "lost"];
    for (let i = 0; i < Math.min(24, live.length); i++) {
      const v = live[(i * 7) % live.length];
      const [name, phone] = buyers[i % buyers.length];
      const at = new Date(Date.now() - (i + 1) * 9 * 3_600_000).toISOString();
      await saveLead({
        id: randomBytes(5).toString("hex").toUpperCase(),
        kind: "vehicle",
        label: "Vehicle enquiry",
        name,
        email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
        phone,
        summary: vehicleTitle(v),
        receivedAt: at,
        status: statuses[i % statuses.length],
        timeline: [],
        updatedAt: at,
        dealerId: v.ownerId,
        demo: true,
      });
      enquiries++;
    }
  }
  return { password, accounts, vehicles, enquiries, emails: people.map((p) => p.email) };
}

/** Removes demo listings, demo accounts (and their uploads and notifications) and demo enquiries. Nothing else. */
export async function removeDemo() {
  // Until the listings are imported the site shows the built-in data, which cannot be edited: import first.
  if (!(await isInitialised())) throw new Error("Import the listings first (Admin → Stock), then remove the demo content.");
  let vehicles = 0;
  let accounts = 0;
  let enquiries = 0;
  for (const v of (await readAllStock({ withDemo: true })).filter((x) => x.demo)) {
    await deleteStock(v.slug);
    vehicles++;
  }
  // A real (non-demo) car that was assigned to a demo account goes back to Maridady stock instead of being deleted.
  for (const v of (await readAllStock()).filter((x) => !x.demo && isDemoId(x.ownerId))) {
    const { ownerId: _gone, ...rest } = v;
    void _gone;
    await writeStock({ ...rest, source: "maridady", updatedAt: new Date().toISOString() });
  }
  for (const u of (await listUsers()).filter((x) => x.demo && isDemoId(x.id))) {
    if (await eraseUserAndData(u.id)) accounts++;
  }
  for (const l of (await listLeads()).filter((x) => x.demo)) {
    await deleteLead(l.id);
    enquiries++;
  }
  // Notifications and enquiry pointers kept for demo ids even where no account existed.
  for (const id of [...demoDealers.map((d) => d.id), demoSeller.id, demoApplicant.id]) {
    for (const p of [...(await listPaths(`notifications/${id}/`)), ...(await listPaths(`lead-dealer/${id}/`))]) await remove(p);
  }
  await putJson(DEMO_REMOVED, { at: new Date().toISOString() }, { overwrite: true });
  return { vehicles, accounts, enquiries };
}
