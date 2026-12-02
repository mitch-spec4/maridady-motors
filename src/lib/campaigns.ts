import "server-only";
import { randomBytes } from "node:crypto";
import { sendBatch, sendEmail } from "@/lib/email";
import { getDeliveryMode } from "@/lib/forms/config";
import { linkFor, listSubscribers } from "@/lib/newsletter";
import { siteUrl } from "@/lib/site";
import { AlreadyExistsError, getJson, putJson, readAllJson, remove } from "@/lib/storage";

export type Campaign = {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  createdBy: string;
  sentAt?: string;
  recipients?: number;
  delivered?: number;
  /** Addresses whose batch was refused by the email provider; they can be retried without re-sending to everyone else. */
  failedTo?: string[];
};

const ID = /^[a-f0-9]{12}$/;
export const getCampaign = async (id: string) => (ID.test(id) ? getJson<Campaign>(`campaigns/${id}.json`) : null);
export const saveCampaign = (c: Campaign) => putJson(`campaigns/${c.id}.json`, c);
export const listCampaigns = async () => (await readAllJson<Campaign>("campaigns/", 200)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export const newCampaign = (subject: string, body: string, by: string): Campaign => ({ id: randomBytes(6).toString("hex"), subject, body, createdAt: new Date().toISOString(), createdBy: by });

/** One recipient's copy: the message, why they get it, and their own unsubscribe link. */
function copyFor(c: Campaign, email: string) {
  const unsubscribe = linkFor(siteUrl, "unsubscribe", email);
  const demo = getDeliveryMode() === "demo" ? "\nSent from an independent concept website, not by Maridady Motors." : "";
  return { to: email, subject: c.subject, text: `${c.body}\n\n—\nYou are receiving this because you subscribed at ${siteUrl}.\nUnsubscribe: ${unsubscribe}${demo}`, headers: { "List-Unsubscribe": `<${unsubscribe}>` } };
}

export const sendTest = (c: Campaign, to: string) => sendEmail({ to, subject: `[Test] ${c.subject}`, text: copyFor(c, to).text });

/**
 * Sends to every confirmed subscriber (or, for a retry, only to `only`), 100 at a time, and records who did not get it.
 * The caller holds a lock so two sends can never run at once.
 */
export async function sendCampaign(c: Campaign, only?: string[]) {
  const confirmed = (await listSubscribers()).filter((s) => s.status === "confirmed").map((s) => s.email);
  const people = only ? confirmed.filter((e) => only.includes(e)) : confirmed;
  let delivered = 0;
  const failedTo: string[] = [];
  for (let i = 0; i < people.length; i += 100) {
    const chunk = people.slice(i, i + 100);
    if ((await sendBatch(chunk.map((e) => copyFor(c, e)))) === "sent") delivered += chunk.length;
    else failedTo.push(...chunk);
  }
  const done: Campaign = { ...c, sentAt: c.sentAt ?? new Date().toISOString(), recipients: c.recipients ?? people.length, delivered: (c.delivered ?? 0) + delivered, failedTo };
  await saveCampaign(done);
  return done;
}

/** Only one send per campaign at a time: the lock is created first and removed when the send ends. */
export async function withSendLock<T>(id: string, run: () => Promise<T>): Promise<T | "busy"> {
  const key = `campaign-lock/${id}.json`;
  try {
    await putJson(key, { at: new Date().toISOString() }, { overwrite: false, ttlDays: 1 });
  } catch (err) {
    if (err instanceof AlreadyExistsError) return "busy";
    throw err;
  }
  try {
    return await run();
  } finally {
    await remove(key).catch(() => undefined);
  }
}
