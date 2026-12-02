import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { allPerms, roles, type Perm } from "./roles";
import { getStaff } from "./staff";

/**
 * Signed-cookie session for the back office. Two kinds of sign-in:
 *  - the owner: ADMIN_PASSWORD (everything allowed), and
 *  - staff accounts (email + password) whose role decides what they may open.
 * Env: ADMIN_PASSWORD and SESSION_SECRET (32+ random characters used to sign the cookie).
 */
const COOKIE = "vz_admin";
const TTL_SECONDS = 8 * 60 * 60;

export type Admin = { id: string; name: string; label: string; perms: Perm[] };

const secret = () => process.env.SESSION_SECRET ?? "";
const sign = (payload: string) => createHmac("sha256", secret()).update(`admin:${payload}`).digest("hex");
/** Sessions are tied to the password in use, so changing it (owner or staff) signs out everything issued before. */
export const ownerFingerprint = () => createHash("sha256").update(process.env.ADMIN_PASSWORD ?? "").digest("hex").slice(0, 24);
export const staffFingerprint = (s: { passwordHash: string }) => s.passwordHash.slice(-24);

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD) && secret().length >= 32;
}

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function verifyPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  return Boolean(expected) && safeEqual(input, expected as string);
}

/** `who` is "owner" or a staff id; `fp` is the matching fingerprint of the password in use. */
export async function startSession(who: string, fp: string) {
  const exp = String(Math.floor(Date.now() / 1000) + TTL_SECONDS);
  (await cookies()).set(COOKIE, `${who}.${exp}.${sign(`${who}.${exp}.${fp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    // Sent site-wide (HttpOnly, SameSite=Strict) because the photo upload API lives under /api.
    path: "/",
    maxAge: TTL_SECONDS,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete({ name: COOKIE, path: "/" });
  jar.delete({ name: COOKIE, path: "/admin" }); // sessions created before the scope changed
}

/** The signed-in owner or staff member, or null. Staff are looked up each time so deactivating one takes effect at once. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  if (!adminConfigured()) return null;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  await connection(); // the expiry check reads the clock, so it must run at request time
  const [who, exp, mac] = value.split(".");
  if (!who || !exp || !mac || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return null;
  if (who === "owner") return safeEqual(mac, sign(`owner.${exp}.${ownerFingerprint()}`)) ? { id: "owner", name: "Owner", label: "Owner", perms: allPerms } : null;
  const s = await getStaff(who);
  if (!s?.active || !safeEqual(mac, sign(`${who}.${exp}.${staffFingerprint(s)}`))) return null;
  return { id: s.id, name: s.name, label: roles[s.role].label, perms: roles[s.role].perms };
});

export const isAdmin = async () => (await getAdmin()) !== null;

/** Page and action guard: sends anyone without the permission back to the sign-in page. */
export async function requirePerm(perm: Perm) {
  const a = await getAdmin();
  if (!a || !a.perms.includes(perm)) redirect("/admin");
  return a;
}
