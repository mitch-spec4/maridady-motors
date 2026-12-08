import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePerm } from "@/lib/admin/session";
import { isInitialised, readStock } from "@/lib/stock/store";
import { vehicleTitle } from "@/lib/stock/types";
import { ListingForm } from "@/components/stock/ListingForm";
import { adminSaveListingAction, assignOwnerAction } from "../actions";
import { listUsers } from "@/lib/accounts/store";

export const metadata: Metadata = { title: "Edit vehicle", robots: { index: false, follow: false } };

export default function EditStockPage({ params, searchParams }: PageProps<"/admin/stock/[slug]">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Link href="/admin/stock" className="inline-flex items-center gap-2 text-xs text-silver hover:text-white">
        <ArrowLeft aria-hidden className="size-3.5" /> Stock
      </Link>
      <Suspense fallback={<p className="mt-8 text-sm text-mist">Loading…</p>}>
        <Editor params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Editor({ params, searchParams }: { params: PageProps<"/admin/stock/[slug]">["params"]; searchParams: PageProps<"/admin/stock/[slug]">["searchParams"] }) {
  await requirePerm("stock");
  const { slug } = await params;
  const sp = await searchParams;
  const members = (await listUsers().catch(() => [])).filter((u) => !u.suspended).sort((a, b) => Number(b.type === "dealer") - Number(a.type === "dealer") || (a.company || a.name).localeCompare(b.company || b.name));
  const v = await readStock(slug);
  if (!v || !(await isInitialised())) notFound();
  return (
    <>
      <h1 className="mt-8 font-display text-5xl sm:text-6xl">Edit {vehicleTitle(v)}</h1>
      <p className="mt-3 text-sm text-mist">
        {v.source === "maridady" ? "Maridady stock" : v.source === "dealer" ? "Dealer listing" : "Private seller listing"} · {v.slug}
      </p>
      <form action={assignOwnerAction} className="mt-8 flex max-w-4xl flex-wrap items-end gap-3 rounded-lg bg-charcoal p-5">
        <input type="hidden" name="slug" value={v.slug} />
        <label className="min-w-64 flex-1 text-xs font-semibold text-silver">
          Owner (who manages this listing and receives its enquiries)
          <select name="ownerId" defaultValue={v.ownerId ?? ""} className="mt-2 h-11 w-full rounded-md border border-white/10 bg-ink px-3 text-sm font-normal text-white">
            <option value="">Maridady Motors (own stock)</option>
            {members.map((u) => (
              <option key={u.id} value={u.id}>
                {u.company || u.name} · {u.type === "dealer" ? "dealer" : "private seller"} · {u.email}
              </option>
            ))}
          </select>
        </label>
        <button className="h-11 rounded-md bg-white px-5 text-sm font-semibold text-ink">Assign</button>
        {sp.assigned && <p role="status" className="w-full text-sm text-emerald-200">Owner updated. They can now manage this listing from their dashboard.</p>}
        {sp.owner === "missing" && <p role="alert" className="w-full text-sm text-red-200">That member no longer exists.</p>}
      </form>
      <div className="mt-12 max-w-4xl">
        <ListingForm mode="admin" initial={v} action={adminSaveListingAction.bind(null, v.slug)} submitLabel="Save changes" />
      </div>
    </>
  );
}
