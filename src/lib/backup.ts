import "server-only";
import { AlreadyExistsError, backend, getJson, listPaths, putJson } from "@/lib/storage";

/**
 * Everything stored as JSON (listings, members, staff, leads, payments, articles, reviews, subscribers, audit log...).
 * Photographs are binary files kept in the same private store and are not part of the JSON backup.
 */
const PREFIXES = ["stock/", "meta/", "users/", "user-emails/", "staff/", "enquiries/", "leads/", "payments/", "payment-index/", "payment-applied/", "payment-owner/", "lead-owner/", "products/", "developer-payouts/", "posts/", "reviews/", "campaigns/", "subscribers/", "audit/", "notifications/", "content/"];
const PATH = /^[a-z0-9][a-z0-9/._-]*\.json$/i;

export type BackupFile = { app: "maridady-concept"; version: 1; createdAt: string; documents: Record<string, unknown> };

export async function buildBackup(): Promise<BackupFile> {
  const documents: Record<string, unknown> = {};
  for (const prefix of PREFIXES) {
    const paths = (await listPaths(prefix, 5000)).filter((p) => p.endsWith(".json"));
    for (let i = 0; i < paths.length; i += 12) {
      const docs = await Promise.all(paths.slice(i, i + 12).map((p) => getJson<unknown>(p).catch(() => null)));
      paths.slice(i, i + 12).forEach((p, j) => {
        if (docs[j] !== null) documents[p] = docs[j];
      });
    }
  }
  return { app: "maridady-concept", version: 1, createdAt: new Date().toISOString(), documents };
}

/** Puts back documents that no longer exist. Anything already stored is left exactly as it is. */
export async function restoreMissing(file: unknown) {
  const f = file as Partial<BackupFile> | null;
  if (!f || f.app !== "maridady-concept" || f.version !== 1 || typeof f.documents !== "object" || f.documents === null) throw new Error("That is not a backup file from this site.");
  let restored = 0;
  let skipped = 0;
  for (const [path, doc] of Object.entries(f.documents)) {
    if (!PATH.test(path) || path.includes("..") || !PREFIXES.some((p) => path.startsWith(p))) {
      skipped++;
      continue;
    }
    try {
      await putJson(path, doc, { overwrite: false });
      restored++;
    } catch (err) {
      if (!(err instanceof AlreadyExistsError)) throw err;
      skipped++;
    }
  }
  return { restored, skipped };
}

export const backupsAvailable = () => backend() !== "none";
export const listAutomaticBackups = async () => (await listPaths("backups/", 60)).filter((p) => p.endsWith(".json")).reverse();
