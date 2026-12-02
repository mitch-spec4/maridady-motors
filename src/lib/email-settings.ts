import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { getJson, putJson, remove } from "@/lib/storage";

/**
 * Email provider settings saved from the back office. The API key is encrypted with a key derived from SESSION_SECRET
 * before it is stored (and the file is left out of backups), so the stored copy is useless without the secret.
 * Environment variables, when set, take priority over what is saved here.
 */
export type EmailSettings = { apiKey: string; from: string; to: string[] };
type Stored = { key: string; from: string; to: string[]; updatedAt: string };

export const settingsPossible = () => (process.env.SESSION_SECRET ?? "").length >= 32;
const aesKey = () => createHash("sha256").update(`email-settings:${process.env.SESSION_SECRET}`).digest();

function seal(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", aesKey(), iv);
  const data = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

function open(sealed: string) {
  const [iv, tag, data] = sealed.split(".").map((x) => Buffer.from(x, "base64"));
  const d = createDecipheriv("aes-256-gcm", aesKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}

export const loadEmailSettings = cache(async (): Promise<EmailSettings | null> => {
  if (!settingsPossible()) return null;
  const s = await getJson<Stored>("settings/email.json").catch(() => null);
  if (!s) return null;
  try {
    return { apiKey: open(s.key), from: s.from, to: s.to };
  } catch {
    return null; // unreadable, for example after SESSION_SECRET was changed: enter the key again
  }
});

export async function saveEmailSettings(s: EmailSettings) {
  if (!settingsPossible()) throw new Error("SESSION_SECRET is not set.");
  await putJson("settings/email.json", { key: seal(s.apiKey), from: s.from, to: s.to, updatedAt: new Date().toISOString() } satisfies Stored);
}

export const clearEmailSettings = () => remove("settings/email.json");
