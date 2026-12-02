import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/site";

/**
 * M-Pesa (Safaricom Daraja) STK Push.
 *
 *  - simulated: no Daraja credentials are set. Nothing leaves the server; staff confirm test payments by hand.
 *  - sandbox:   the four MPESA_* variables are set. Calls go to sandbox.safaricom.co.ke (no real money).
 *  - live:      as sandbox AND MPESA_ENV=production. Only switch on with the business's own approved credentials.
 */
export type Mode = "simulated" | "sandbox" | "live";

export function mpesaMode(): Mode {
  const { MPESA_CONSUMER_KEY: k, MPESA_CONSUMER_SECRET: s, MPESA_SHORTCODE: c, MPESA_PASSKEY: p } = process.env;
  // The callback address is derived from SESSION_SECRET, so real or sandbox payments need it too.
  if (!k || !s || !c || !p || (process.env.SESSION_SECRET ?? "").length < 32) return "simulated";
  return process.env.MPESA_ENV === "production" ? "live" : "sandbox";
}

const host = () => (mpesaMode() === "live" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke");

/** Daraja does not sign callbacks, so the address itself carries a secret derived from SESSION_SECRET. */
export const callbackSecret = () => createHmac("sha256", process.env.SESSION_SECRET ?? "").update("mpesa-callback").digest("hex").slice(0, 32);
export const callbackUrl = () => `${siteUrl}/api/mpesa/callback/${callbackSecret()}`;
export function checkSecret(given: string) {
  if ((process.env.SESSION_SECRET ?? "").length < 32) return false;
  const a = Buffer.from(callbackSecret());
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 07.. / 01.. / +254.. / 254.. to 2547XXXXXXXX, or null. */
export function normalisePhone(raw: string) {
  const m = /^(?:254|0)([17]\d{8})$/.exec(raw.replace(/[\s()-]/g, "").replace(/^\+/, ""));
  return m ? `254${m[1]}` : null;
}

export const maskPhone = (p: string) => `${p.slice(0, 5)}•••${p.slice(-3)}`;

let cached: { token: string; exp: number } | null = null;

async function token() {
  if (cached && cached.exp > Date.now() + 30_000) return cached.token;
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const res = await fetch(`${host()}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`M-Pesa sign-in failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in: string };
  cached = { token: data.access_token, exp: Date.now() + Number(data.expires_in) * 1000 };
  return cached.token;
}

const stamp = () => new Date().toISOString().replace(/\D/g, "").slice(0, 14);

async function call<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const timestamp = stamp();
  const shortcode = process.env.MPESA_SHORTCODE as string;
  const res = await fetch(`${host()}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: shortcode, Password: Buffer.from(`${shortcode}${process.env.MPESA_PASSKEY}${timestamp}`).toString("base64"), Timestamp: timestamp, ...body }),
    signal: AbortSignal.timeout(15_000),
  });
  return (await res.json().catch(() => ({}))) as T;
}

/** Sends the payment prompt to the customer's phone. Throws with a readable message if Safaricom refuses it. */
export async function stkPush(o: { phone: string; amount: number; reference: string; description: string }) {
  if (!siteUrl.startsWith("https://")) throw new Error("NEXT_PUBLIC_SITE_URL must be the public https address so M-Pesa can call back.");
  const r = await call<{ CheckoutRequestID?: string; MerchantRequestID?: string; ResponseCode?: string; CustomerMessage?: string; errorMessage?: string }>("/mpesa/stkpush/v1/processrequest", {
    TransactionType: "CustomerPayBillOnline",
    Amount: o.amount,
    PartyA: o.phone,
    PartyB: process.env.MPESA_SHORTCODE,
    PhoneNumber: o.phone,
    CallBackURL: callbackUrl(),
    AccountReference: o.reference.slice(0, 12),
    TransactionDesc: o.description.slice(0, 13),
  });
  if (r.ResponseCode !== "0" || !r.CheckoutRequestID) throw new Error(r.errorMessage ?? r.CustomerMessage ?? "M-Pesa did not accept the request.");
  return { checkoutRequestId: r.CheckoutRequestID, merchantRequestId: r.MerchantRequestID ?? "" };
}

/** Asks Safaricom what happened to a prompt. `done` is false while the customer has not answered yet. */
export async function stkQuery(checkoutRequestId: string) {
  const r = await call<{ ResultCode?: string | number; ResultDesc?: string; errorCode?: string }>("/mpesa/stkpushquery/v1/query", { CheckoutRequestID: checkoutRequestId });
  if (r.ResultCode === undefined || r.errorCode) return { done: false as const };
  return { done: true as const, success: Number(r.ResultCode) === 0, message: r.ResultDesc ?? "" };
}
