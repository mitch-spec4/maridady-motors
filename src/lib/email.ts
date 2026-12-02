import "server-only";
import { getSenderConfig } from "@/lib/forms/config";

/** Sends one email through Resend. Never throws; returns the outcome so callers can react honestly. */
export async function sendEmail(opts: {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}): Promise<"sent" | "failed" | "not-configured"> {
  const cfg = await getSenderConfig();
  if (!cfg) return "not-configured";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: cfg.from,
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        ...(opts.html ? { html: opts.html } : {}),
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("Email rejected", res.status);
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error("Email error", err instanceof Error ? err.name : "unknown");
    return "failed";
  }
}

/** Sends up to 100 separate emails in one call (newsletter campaigns). Never throws. */
export async function sendBatch(messages: { to: string; subject: string; text: string; headers?: Record<string, string> }[]): Promise<"sent" | "failed" | "not-configured"> {
  const cfg = await getSenderConfig();
  if (!cfg) return "not-configured";
  try {
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(messages.slice(0, 100).map((m) => ({ from: cfg.from, to: [m.to], subject: m.subject, text: m.text, ...(m.headers ? { headers: m.headers } : {}) }))),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) console.error("Batch email rejected", res.status);
    return res.ok ? "sent" : "failed";
  } catch (err) {
    console.error("Batch email error", err instanceof Error ? err.name : "unknown");
    return "failed";
  }
}
