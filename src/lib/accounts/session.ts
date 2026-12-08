import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { backend } from "@/lib/storage";
import { getUserById, type User } from "./store";

/**
 * Signed, HttpOnly session cookie for dealer and seller accounts (separate from the owner's admin cookie).
 * Uses SESSION_SECRET; the HMAC is prefixed so an admin cookie can never be replayed as a user cookie.
 */
const COOKIE = "vz_user";
const TTL = 14 * 24 * 60 * 60;
/** Readable by the page so the header can say "Account" instead of "Log in". Carries no identity and grants nothing. */
const MARK = "vz_in";

const secret = () => process.env.SESSION_SECRET ?? "";
/** The signature also covers part of the password hash, so changing or resetting a password signs out every other device. */
const mac = (id: string, exp: string, fp: string) => createHmac("sha256", secret()).update(`user:${id}.${exp}.${fp}`).digest("hex");
const fingerprint = (u: Pick<User, "passwordHash">) => u.passwordHash.slice(-24);

/** Accounts need storage and a signing secret. */
export function accountsEnabled() {
  return backend() !== "none" && secret().length >= 32;
}

export async function startUserSession(u: Pick<User, "id" | "passwordHash">) {
  const exp = String(Math.floor(Date.now() / 1000) + TTL);
  const jar = await cookies();
  const opts = { secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: TTL };
  jar.set(COOKIE, `${u.id}.${exp}.${mac(u.id, exp, fingerprint(u))}`, { ...opts, httpOnly: true });
  jar.set(MARK, "1", opts);
}

export async function endUserSession() {
  const jar = await cookies();
  jar.delete({ name: COOKIE, path: "/" });
  jar.delete({ name: MARK, path: "/" });
}

/** The signed-in member (loaded fresh, so a deleted account or a changed password ends the session at once). */
export const currentUser = cache(async (): Promise<User | null> => {
  if (!accountsEnabled()) return null;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  await connection(); // the expiry check reads the clock, so it must run at request time
  const [id, exp, sig] = value.split(".");
  if (!id || !exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return null;
  const user = await getUserById(id);
  if (!user || user.suspended) return null;
  const expected = Buffer.from(mac(id, exp, fingerprint(user)));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? user : null;
});

export async function currentUserId(): Promise<string | null> {
  return (await currentUser())?.id ?? null;
}
