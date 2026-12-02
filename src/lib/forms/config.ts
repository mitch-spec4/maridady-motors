import "server-only";
import { loadEmailSettings } from "@/lib/email-settings";
import type { DeliveryMode } from "./types";

/**
 * Environment configuration for the forms backend (see README for the full list).
 *
 * FORMS_DELIVERY=live    emails every enquiry to FORMS_TO_EMAIL and tells visitors it was sent to Maridady.
 *                        Only set this once Maridady Motors has authorised the site to receive enquiries.
 * (anything else)        demo mode: enquiries stay in the site owner's private inbox and visitors are told so.
 */
export function getDeliveryMode(): DeliveryMode {
  return process.env.FORMS_DELIVERY === "live" ? "live" : "demo";
}

/** Days before stored enquiries are deleted automatically (default 90, max 730). */
export function getRetentionDays() {
  const n = Number(process.env.FORMS_RETENTION_DAYS);
  return Number.isFinite(n) && n >= 1 ? Math.min(Math.floor(n), 730) : 90;
}

export type EmailConfig = { apiKey: string; to: string[]; from: string };

/** Just the sender settings, for emails that are not addressed to the enquiry recipients (e.g. newsletter confirmations). Environment variables win; otherwise what was saved in the back office. */
export async function getSenderConfig(): Promise<{ apiKey: string; from: string } | null> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.FORMS_FROM_EMAIL;
  if (apiKey && from) return { apiKey, from };
  const saved = await loadEmailSettings();
  return saved ? { apiKey: saved.apiKey, from: saved.from } : null;
}

/** Email is sent through Resend. Returns null unless the sender and at least one recipient are set. */
export async function getEmailConfig(): Promise<EmailConfig | null> {
  const sender = await getSenderConfig();
  if (!sender) return null;
  const fromEnv = (process.env.FORMS_TO_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const to = fromEnv.length ? fromEnv : ((await loadEmailSettings())?.to ?? []);
  return to.length ? { ...sender, to } : null;
}
