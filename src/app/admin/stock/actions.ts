"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { actorName, audit } from "@/lib/audit";
import { listingFeeProduct } from "@/lib/payments/store";
import { parseCsv } from "@/lib/csv";
import { notify } from "@/lib/notify";
import { importSnapshot, isInitialised, readStock, writeStock } from "@/lib/stock/store";
import { createListing, eraseListing, setStatus, updateListing } from "@/lib/stock/service";
import { echoValues, parseListing, PLACEHOLDER_IMAGE } from "@/lib/stock/validate";
import { feeDue, vehicleTitle, type ListingStatus, type Vehicle } from "@/lib/stock/types";
import { getUserById } from "@/lib/accounts/store";
import type { ListingState } from "@/components/stock/ListingForm";

const STATUSES: ListingStatus[] = ["pending", "published", "reserved", "rejected", "sold", "hidden"];
const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string).trim() : "");
const dayEnd = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T23:59:59.000Z` : undefined);

/** Creates (slug = null) or edits any listing as staff. */
export async function adminSaveListingAction(slug: string | null, _prev: ListingState, fd: FormData): Promise<ListingState> {
  const admin = await requirePerm("stock");
  const { fields, errors } = parseListing(fd, { admin: true, ownerKey: "maridady" });
  if (!fields) return { errors, values: echoValues(fd), nonce: Date.now() };

  const status = STATUSES.includes(str(fd, "status") as ListingStatus) ? (str(fd, "status") as ListingStatus) : "published";
  const patch = {
    status,
    featured: fd.get("featured") === "on",
    featuredUntil: dayEnd(str(fd, "featuredUntil")),
    importOffer: fd.get("importOffer") === "on",
    rejectionReason: status === "rejected" ? str(fd, "rejectionReason").slice(0, 300) || undefined : undefined,
  };

  if (slug) {
    const existing = await readStock(slug);
    if (!existing) return { message: "That listing could not be found." };
    // Publishing a listing whose fee is unpaid from this form waives the fee, and says so in the activity log.
    const waive = status !== "pending" && status !== "rejected" && feeDue(existing, (await listingFeeProduct()).active);
    await updateListing(existing, fields, waive ? { ...patch, listingFee: { status: "waived", by: actorName(admin), at: new Date().toISOString() } } : patch);
    if (waive) await audit(admin, "Waived listing fee", vehicleTitle(existing));
    await audit(admin, "Edited listing", vehicleTitle(existing), `${existing.status} → ${status}`);
  } else {
    const v = await createListing(fields, { source: "maridady", ...patch });
    await audit(admin, "Created listing", vehicleTitle(v), status);
  }
  updateTag("stock");
  redirect("/admin/stock?saved=1");
}

const verdict: Partial<Record<ListingStatus, string>> = {
  published: "was approved and is now live",
  rejected: "needs changes before it can go live",
  reserved: "is now marked as reserved",
  sold: "is now marked as sold",
};

export async function setStatusAction(fd: FormData) {
  const admin = await requirePerm("stock");
  const status = str(fd, "status") as ListingStatus;
  if (status === "published") {
    const v = await readStock(str(fd, "slug"));
    if (v && feeDue(v, (await listingFeeProduct()).active)) redirect("/admin/stock?fee=unpaid");
  }
  if (STATUSES.includes(status)) {
    const reason = status === "rejected" ? str(fd, "reason").slice(0, 300) || undefined : undefined;
    const v = await setStatus(str(fd, "slug"), status, status === "rejected" ? { rejectionReason: reason } : {});
    if (v) {
      await audit(admin, `Marked listing ${status}`, vehicleTitle(v), reason ?? "");
      if (verdict[status]) await notify(v.ownerId, `Your listing ${vehicleTitle(v)} ${verdict[status]}${reason ? `: ${reason}` : "."}`, "/account");
    }
    updateTag("stock");
  }
  redirect("/admin/stock");
}

/** Lets a member's listing be approved without its listing fee (for example paid in cash, or a goodwill gesture). */
export async function waiveFeeAction(fd: FormData) {
  const admin = await requirePerm("stock");
  const v = await readStock(str(fd, "slug"));
  if (v?.listingFee?.status === "unpaid") {
    const now = new Date().toISOString();
    await writeStock({ ...v, listingFee: { status: "waived", by: actorName(admin), at: now }, updatedAt: now });
    await audit(admin, "Waived listing fee", vehicleTitle(v));
    await notify(v.ownerId, `The listing fee for ${vehicleTitle(v)} was waived. Your listing is now waiting for review.`, "/account");
    updateTag("stock");
  }
  redirect("/admin/stock");
}

/** Assigns a vehicle to a dealer or seller account, or back to Maridady's own stock (empty owner). */
export async function assignOwnerAction(fd: FormData) {
  const admin = await requirePerm("stock");
  const v = await readStock(str(fd, "slug"));
  if (!v) redirect("/admin/stock");
  const ownerId = str(fd, "ownerId");
  const owner = ownerId ? await getUserById(ownerId) : null;
  if (ownerId && !owner) redirect(`/admin/stock/${v.slug}?owner=missing`);
  const { ownerId: previous, ...rest } = v;
  const next: Vehicle = { ...rest, ...(owner ? { ownerId: owner.id } : {}), source: owner ? (owner.type === "dealer" ? "dealer" : "seller") : "maridady", updatedAt: new Date().toISOString() };
  await writeStock(next);
  const title = vehicleTitle(v);
  await audit(admin, "Assigned listing", title, owner ? `to ${owner.company || owner.name} (${owner.email})` : "to Maridady stock");
  if (owner && owner.id !== previous) await notify(owner.id, `${title} was added to your account by Maridady Motors.`, "/account#listings");
  if (previous && previous !== owner?.id) await notify(previous, `${title} was moved off your account by Maridady Motors.`, "/account");
  updateTag("stock");
  updateTag("dealers");
  redirect(`/admin/stock/${v.slug}?assigned=1`);
}

export async function deleteStockAction(fd: FormData) {
  const admin = await requirePerm("stock");
  const v = await readStock(str(fd, "slug"));
  if (v) {
    await eraseListing(v.slug);
    await audit(admin, "Deleted listing", vehicleTitle(v));
  }
  updateTag("stock");
  redirect("/admin/stock");
}

export async function importSnapshotAction() {
  const admin = await requirePerm("stock");
  const r = await importSnapshot();
  await audit(admin, "Imported the original listing snapshot", "", `${r.added} added`);
  updateTag("stock");
  redirect("/admin/stock?imported=1");
}

export type ImportState = { ok?: string; errors?: string[] };

const CSV_FIELDS = ["make", "model", "year", "price", "mileage", "transmission", "fuel", "body", "colour", "engineCc", "seats", "condition", "duty", "interior", "location", "description"];

/** Bulk-creates listings from a CSV. All rows are checked first; nothing is saved unless every row is valid. */
export async function importCsvAction(_prev: ImportState, fd: FormData): Promise<ImportState> {
  const admin = await requirePerm("stock");
  if (!(await isInitialised())) return { errors: ["Import the original listings first, then add more."] };
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { errors: ["Choose a CSV file."] };
  if (file.size > 1_000_000) return { errors: ["That file is larger than 1 MB."] };

  const [header, ...rows] = parseCsv(await file.text());
  if (!header || rows.length === 0) return { errors: ["The file has no rows."] };
  if (rows.length > 200) return { errors: ["Import at most 200 vehicles at a time."] };
  const cols = header.map((h) => h.trim().toLowerCase());

  const ready: { fields: NonNullable<ReturnType<typeof parseListing>["fields"]>; status: ListingStatus; featured: boolean }[] = [];
  const errors: string[] = [];
  rows.forEach((r, i) => {
    const get = (k: string) => (r[cols.indexOf(k.toLowerCase())] ?? "").trim();
    const f = new FormData();
    for (const k of CSV_FIELDS) f.set(k, get(k));
    for (const x of get("features").split(/[;|]/).map((s) => s.trim()).filter(Boolean)) f.append("features", x);
    f.set("images", JSON.stringify([PLACEHOLDER_IMAGE])); // photos are added afterwards by editing the listing
    const { fields, errors: e } = parseListing(f, { admin: true, ownerKey: "maridady" });
    const status = get("status") as ListingStatus;
    if (!fields) errors.push(`Row ${i + 2}: ${Object.values(e)[0] ?? "invalid"}`);
    else ready.push({ fields, status: STATUSES.includes(status) ? status : "pending", featured: /^(1|yes|true)$/i.test(get("featured")) });
  });
  if (errors.length) return { errors: [...errors.slice(0, 10), ...(errors.length > 10 ? [`…and ${errors.length - 10} more.`] : [])] };

  for (let i = 0; i < ready.length; i += 10) {
    await Promise.all(ready.slice(i, i + 10).map((r) => createListing(r.fields, { source: "maridady", status: r.status, featured: r.featured })));
  }
  await audit(admin, "Imported listings from CSV", "", `${ready.length} vehicles`);
  updateTag("stock");
  return { ok: `Imported ${ready.length} vehicle${ready.length === 1 ? "" : "s"}. Open each one to add photos before publishing.` };
}
