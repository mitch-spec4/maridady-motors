import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getUserById, type User } from "./store";

/**
 * Password-reset links carry no stored state: id, expiry and a signature that also covers the current password hash,
 * so a link stops working the moment the password changes (one use) or after an hour.
 */
const mac = (u: User, exp: string) =>
  createHmac("sha256", process.env.SESSION_SECRET ?? "").update(`reset:${u.id}.${exp}.${u.passwordHash.slice(-24)}`).digest("hex");

export const resetToken = (u: User) => {
  const exp = String(Math.floor(Date.now() / 1000) + 3600);
  return `${u.id}.${exp}.${mac(u, exp)}`;
};

export async function userForToken(token: string): Promise<User | null> {
  const [id, exp, sig] = token.split(".");
  if (!id || !exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return null;
  const u = await getUserById(id);
  if (!u) return null;
  const a = Buffer.from(mac(u, exp));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b) ? u : null;
}
