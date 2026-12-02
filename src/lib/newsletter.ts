import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { backend, getJson, putJson, readAllJson, remove } from "@/lib/storage";

export type SubscriberStatus = "pending" | "confirmed" | "unsubscribed";
export type Subscriber = { email: string; status: SubscriberStatus; createdAt: string; confirmedAt?: string; unsubscribedAt?: string };

const secret = () => process.env.SESSION_SECRET ?? "";
const key = (email: string) => `subscribers/${createHash("sha256").update(email).digest("hex")}.json`;

export const normalise = (email: string) => email.trim().toLowerCase();

/** The newsletter needs storage and a signing secret (for confirm and unsubscribe links). */
export const newsletterEnabled = () => backend() !== "none" && secret().length >= 32;

export function tokenFor(action: "confirm" | "unsubscribe", email: string) {
  return createHmac("sha256", secret()).update(`newsletter:${action}:${email}`).digest("hex");
}

export function verifyToken(action: "confirm" | "unsubscribe", email: string, token: string) {
  if (!secret()) return false;
  const a = Buffer.from(tokenFor(action, email));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const linkFor = (base: string, action: "confirm" | "unsubscribe", email: string) =>
  `${base}/newsletter/${action}?e=${encodeURIComponent(email)}&t=${tokenFor(action, email)}`;

export async function getSubscriber(email: string) {
  return getJson<Subscriber>(key(normalise(email)));
}

/** Records a sign-up as pending. Already-confirmed addresses are left alone. */
export async function requestSubscription(emailRaw: string) {
  const email = normalise(emailRaw);
  const existing = await getSubscriber(email);
  if (existing?.status === "confirmed") return existing;
  const next: Subscriber = { email, status: "pending", createdAt: existing?.createdAt ?? new Date().toISOString() };
  await putJson(key(email), next);
  return next;
}

export async function confirmSubscription(emailRaw: string) {
  const email = normalise(emailRaw);
  const existing = await getSubscriber(email);
  const next: Subscriber = { ...(existing ?? { email, createdAt: new Date().toISOString() }), email, status: "confirmed", confirmedAt: new Date().toISOString() };
  await putJson(key(email), next);
}

/** Keeps the address with an "unsubscribed" mark so it is never added again by mistake. */
export async function unsubscribe(emailRaw: string) {
  const email = normalise(emailRaw);
  const existing = await getSubscriber(email);
  await putJson(key(email), { ...(existing ?? { email, createdAt: new Date().toISOString() }), email, status: "unsubscribed", unsubscribedAt: new Date().toISOString() } satisfies Subscriber);
}

export async function listSubscribers() {
  return (await readAllJson<Subscriber>("subscribers/", 5000)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function eraseSubscriber(emailRaw: string) {
  await remove(key(normalise(emailRaw)));
}
