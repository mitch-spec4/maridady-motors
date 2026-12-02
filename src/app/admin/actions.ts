"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DUMMY_HASH, verifyPassword as verifyHash } from "@/lib/accounts/password";
import { adminConfigured, endSession, getAdmin, ownerFingerprint, staffFingerprint, startSession, verifyPassword } from "@/lib/admin/session";
import { getStaffByEmail } from "@/lib/admin/staff";
import { audit } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";

export type LoginState = { error?: string };

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string).trim() : "");

export async function loginAction(_prev: LoginState, fd: FormData): Promise<LoginState> {
  if (!adminConfigured()) return { error: "The admin area has not been configured yet." };

  const ip = clientIp(await headers());
  if (!rateLimit(`login:${ip}`, 8, 15 * 60 * 1000).ok) return { error: "Too many attempts. Please wait a few minutes and try again." };

  const email = str(fd, "email").toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";

  let who: string | null = null;
  let fp = "";
  if (!email) {
    if (verifyPassword(password)) {
      who = "owner";
      fp = ownerFingerprint();
    }
  } else {
    const staff = await getStaffByEmail(email);
    const ok = await verifyHash(password, staff?.passwordHash ?? DUMMY_HASH);
    if (staff?.active && ok) {
      who = staff.id;
      fp = staffFingerprint(staff);
    }
  }

  if (!who) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    await audit("Anonymous", "Failed sign-in", email || "owner password");
    return { error: email ? "That email and password do not match." : "That password is not correct." };
  }
  await startSession(who, fp);
  await audit(who === "owner" ? "Owner" : `Staff ${email}`, "Signed in");
  redirect("/admin");
}

export async function logoutAction() {
  await audit(await getAdmin(), "Signed out");
  await endSession();
  redirect("/admin");
}
