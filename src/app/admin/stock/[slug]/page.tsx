import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePerm } from "@/lib/admin/session";
import { isInitialised, readStock } from "@/lib/stock/store";
import { vehicleTitle } from "@/lib/stock/types";
import { ListingForm } from "@/components/stock/ListingForm";
import { adminSaveListingAction } from "../actions";

export const metadata: Metadata = { title: "Edit vehicle", robots: { index: false, follow: false } };

export default function EditStockPage({ params }: PageProps<"/admin/stock/[slug]">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Link href="/admin/stock" className="inline-flex items-center gap-2 text-xs text-silver hover:text-white">
        <ArrowLeft aria-hidden className="size-3.5" /> Stock
      </Link>
      <Suspense fallback={<p className="mt-8 text-sm text-mist">Loading…</p>}>
        <Editor params={params} />
      </Suspense>
    </section>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/stock/[slug]">["params"] }) {
  await requirePerm("stock");
  const { slug } = await params;
  const v = await readStock(slug);
  if (!v || !(await isInitialised())) notFound();
  return (
    <>
      <h1 className="mt-8 font-display text-5xl sm:text-6xl">Edit {vehicleTitle(v)}</h1>
      <p className="mt-3 text-sm text-mist">
        {v.source === "maridady" ? "Maridady stock" : v.source === "dealer" ? "Dealer listing" : "Private seller listing"} · {v.slug}
      </p>
      <div className="mt-12 max-w-4xl">
        <ListingForm mode="admin" initial={v} action={adminSaveListingAction.bind(null, v.slug)} submitLabel="Save changes" />
      </div>
    </>
  );
}
