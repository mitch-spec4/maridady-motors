"use server";

import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { getCampaign, newCampaign, saveCampaign, sendCampaign, sendTest, withSendLock } from "@/lib/campaigns";
import { getSenderConfig } from "@/lib/forms/config";
import { sanitize, validateField } from "@/lib/forms/validate";
import { actorName, audit } from "@/lib/audit";
import { eraseSubscriber } from "@/lib/newsletter";

export async function deleteSubscriberAction(fd: FormData) {
  const admin = await requirePerm("content");
  const email = typeof fd.get("email") === "string" ? (fd.get("email") as string) : "";
  if (email) {
    await eraseSubscriber(email);
    await audit(admin, "Deleted subscriber", email);
  }
  redirect("/admin/subscribers");
}

const back = (msg: string): never => redirect(`/admin/subscribers?saved=${encodeURIComponent(msg)}`);
const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

/** Saves a draft; with a test address, also sends a single test copy. */
export async function saveCampaignAction(fd: FormData) {
  const admin = await requirePerm("content");
  const subject = sanitize(str(fd, "subject"), false);
  const body = sanitize(str(fd, "body"), true);
  if (subject.length < 5 || subject.length > 120 || body.length < 20 || body.length > 10_000) back("Write a subject (5–120 characters) and a message (at least 20).");
  const c = newCampaign(subject, body, actorName(admin));
  await saveCampaign(c);
  await audit(admin, "Saved newsletter draft", subject);
  const to = str(fd, "testTo").trim();
  if (str(fd, "intent") === "test") {
    if (validateField({ name: "e", label: "Email", type: "email", required: true }, to)) back("Draft saved. Enter a valid email address to send a test.");
    const r = await sendTest(c, to);
    back(r === "sent" ? `Draft saved and a test sent to ${to}.` : r === "not-configured" ? "Draft saved. Email sending is not configured, so no test was sent." : "Draft saved, but the test email failed.");
  }
  back("Draft saved.");
}

/** Sends a draft to every confirmed subscriber, once; or retries just the addresses that did not get it (retry = "failed"). */
export async function sendCampaignAction(fd: FormData) {
  const admin = await requirePerm("content");
  const c = await getCampaign(str(fd, "id"));
  const retry = str(fd, "retry") === "failed";
  if (!c || (retry ? !c.failedTo?.length : Boolean(c.sentAt))) back("That campaign was already sent or could not be found.");
  if (!retry && fd.get("confirm") !== "on") back("Tick the box to confirm before sending.");
  if (!(await getSenderConfig())) back("Email sending is not configured (RESEND_API_KEY and FORMS_FROM_EMAIL), so nothing was sent.");
  const done = await withSendLock(c!.id, () => sendCampaign(c!, retry ? c!.failedTo : undefined));
  if (done === "busy") back("This campaign is being sent right now. Wait a minute and check the list.");
  const result = done as Awaited<ReturnType<typeof sendCampaign>>;
  await audit(admin, retry ? "Retried newsletter" : "Sent newsletter", result.subject, `${result.delivered}/${result.recipients} delivered`);
  back(result.failedTo?.length ? `Sent to ${result.delivered} of ${result.recipients}. ${result.failedTo.length} could not be reached: use Retry.` : `Sent to ${result.delivered} of ${result.recipients} confirmed subscribers.`);
}
