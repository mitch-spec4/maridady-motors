import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { requirePerm } from "@/lib/admin/session";
import { ListingForm } from "@/components/stock/ListingForm";
import { adminSaveListingAction } from "../actions";

export const metadata: Metadata = { title: "Add a vehicle", robots: { index: false, follow: false } };

export default function NewStockPage() {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Link href="/admin/stock" className="inline-flex items-center gap-2 text-xs text-silver hover:text-white">
        <ArrowLeft aria-hidden className="size-3.5" /> Stock
      </Link>
      <h1 className="mt-8 font-display text-5xl sm:text-6xl">Add a vehicle</h1>
      <div className="mt-12 max-w-4xl">
        <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
          <Form />
        </Suspense>
      </div>
    </section>
  );
}

async function Form() {
  await requirePerm("stock");
  return <ListingForm mode="admin" action={adminSaveListingAction.bind(null, null)} submitLabel="Save vehicle" />;
}
