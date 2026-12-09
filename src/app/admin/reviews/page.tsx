import type { Metadata } from "next";
import Image from "next/image";
import { listReviews } from "@/lib/reviews";
import { formatDate } from "@/lib/format";
import { AdminFrame, Empty, btnClass } from "../AdminFrame";
import { deleteReviewAction, approveReviewAction } from "./actions";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsAdminPage() {
  return (
    <AdminFrame perm="content" active="reviews" eyebrow="Moderation" title="Reviews">
      <Content />
    </AdminFrame>
  );
}

async function Content() {
  const all = await listReviews();
  if (all.length === 0) return <Empty>No reviews submitted yet.</Empty>;
  return (
    <div>
      <p className="mb-6 max-w-2xl text-sm text-silver">Approve only reviews you believe are genuine. Approved reviews appear on the public Reviews page with the first name and last initial only.</p>
      <ul className="space-y-3">
        {all.map((r) => (
          <li key={r.id} className="rounded-lg border border-white/10 bg-charcoal p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-semibold">
                  {"★".repeat(r.rating)}
                  <span className="text-mist">{"★".repeat(5 - r.rating)}</span> <span className="ml-2 text-xs font-normal text-mist">{r.status === "approved" ? "Published" : "Waiting for approval"}</span>
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-silver">{r.text}</p>
                {r.photos && r.photos.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {r.photos.map((p) => (
                      <a key={p} href={p} target="_blank" rel="noopener noreferrer" className="relative block size-20 overflow-hidden rounded-md bg-carbon">
                        <Image src={p} alt={`Photo from ${r.name}'s review`} fill sizes="80px" className="object-cover" />
                      </a>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-xs text-mist">
                  {r.name} · {r.email} · {r.about} · {formatDate(r.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm">
                {r.status === "pending" && (
                  <form action={approveReviewAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className={btnClass}>Approve</button>
                  </form>
                )}
                <form action={deleteReviewAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <details>
                    <summary className="cursor-pointer list-none text-mist hover:text-white">Delete…</summary>
                    <button className="mt-2 rounded-md border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Delete permanently</button>
                  </details>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
