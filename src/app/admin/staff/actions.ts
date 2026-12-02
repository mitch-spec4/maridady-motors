"use server";

import { redirect } from "next/navigation";
import { hashPassword, passwordError } from "@/lib/accounts/password";
import { roleKeys, type Role } from "@/lib/admin/roles";
import { requirePerm } from "@/lib/admin/session";
import { createStaff, getStaff, getStaffByEmail, removeStaff, saveStaff } from "@/lib/admin/staff";
import { audit } from "@/lib/audit";
import { validateField } from "@/lib/forms/validate";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string).trim() : "");
const back = (key: "saved" | "error", msg: string): never => redirect(`/admin/staff?${key}=${encodeURIComponent(msg)}`);

export async function createStaffAction(fd: FormData) {
  const admin = await requirePerm("staff");
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const role = str(fd, "role") as Role;
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const error =
    validateField({ name: "name", label: "Name", required: true }, name) ||
    validateField({ name: "email", label: "Email address", type: "email", required: true }, email) ||
    (roleKeys.includes(role) ? undefined : "Please choose a role.") ||
    passwordError(password);
  if (error) back("error", error);
  if (await getStaffByEmail(email)) back("error", "A staff member with that email already exists.");
  const s = await createStaff({ name, email, role, passwordHash: await hashPassword(password) });
  await audit(admin, "Created staff account", s.email, role);
  back("saved", `Added ${s.name}.`);
}

export async function updateStaffAction(fd: FormData) {
  const admin = await requirePerm("staff");
  const s = await getStaff(str(fd, "id"));
  if (!s) back("error", "That staff member was not found.");
  const role = str(fd, "role") as Role;
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  if (password && passwordError(password)) back("error", passwordError(password) as string);
  const next = { ...s!, role: roleKeys.includes(role) ? role : s!.role, active: fd.get("active") === "on", passwordHash: password ? await hashPassword(password) : s!.passwordHash };
  await saveStaff(next);
  await audit(admin, "Updated staff account", s!.email, `${next.role}${next.active ? "" : ", deactivated"}${password ? ", password reset" : ""}`);
  back("saved", `Updated ${s!.name}.`);
}

export async function deleteStaffAction(fd: FormData) {
  const admin = await requirePerm("staff");
  const s = await getStaff(str(fd, "id"));
  if (s) {
    await removeStaff(s.id);
    await audit(admin, "Deleted staff account", s.email);
  }
  back("saved", "Staff account deleted.");
}
