import "server-only";
import { getEmailConfig, resendApi } from "./config";
import type { StoredEnquiry } from "./store";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Sends the enquiry through Resend. Never throws: returns the outcome so the caller can record it. */
export async function sendEnquiryEmail(e: StoredEnquiry): Promise<"sent" | "failed" | "not-configured"> {
  const cfg = await getEmailConfig();
  if (!cfg) return "not-configured";

  const replyTo = e.fields.find((f) => f.name === "email")?.value;
  const heading = e.vehicle ? `${e.label} — ${e.vehicle.title}` : e.label;
  const lines = [
    heading,
    `Reference ${e.id} · received ${e.receivedAt}`,
    e.mode === "demo" ? "Received by the concept site's demo inbox (not addressed to Maridady Motors)." : "",
    "",
    ...(e.vehicle ? [`Vehicle: ${e.vehicle.title} (${e.vehicle.url})`, ""] : []),
    ...e.fields.map((f) => `${f.label}: ${f.value}`),
  ].filter((l, i, a) => !(l === "" && a[i - 1] === ""));

  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5">
<h2 style="margin:0 0 4px">${escapeHtml(heading)}</h2>
<p style="margin:0 0 16px;color:#666">Reference ${escapeHtml(e.id)} · ${escapeHtml(e.receivedAt)}</p>
<table cellpadding="6" style="border-collapse:collapse">${e.fields
    .map(
      (f) =>
        `<tr><td style="color:#666;vertical-align:top">${escapeHtml(f.label)}</td><td style="white-space:pre-wrap">${escapeHtml(f.value)}</td></tr>`,
    )
    .join("")}</table></div>`;

  try {
    const res = await fetch(`${resendApi()}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: cfg.from,
        to: cfg.to,
        subject: `[Maridady ${e.mode === "demo" ? "concept" : "website"}] ${heading}`,
        text: lines.join("\n"),
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("Enquiry email rejected", res.status);
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error("Enquiry email error", err instanceof Error ? err.name : "unknown");
    return "failed";
  }
}
