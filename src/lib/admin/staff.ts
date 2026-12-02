import "server-only";
import { randomBytes } from "node:crypto";
import { getJson, putJson, readAllJson, remove } from "@/lib/storage";
import type { Role } from "./roles";

export type Staff = { id: string; email: string; name: string; role: Role; passwordHash: string; active: boolean; createdAt: string };

const ID = /^[a-f0-9]{16}$/;

export const getStaff = async (id: string) => (ID.test(id) ? getJson<Staff>(`staff/${id}.json`) : null);
export const listStaff = async () => (await readAllJson<Staff>("staff/", 200)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

export async function getStaffByEmail(email: string) {
  const e = email.trim().toLowerCase();
  return (await listStaff()).find((s) => s.email === e) ?? null;
}

export async function createStaff(i: Pick<Staff, "email" | "name" | "role" | "passwordHash">) {
  const s: Staff = { ...i, email: i.email.trim().toLowerCase(), id: randomBytes(8).toString("hex"), active: true, createdAt: new Date().toISOString() };
  await putJson(`staff/${s.id}.json`, s);
  return s;
}

export const saveStaff = (s: Staff) => putJson(`staff/${s.id}.json`, s);
export const removeStaff = async (id: string) => {
  if (ID.test(id)) await remove(`staff/${id}.json`);
};
