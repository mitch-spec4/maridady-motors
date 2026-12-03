import "server-only";
import { randomBytes } from "node:crypto";
import { revalidateTag } from "next/cache";
import { getUserById, saveUser } from "@/lib/accounts/store";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { business } from "@/lib/site";
import { AlreadyExistsError, getJson, listPaths, putJson, readAllJson, remove } from "@/lib/storage";
import { readStock, writeStock } from "@/lib/stock/store";
import { LISTING_FEE_ID, listingFeeDefault } from "./fee";
import { stkQuery, type Mode } from "./mpesa";
import { developerSharePercent } from "./share";

export type ProductKind = "feature" | "subscription" | "ad" | "listing";
export type Product = { id: string; name: string; kind: ProductKind; price: number; days: number; description: string; active: boolean };

export type Payment = {
  id: string;
  productId: string;
  productName: string;
  kind: ProductKind;
  amount: number;
  days: number;
  ownerId: string;
  email: string;
  phone: string;
  listingSlug?: string;
  listingTitle?: string;
  mode: Mode;
  status: "pending" | "paid" | "failed";
  checkoutRequestId?: string;
  mpesaReceipt?: string;
  failureReason?: string;
  createdAt: string;
  paidAt?: string;
  /** True once what was paid for has taken effect. Paid but not applied means staff need to finish it (adverts, a listing that is gone, a failed write). */
  applied?: boolean;
  refundRequest?: { at: string; reason: string };
  refunds: { at: string; by: string; amount: number; reference: string; reason: string }[];
  /** The developer's share (per cent) in force when the payment was made. See ./share.ts. */
  sharePercent?: number;
};

export const PAYMENT_ID = /^[0-9A-F]{10}$/;
const day = 86_400_000;

/** The two featured-listing prices published by Maridady Motors. Anything else is created by the site owner. */
const builtIn: Product[] = [
  { id: "feature-15", name: "Featured listing — 15 days", kind: "feature", price: business.payment.featured15Days, days: 15, description: "Your vehicle is shown first and marked Featured.", active: true },
  { id: "feature-30", name: "Featured listing — 30 days", kind: "feature", price: business.payment.featured30Days, days: 30, description: "Your vehicle is shown first and marked Featured.", active: true },
];

const PRODUCT_ID = /^[a-z0-9-]{3,40}$/;

/** Every product, read fresh: the listing fee first, then the published featured prices, then the owner's own products. */
export async function listProducts(): Promise<Product[]> {
  const custom = await readAllJson<Product>("products/", 100);
  const fee = { ...listingFeeDefault, ...custom.find((p) => p.id === LISTING_FEE_ID) };
  return [fee, ...builtIn, ...custom.filter((p) => p.id !== LISTING_FEE_ID).sort((a, b) => a.name.localeCompare(b.name))];
}
export const listingFeeProduct = async () => (await listProducts())[0];
export const getProduct = async (id: string) => (PRODUCT_ID.test(id) ? ((await listProducts()).find((p) => p.id === id) ?? null) : null);
export const saveProduct = (p: Product) => putJson(`products/${p.id}.json`, p);
export const isBuiltIn = (id: string) => id === LISTING_FEE_ID || builtIn.some((p) => p.id === id);

export const getPayment = async (id: string) => (PAYMENT_ID.test(id) ? getJson<Payment>(`payments/${id}.json`) : null);
export const savePayment = (p: Payment) => putJson(`payments/${p.id}.json`, p);

/** One member's payments, newest first, found through a small pointer per payment instead of reading them all. */
export async function listPaymentsFor(ownerId: string) {
  const ids = (await listPaths(`payment-owner/${ownerId}/`, 200)).map((p) => p.slice(-15, -5));
  const found = (await Promise.all(ids.map(getPayment))).filter((p): p is Payment => p !== null);
  return found.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const listPayments = async () => (await readAllJson<Payment>("payments/", 3000)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export async function createPayment(i: Pick<Payment, "productId" | "productName" | "kind" | "amount" | "days" | "ownerId" | "email" | "phone" | "listingSlug" | "listingTitle" | "mode">) {
  const p: Payment = { ...i, id: randomBytes(5).toString("hex").toUpperCase(), status: "pending", createdAt: new Date().toISOString(), refunds: [], sharePercent: developerSharePercent() };
  await Promise.all([savePayment(p), putJson(`payment-owner/${p.ownerId}/${p.id}.json`, {})]);
  return p;
}

export async function linkCheckout(p: Payment, checkoutRequestId: string) {
  p.checkoutRequestId = checkoutRequestId;
  await Promise.all([savePayment(p), putJson(`payment-index/${checkoutRequestId}.json`, { id: p.id })]);
}

export async function findByCheckout(checkoutRequestId: string) {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(checkoutRequestId)) return null;
  const ptr = await getJson<{ id: string }>(`payment-index/${checkoutRequestId}.json`);
  return ptr ? getPayment(ptr.id) : null;
}

/**
 * Makes what the customer paid for take effect, once however many confirmations arrive (a marker is claimed first and released
 * again if the work fails, so a retry is possible). Returns false when nothing could be applied automatically.
 */
export async function applyPayment(p: Payment): Promise<boolean> {
  const marker = `payment-applied/${p.id}.json`;
  try {
    await putJson(marker, { at: new Date().toISOString() }, { overwrite: false });
  } catch (err) {
    if (err instanceof AlreadyExistsError) return true;
    throw err;
  }
  const release = () => remove(marker).catch(() => undefined);
  const from = (until?: string) => (until && Date.parse(until) > Date.now() ? Date.parse(until) : Date.now());
  try {
    if (p.kind === "feature" && p.listingSlug) {
      const v = await readStock(p.listingSlug);
      if (v && v.ownerId === p.ownerId && (v.status === "published" || v.status === "reserved")) {
        await writeStock({ ...v, featured: true, featuredUntil: new Date(from(v.featuredUntil) + p.days * day).toISOString(), updatedAt: new Date().toISOString() });
        revalidateTag("stock", { expire: 0 });
        return true;
      }
    } else if (p.kind === "listing" && p.listingSlug) {
      // The fee sends the listing for review. A listing that is gone, or was already paid or waived, needs a person (usually a refund).
      const v = await readStock(p.listingSlug);
      if (v && v.ownerId === p.ownerId && v.listingFee?.status === "unpaid") {
        const now = new Date().toISOString();
        await writeStock({ ...v, listingFee: { status: "paid", paymentId: p.id, at: now }, updatedAt: now });
        revalidateTag("stock", { expire: 0 });
        return true;
      }
    } else if (p.kind === "subscription") {
      const u = await getUserById(p.ownerId);
      if (u) {
        await saveUser({ ...u, plan: { name: p.productName, until: new Date(from(u.plan?.until) + p.days * day).toISOString() } });
        return true;
      }
    }
  } catch (err) {
    await release();
    throw err;
  }
  await release(); // adverts are arranged by staff; a missing listing or account needs a person to decide
  return false;
}

/** Marks a pending payment paid (from the Safaricom confirmation, a status check, or staff in simulation) and applies it. */
export async function completePayment(id: string, by: string, receipt?: string) {
  const p = await getPayment(id);
  if (!p || p.status !== "pending") return p;
  p.status = "paid";
  p.paidAt = new Date().toISOString();
  p.mpesaReceipt = receipt ?? (p.mode === "simulated" ? `SIM${p.id}` : undefined);
  await savePayment(p);
  try {
    p.applied = await applyPayment(p);
  } catch (err) {
    p.applied = false;
    console.error("Payment received but not applied", p.id, err instanceof Error ? err.message : "unknown");
  }
  await savePayment(p);
  await audit(by, "Payment confirmed", p.id, `KES ${p.amount} · ${p.productName}${p.applied ? "" : " · needs staff action"}`);
  const next = p.kind === "listing" && p.applied ? " Your listing is now waiting for review." : "";
  await notify(p.ownerId, `Payment received: ${p.productName} (KES ${p.amount.toLocaleString("en-KE")}). Receipt ${p.id}.${next}`, `/receipt/${p.id}`);
  return p;
}

export async function failPayment(id: string, by: string, reason: string) {
  const p = await getPayment(id);
  if (!p || p.status !== "pending") return p;
  p.status = "failed";
  p.failureReason = reason.slice(0, 200);
  await savePayment(p);
  await audit(by, "Payment failed", p.id, p.failureReason);
  await notify(p.ownerId, `Your payment for ${p.productName} did not go through${reason ? `: ${reason}` : "."}`, "/account");
  return p;
}

/** For a pending sandbox/live payment, asks Safaricom for the outcome (at most every 8 seconds unless staff insist). */
export async function reconcile(p: Payment, by: string, force = false) {
  if (p.status !== "pending" || p.mode === "simulated" || !p.checkoutRequestId) return p;
  // The time of the last check lives in its own small record, so it can never overwrite a payment that was settled meanwhile.
  const key = `payment-checked/${p.id}.json`;
  const last = await getJson<{ at: string }>(key);
  if (!force && last && Date.now() - Date.parse(last.at) < 8000) return p;
  await putJson(key, { at: new Date().toISOString() });
  try {
    const r = await stkQuery(p.checkoutRequestId);
    if (r.done) return (r.success ? await completePayment(p.id, by) : await failPayment(p.id, by, r.message)) ?? p;
  } catch (err) {
    console.error("M-Pesa status check failed", err instanceof Error ? err.message : "unknown");
  }
  return p;
}

export const refundedTotal = (p: Payment) => p.refunds.reduce((n, r) => n + r.amount, 0);
export const paymentLabel = (p: Payment) =>
  p.status !== "paid" ? (p.status === "pending" ? "Pending" : "Failed") : refundedTotal(p) >= p.amount ? "Refunded" : refundedTotal(p) > 0 ? "Part refunded" : p.refundRequest ? "Refund requested" : "Paid";
