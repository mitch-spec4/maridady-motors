"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { restoreMissing } from "@/lib/backup";

const back = (msg: string): never => redirect(`/admin/backup?saved=${encodeURIComponent(msg)}`);

/** Restores records that are missing (deleted by mistake); records that still exist are never overwritten. */
export async function restoreAction(fd: FormData) {
  const admin = await requirePerm("staff");
  if (fd.get("confirm") !== "RESTORE") back("Type RESTORE in capitals to confirm.");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 50_000_000) back("Choose a backup file (up to 50 MB).");
  let result: { restored: number; skipped: number };
  try {
    result = await restoreMissing(JSON.parse(await (file as File).text()));
  } catch (err) {
    return back(err instanceof Error ? err.message : "That file could not be read.");
  }
  await audit(admin, "Restored from backup", "", `${result.restored} restored, ${result.skipped} kept`);
  updateTag("stock");
  updateTag("posts");
  updateTag("reviews");
  updateTag("content");
  back(`Restored ${result.restored} missing records; ${result.skipped} already existed and were left as they are.`);
}
