import "server-only";

/**
 * Text messages through Africa's Talking. Needs AT_USERNAME and AT_API_KEY (and optionally AT_SENDER_ID, a registered
 * sender name) in the server environment; without them nothing is sent and callers get "not-configured".
 * AT_USERNAME=sandbox uses the Africa's Talking sandbox, which delivers only to its simulator.
 */
export const smsConfigured = () => Boolean(process.env.AT_USERNAME && process.env.AT_API_KEY);

/** 07XX XXX XXX, 2547…, +2547… → +2547…; anything else is rejected. */
export function kenyanNumber(phone: string) {
  const d = phone.replace(/[^\d+]/g, "");
  const m = d.match(/^(?:\+?254|0)([17]\d{8})$/);
  return m ? `+254${m[1]}` : null;
}

export async function sendSms(phone: string, message: string): Promise<"sent" | "failed" | "not-configured"> {
  const username = process.env.AT_USERNAME;
  const apiKey = process.env.AT_API_KEY;
  const to = kenyanNumber(phone);
  if (!username || !apiKey) return "not-configured";
  if (!to) return "failed";
  const host = username === "sandbox" ? "api.sandbox.africastalking.com" : "api.africastalking.com";
  const body = new URLSearchParams({ username, to, message: message.slice(0, 459) });
  if (process.env.AT_SENDER_ID) body.set("from", process.env.AT_SENDER_ID);
  try {
    const res = await fetch(`https://${host}/version1/messaging`, {
      method: "POST",
      headers: { apiKey, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
