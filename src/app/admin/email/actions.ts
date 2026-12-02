"use server";

import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { clearEmailSettings, loadEmailSettings, saveEmailSettings, settingsPossible } from "@/lib/email-settings";
import { getDeliveryMode } from "@/lib/forms/config";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string).trim() : "");
const back = (key: "saved" | "error", msg: string): never => redirect(`/admin/email?${key}=${encodeURIComponent(msg)}`);

const ADDRESS = "[^\\s<>@,]+@[^\\s<>@,]+\\.[^\\s<>@,]{2,}";
const EMAIL = new RegExp(`^${ADDRESS}$`);
const FROM = new RegExp(`^(?:[^<>@\\n]{1,60}<${ADDRESS}>|${ADDRESS})$`);

/** Saves the provider details. A blank key keeps the one already saved. */
export async function saveEmailAction(fd: FormData) {
  const admin = await requirePerm("staff");
  if (!settingsPossible()) back("error", "SESSION_SECRET (32+ characters) must be set in Vercel before settings can be saved here.");
  const apiKey = str(fd, "apiKey") || (await loadEmailSettings())?.apiKey || "";
  const from = str(fd, "from");
  const to = str(fd, "to").split(",").map((s) => s.trim()).filter(Boolean);
  if (!/^re_[A-Za-z0-9_-]{16,}$/.test(apiKey)) back("error", "Paste the API key from Resend. It starts with re_.");
  if (!FROM.test(from)) back("error", "Enter the From address, for example: Maridady Motors <noreply@yourdomain.com>");
  if (to.length > 10 || to.some((e) => !EMAIL.test(e))) back("error", "Check the addresses that should receive enquiries: comma-separated, up to 10.");
  await saveEmailSettings({ apiKey, from, to });
  await audit(admin, "Updated email settings", from, `${to.length} recipient(s)`);
  back("saved", "Saved. Now send a test email to check it works.");
}

export async function testEmailAction(fd: FormData) {
  const admin = await requirePerm("staff");
  const to = str(fd, "to");
  if (!EMAIL.test(to)) back("error", "Enter the address to send the test to.");
  const demo = getDeliveryMode() === "demo";
  const r = await sendEmail({ to, subject: "Test email from your website", text: `If you can read this, email is working.${demo ? "\n\nThis site is in demo mode: enquiries are not sent to Maridady Motors yet." : ""}` });
  await audit(admin, "Sent a test email", to, r);
  back(r === "sent" ? "saved" : "error", r === "sent" ? `Test email sent to ${to}. Check the inbox (and spam).` : r === "not-configured" ? "Nothing is set up yet, so no email was sent." : "The provider refused the email. Check the key, the From address and that the domain is verified.");
}

export async function clearEmailAction() {
  const admin = await requirePerm("staff");
  await clearEmailSettings();
  await audit(admin, "Removed saved email settings");
  back("saved", "The saved email settings were removed.");
}
