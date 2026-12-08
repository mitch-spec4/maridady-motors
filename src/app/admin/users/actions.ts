"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { hashPassword } from "@/lib/accounts/password";
import { eraseUserAndData, getUserById, saveUser, setPasswordHash } from "@/lib/accounts/store";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { readAllStock } from "@/lib/stock/store";
import { setStatus } from "@/lib/stock/service";

export type ResetState = { temp?: string; error?: string };

const id = (fd: FormData) => (typeof fd.get("id") === "string" ? (fd.get("id") as string) : "");
const back = (fd: FormData) => new URLSearchParams({ show: typeof fd.get("show") === "string" ? (fd.get("show") as string) : "" }).toString();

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
    await notify(user.id, dealer ? "Your dealer account was approved. Your listings now show your business name and contacts." : "Your account is now a private seller account.", "/account");
    updateTag("dealers");
    updateTag("stock");
  }
  redirect(`/admin/users?${back(fd)}`);
}

/** Suspends an account (it cannot sign in and its live listings are unpublished) or reactivates it. */
export async function setSuspendedAction(fd: FormData) {
  const admin = await requirePerm("members");
  const user = await getUserById(id(fd));
  if (user) {
    const suspend = fd.get("suspend") === "1";
    await saveUser({ ...user, suspended: suspend || undefined });
    if (suspend) {
      for (const v of (await readAllStock()).filter((x) => x.ownerId === user.id && (x.status === "published" || x.status === "reserved"))) await setStatus(v.slug, "hidden");
    }
    await audit(admin, suspend ? "Suspended member" : "Reactivated member", user.email);
    if (!suspend) await notify(user.id, "Your account was reactivated. Publish your listings again from your dashboard.", "/account#listings");
    updateTag("dealers");
    updateTag("stock");
  }
  redirect(`/admin/users?${back(fd)}`);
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
