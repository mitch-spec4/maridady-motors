import "server-only";
import { randomBytes } from "node:crypto";
import { putJson, readAllJson } from "@/lib/storage";

/** In-app notifications for members, shown on their account page. Kept for 90 days. */
export type Notification = { path: string; at: string; text: string; href?: string; read: boolean };

const USER = /^[a-f0-9]{16}$/;

export async function notify(userId: string | undefined, text: string, href?: string) {
  if (!userId || !USER.test(userId)) return;
  const now = new Date();
  const path = `notifications/${userId}/${String(8_640_000_000_000_000 - now.getTime()).padStart(16, "0")}-${randomBytes(3).toString("hex")}.json`;
  const n: Notification = { path, at: now.toISOString(), text: text.slice(0, 200), href, read: false };
  await putJson(path, n, { overwrite: false, ttlDays: 90 }).catch((err) => console.error("Notification failed", err instanceof Error ? err.message : "unknown"));
}

/** Newest first. */
export const listNotifications = (userId: string) => (USER.test(userId) ? readAllJson<Notification>(`notifications/${userId}/`, 30) : Promise.resolve([]));

export async function markAllRead(userId: string) {
  for (const n of await listNotifications(userId)) if (!n.read) await putJson(n.path, { ...n, read: true }, { overwrite: true, ttlDays: 90 });
}
