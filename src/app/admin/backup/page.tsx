import type { Metadata } from "next";
import { Download } from "lucide-react";
import { backupsAvailable, listAutomaticBackups } from "@/lib/backup";
import { AdminFrame, Banner, btnClass } from "../AdminFrame";
import { restoreAction } from "./actions";

export const metadata: Metadata = { title: "Backup" };
// Reading every record can take a little while on a large site.
export const maxDuration = 60;

export default function BackupPage({ searchParams }: PageProps<"/admin/backup">) {
  return (
    <AdminFrame perm="staff" active="backup" eyebrow="Safety" title="Backup &amp; restore">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/backup">["searchParams"] }) {
  const sp = await searchParams;
  const automatic = await listAutomaticBackups();
  return (
    <div className="max-w-3xl space-y-10">
      {typeof sp.saved === "string" && <Banner>{sp.saved}</Banner>}
      {!backupsAvailable() && <Banner tone="warn">Storage is not connected here, so there is nothing to back up.</Banner>}

      <section>
        <h2 className="font-display text-3xl">Download a backup</h2>
        <p className="mt-2 text-sm text-silver">
          One file with every record: listings, members, staff, leads, payments, articles, reviews, subscribers and the activity log. It contains personal data and password
          hashes, so keep it somewhere private. Photographs are separate files in the private Vercel Blob store and are not in this file.
        </p>
        <a href="/admin/backup/download" download className={`${btnClass} mt-4`}>
          <Download aria-hidden className="size-4" /> Download backup (JSON)
        </a>
      </section>

      <section>
        <h2 className="font-display text-3xl">Automatic daily backups</h2>
        <p className="mt-2 text-sm text-silver">
          When <code>CRON_SECRET</code> is set on Vercel, a copy is saved in the private store every night and kept for 30 days. These protect against accidental deletion; download a
          copy now and then to keep one outside the platform.
        </p>
        {automatic.length === 0 ? (
          <p className="mt-3 text-sm text-mist">No automatic backup has run yet.</p>
        ) : (
          <ul className="mt-3 space-y-1 text-sm text-silver">
            {automatic.slice(0, 10).map((p) => (
              <li key={p}>{p.replace("backups/", "").replace(".json", "")}</li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-display text-3xl">Restore missing records</h2>
        <p className="mt-2 text-sm text-silver">
          Upload a backup file to put back records that were deleted. Records that still exist are never overwritten, so this is safe to run, but check the file is the one you mean.
        </p>
        <form action={restoreAction} className="mt-4 space-y-3">
          <input type="file" name="file" accept="application/json,.json" required aria-label="Backup file" className="text-sm text-silver file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-ink" />
          <div className="flex flex-wrap items-center gap-3">
            <input name="confirm" placeholder="Type RESTORE" aria-label="Type RESTORE to confirm" className="h-11 w-44 rounded-xl border border-white/10 bg-ink px-3 text-sm text-white" />
            <button className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold hover:border-white">Restore</button>
          </div>
        </form>
      </section>
    </div>
  );
}
