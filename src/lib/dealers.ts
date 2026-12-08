import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { demoDealers } from "@/data/demo-dealers";
import { getContact } from "@/lib/content";
import { getUserById, listUsers, type User } from "@/lib/accounts/store";
import { demoActive } from "@/lib/stock/store";

/** What the public may see about a dealer: business details only, never their email or account data. */
export type DealerProfile = { id: string; company: string; location: string | null; phone: string; about?: string; demo: boolean; since: string };

const fromUser = (u: User): DealerProfile => ({
  id: u.id,
  company: u.company || u.name,
  location: u.location ?? null,
  phone: u.phone,
  demo: Boolean(u.demo),
  since: u.createdAt,
});

const demoProfile = (id: string, phone: string): DealerProfile | null => {
  const d = demoDealers.find((x) => x.id === id);
  return d ? { id: d.id, company: d.company, location: d.location, phone, about: d.about, demo: true, since: "2026-01-01T00:00:00.000Z" } : null;
};

/** An approved, active dealer by id; demo dealers resolve even before their accounts exist. */
export async function getDealer(id: string): Promise<DealerProfile | null> {
  "use cache";
  cacheTag("dealers");
  cacheLife("days");
  if (!/^[a-f0-9]{16}$/.test(id)) return null;
  const sales = (await getContact()).phone;
  const u = await getUserById(id).catch(() => null);
  if (u) {
    if (u.type !== "dealer" || u.suspended) return null;
    const p = fromUser(u);
    if (!u.demo) return p;
    return (await demoActive()) ? { ...p, phone: sales, about: demoProfile(id, sales)?.about } : null;
  }
  return (await demoActive()) ? demoProfile(id, sales) : null;
}

/** Every approved, active dealer (real ones first). */
export async function listDealers(): Promise<DealerProfile[]> {
  "use cache";
  cacheTag("dealers");
  cacheLife("days");
  const sales = (await getContact()).phone;
  const users = await listUsers().catch(() => [] as User[]);
  const real = users.filter((u) => u.type === "dealer" && !u.suspended && !u.demo).map(fromUser);
  const demo = !(await demoActive()) ? [] : demoDealers.map((d) => demoProfile(d.id, sales)!).filter((d) => !users.some((u) => u.id === d.id && (u.suspended || u.type !== "dealer")));
  return [...real.sort((a, b) => a.company.localeCompare(b.company)), ...demo];
}
