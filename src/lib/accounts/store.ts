import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { AlreadyExistsError, getJson, listPaths, putJson, readAllJson, remove } from "@/lib/storage";
import { deleteStock, readAllStock } from "@/lib/stock/store";

export type AccountType = "seller" | "dealer";

export type User = {
  id: string;
  email: string;
  name: string;
  phone: string;
  type: AccountType;
  company?: string;
  /** Applied as a dealer at sign-up: stays a private seller until an admin approves it in Admin → Members. */
  dealerRequested?: boolean;
  /** Where the dealer trades from, shown on their profile and listings. */
  location?: string;
  /** Suspended accounts cannot sign in and their listings stay hidden from the public. */
  suspended?: boolean;
  /** Demo dealer account: removed by Admin → Demo content. */
  demo?: boolean;
  /** Set when a paid subscription is active. */
  plan?: { name: string; until: string };
  passwordHash: string;
  createdAt: string;
};

const emailKey = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
export const normaliseEmail = (email: string) => email.trim().toLowerCase();

export async function createUser(input: Omit<User, "id" | "createdAt"> & { id?: string }): Promise<User | "email-taken"> {
  const user: User = { ...input, email: normaliseEmail(input.email), id: input.id ?? randomBytes(8).toString("hex"), createdAt: new Date().toISOString() };
  try {
    // Claiming the email pointer first makes duplicate sign-ups impossible, even when two arrive at once.
    await putJson(`user-emails/${emailKey(user.email)}.json`, { id: user.id }, { overwrite: false });
  } catch (err) {
    if (err instanceof AlreadyExistsError) return "email-taken";
    throw err;
  }
  await putJson(`users/${user.id}.json`, user, { overwrite: true });
  return user;
}

export async function getUserById(id: string): Promise<User | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null;
  return getJson<User>(`users/${id}.json`);
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const ptr = await getJson<{ id: string }>(`user-emails/${emailKey(email)}.json`);
  return ptr ? getUserById(ptr.id) : null;
}

export async function listUsers(): Promise<User[]> {
  return (await readAllJson<User>("users/", 2000)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveUser(u: User) {
  await putJson(`users/${u.id}.json`, u, { overwrite: true });
}

export async function setPasswordHash(id: string, passwordHash: string) {
  const u = await getUserById(id);
  if (!u) return false;
  await putJson(`users/${id}.json`, { ...u, passwordHash }, { overwrite: true });
  return true;
}

/** Erases an account, its listings and their photographs. Used for self-service deletion and by the admin. */
export async function eraseUserAndData(id: string) {
  const user = await getUserById(id);
  if (!user) return false;
  for (const v of (await readAllStock()).filter((x) => x.ownerId === id)) await deleteStock(v.slug);
  for (const p of [...(await listPaths(`uploads/${id}/`)), ...(await listPaths(`notifications/${id}/`))]) await remove(p);
  await remove(`user-emails/${emailKey(user.email)}.json`);
  await remove(`users/${id}.json`);
  return true;
}
