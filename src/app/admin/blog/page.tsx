import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { posts as reproduced } from "@/data/posts";
import type { PostDoc } from "@/lib/blog";
import { readAllJson } from "@/lib/storage";
import { formatDate } from "@/lib/format";
import { AdminFrame, Banner, Empty, btnClass } from "../AdminFrame";
import { deletePostAction } from "./actions";

export const metadata: Metadata = { title: "Blog" };

export default function BlogAdminPage({ searchParams }: PageProps<"/admin/blog">) {
  return (
    <AdminFrame
      perm="content"
      active="blog"
      eyebrow="Content"
      title="Articles"
      actions={
        <Link href="/admin/blog/new" className={btnClass}>
          <Plus aria-hidden className="size-4" /> New article
        </Link>
      }
    >
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/blog">["searchParams"] }) {
  const sp = await searchParams;
  const written = (await readAllJson<PostDoc>("posts/", 500)).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div>
      {typeof sp.saved === "string" && <Banner>{sp.saved}</Banner>}
      {written.length === 0 ? (
        <Empty>No articles written here yet.</Empty>
      ) : (
        <ul className="space-y-3">
          {written.map((p) => (
            <li key={p.slug} className="flex flex-wrap items-center justify-between gap-3 rounded-[1.25rem] border border-white/10 bg-charcoal p-5">
              <span>
                <span className="block font-semibold">{p.title}</span>
                <span className="text-xs text-mist">
                  {p.category} · {formatDate(p.date)} · {p.status === "published" ? "Published" : "Draft"}
                </span>
              </span>
              <span className="flex items-center gap-4 text-sm">
                {p.status === "published" && (
                  <Link href={`/blog/${p.slug}`} className="underline underline-offset-4 hover:text-white">
                    View
                  </Link>
                )}
                <Link href={`/admin/blog/${p.slug}`} className="underline underline-offset-4 hover:text-white">
                  Edit
                </Link>
                <form action={deletePostAction}>
                  <input type="hidden" name="slug" value={p.slug} />
                  <details>
                    <summary className="cursor-pointer list-none text-mist hover:text-white">Delete…</summary>
                    <button className="mt-2 rounded-full border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Delete permanently</button>
                  </details>
                </form>
              </span>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-14 font-display text-3xl">Reproduced from maridadymotors.com</h2>
      <p className="mt-2 text-sm text-silver">These {reproduced.length} articles keep their original wording and cannot be edited here.</p>
      <ul className="mt-4 space-y-2 text-sm text-silver">
        {reproduced.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="underline-offset-4 hover:underline">
              {p.title}
            </Link>{" "}
            <span className="text-mist">· {formatDate(p.date)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
