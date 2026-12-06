"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { hashPassword, passwordError } from "@/lib/accounts/password";
import { resetToken, userForToken } from "@/lib/accounts/reset";
import { accountsEnabled } from "@/lib/accounts/session";
import { getUserByEmail, normaliseEmail, setPasswordHash } from "@/lib/accounts/store";
import { sendEmail } from "@/lib/email";
import { getSenderConfig } from "@/lib/forms/config";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { siteUrl } from "@/lib/site";

export type ResetState = { error?: string; sent?: boolean };

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

/** Always answers the same way, so it cannot be used to find out who has an account. The email is sent after the response. */
export async function requestResetAction(_prev: ResetState, fd: FormData): Promise<ResetState> {
  if (!accountsEnabled()) return { error: "Accounts are not available right now." };
  if (!(await getSenderConfig())) return { error: "Resetting by email is not switched on for this site yet. Please contact us and we will reset your password." };
  if (!rateLimit(`reset:${clientIp(await headers())}`, 5, 60 * 60 * 1000).ok) return { error: "Too many requests. Please try again later." };

  const email = normaliseEmail(str(fd, "email"));
  after(async () => {
    const user = email ? await getUserByEmail(email) : null;
    if (user)
      await sendEmail({
        to: user.email,
        subject: "Reset your password",
        text: `Use this link within one hour to choose a new password:\n\n${siteUrl}/account/reset?t=${resetToken(user)}\n\nIf you did not ask for this, you can ignore this email.`,
      });
  });
  return { sent: true };
}

export async function resetPasswordAction(_prev: ResetState, fd: FormData): Promise<ResetState> {
  const user = await userForToken(str(fd, "token"));
  if (!user) return { error: "This link has expired or was already used. Please request a new one." };
  const password = str(fd, "password");
  const problem = passwordError(password) ?? (password !== str(fd, "confirm") ? "The passwords do not match." : undefined);
  if (problem) return { error: problem };
  await setPasswordHash(user.id, await hashPassword(password));
  redirect("/account?reset=1");
}
