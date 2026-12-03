import "server-only";
import { randomBytes } from "node:crypto";
import { putJson, readAllJson, remove } from "@/lib/storage";
import type { Payment } from "./store";

/**
 * The website developer's agreed share of every payment taken through the site (listing fees, featured listings,
 * plans and adverts). Set with DEVELOPER_SHARE_PERCENT (default 10; 0 switches it off). Each payment keeps the rate in
 * force when it was made, the share is worked out on what was kept after refunds, and the owner sees it all in
 * Admin → Payments, where payouts to the developer are recorded.
 */
export function developerSharePercent() {
  const raw = process.env.DEVELOPER_SHARE_PERCENT;
  const n = raw === undefined || raw.trim() === "" ? 10 : Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 50 ? n : 10;
}

export const shareOf = (p: Pick<Payment, "status" | "amount" | "refunds" | "sharePercent">) =>
  p.status === "paid" && p.sharePercent ? Math.round(((p.amount - p.refunds.reduce((n, r) => n + r.amount, 0)) * p.sharePercent) / 100) : 0;

export type Payout = { id: string; at: string; by: string; amount: number; reference: string; note: string };

const PAYOUT_ID = /^[0-9A-F]{10}$/;

export const listPayouts = async () => (await readAllJson<Payout>("developer-payouts/", 2000)).sort((a, b) => b.at.localeCompare(a.at));

export async function recordPayout(i: Omit<Payout, "id" | "at">) {
  const p: Payout = { ...i, id: randomBytes(5).toString("hex").toUpperCase(), at: new Date().toISOString() };
  await putJson(`developer-payouts/${p.id}.json`, p);
  return p;
}

export const removePayout = async (id: string) => (PAYOUT_ID.test(id) ? remove(`developer-payouts/${id}.json`) : undefined);
