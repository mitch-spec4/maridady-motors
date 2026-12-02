import "server-only";
import { randomBytes } from "node:crypto";
import { putJson, readAllJson } from "@/lib/storage";
import type { Admin } from "@/lib/admin/session";

export type AuditEntry = { at: string; actor: string; action: string; target: string; detail: string };

/** Who did it: staff are named with their role, the owner by title. */
export const actorName = (a: Admin | null) => (a ? (a.id === "owner" ? "Owner" : `${a.name} (${a.label})`) : "Anonymous");

/** Appends one line to the activity log (kept for a year). Logging must never block the action itself. */
export async function audit(actor: Admin | string | null, action: string, target = "", detail = "") {
  const at = new Date();
  const rev = String(8_640_000_000_000_000 - at.getTime()).padStart(16, "0");
  const entry: AuditEntry = {
    at: at.toISOString(),
    actor: typeof actor === "string" ? actor : actorName(actor),
    action,
    target: target.slice(0, 120),
    detail: detail.slice(0, 300),
  };
  try {
    await putJson(`audit/${rev}-${randomBytes(3).toString("hex")}.json`, entry, { overwrite: false, ttlDays: 365 });
  } catch (err) {
    console.error("Audit log write failed", err instanceof Error ? err.message : "unknown");
  }
}

/** Newest first. */
export const listAudit = (max = 300) => readAllJson<AuditEntry>("audit/", max);
