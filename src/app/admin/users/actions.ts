"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { hashPassword } from "@/lib/accounts/password";
import { eraseUserAndData, getUserById, saveUser, setPasswordHash } from "@/lib/accounts/store";
import { audit } from "@/lib/audit";

export type ResetState = { temp?: string; error?: string };

const id = (fd: FormData) => (typeof fd.get("id") === "string" ? (fd.get("id") as string) : "");

/** Sets a random temporary password and shows it once. The member should change it after signing in. */
export async function resetPasswordAction(_prev: ResetState, fd: FormData): Promise<ResetState> {
  const admin = await requirePerm("members");
  const temp = randomBytes(9).toString("base64url");
  const user = await getUserById(id(fd));
  const ok = user ? await setPasswordHash(user.id, await hashPassword(temp)) : false;
  if (user && ok) await audit(admin, "Reset member password", user.email);
  return ok ? { temp } : { error: "That member was not found." };
}

/** Approves a member as a dealer, or turns a dealer back into a private seller. */
export async function setDealerAction(fd: FormData) {
  const admin = await requirePerm("members");
  const user = await getUserById(id(fd));
  if (user) {
    const dealer = fd.get("dealer") === "1";
    await saveUser({ ...user, type: dealer ? "dealer" : "seller", dealerRequested: undefined, company: user.company || (dealer ? user.name : undefined) });
    await audit(admin, dealer ? "Approved dealer" : "Removed dealer status", user.email);
  }
  redirect("/admin/users");
}

export async function deleteUserAction(fd: FormData) {
  const admin = await requirePerm("members");
  const user = await getUserById(id(fd));
  if (user) {
    await eraseUserAndData(user.id);
    await audit(admin, "Deleted member and their listings", user.email);
    updateTag("stock");
  }
  redirect("/admin/users");
}
