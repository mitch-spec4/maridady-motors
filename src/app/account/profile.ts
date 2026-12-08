"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { hashPassword, passwordError, verifyPassword } from "@/lib/accounts/password";
import { currentUser, startUserSession } from "@/lib/accounts/session";
import { saveUser } from "@/lib/accounts/store";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { sanitize, validateField } from "@/lib/forms/validate";

export type ProfileState = { ok?: string; error?: string };

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

export async function updateProfileAction(_prev: ProfileState, fd: FormData): Promise<ProfileState> {
  const user = await currentUser();
  if (!user) return { error: "Please sign in again." };
  const name = sanitize(str(fd, "name"), false);
  const phone = sanitize(str(fd, "phone"), false);
  const company = sanitize(str(fd, "company"), false);
  const error =
    validateField({ name: "name", label: "Full name", required: true }, name) ||
    validateField({ name: "phone", label: "Phone number", type: "tel", required: true }, phone) ||
    (user.type === "dealer" ? validateField({ name: "company", label: "Dealer name", required: true }, company) : undefined);
  if (error) return { error };
  const location = sanitize(str(fd, "location"), false).slice(0, 80);
  await saveUser({ ...user, name, phone, ...(user.type === "dealer" ? { company, location: location || undefined } : {}) });
  // Dealer details appear on public listings and the dealer's profile page.
  if (user.type === "dealer") {
    updateTag("dealers");
    updateTag("stock");
  }
  return { ok: "Your details were saved." };
}

export async function changePasswordAction(_prev: ProfileState, fd: FormData): Promise<ProfileState> {
  const user = await currentUser();
  if (!user) return { error: "Please sign in again." };
  if (!rateLimit(`pw:${user.id}:${clientIp(await headers())}`, 6, 15 * 60 * 1000).ok) return { error: "Too many attempts. Please wait a few minutes." };
  if (!(await verifyPassword(str(fd, "current"), user.passwordHash))) return { error: "Your current password is not correct." };
  const password = str(fd, "password");
  const problem = passwordError(password) ?? (password !== str(fd, "confirm") ? "The new passwords do not match." : undefined);
  if (problem) return { error: problem };
  const next = { ...user, passwordHash: await hashPassword(password) };
  await saveUser(next);
  await startUserSession(next); // this device stays signed in; every other session ends
  redirect("/account?password=changed"); // the new cookie refreshes the page, so the confirmation is shown after the redirect
}
