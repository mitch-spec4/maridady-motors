import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/accounts/session";
import { readStock } from "@/lib/stock/store";
import { vehicleTitle } from "@/lib/stock/types";
import { ListingForm } from "@/components/stock/ListingForm";
import { Notice } from "@/components/ui/Notice";
import { saveListingAction } from "../../../actions";

export const metadata: Metadata = { title: "Edit listing", robots: { index: false, follow: false } };

export default function EditListingPage({ params }: PageProps<"/account/listings/[slug]/edit">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Link href="/account" className="inline-flex items-center gap-2 text-xs text-silver hover:text-white">
        <ArrowLeft aria-hidden className="size-3.5" /> Your account
      </Link>
      <Suspense fallback={<p className="mt-8 text-sm text-mist">Loading…</p>}>
        <Editor params={params} />
      </Suspense>
    </section>
  );
}

async function Editor({ params }: { params: PageProps<"/account/listings/[slug]/edit">["params"] }) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) redirect("/account");
  const v = await readStock(slug);
  if (!v || v.ownerId !== user.id || v.status === "sold") notFound();
  return (
    <>
      <h1 className="mt-8 font-display text-5xl sm:text-6xl">Edit {vehicleTitle(v)}</h1>
      <Notice className="mt-8 max-w-2xl" title="Changes are reviewed again">
        After you save, this listing goes back to the owner for review before it is shown publicly again.
      </Notice>
      <div className="mt-12 max-w-4xl">
        <ListingForm mode="account" initial={v} action={saveListingAction.bind(null, v.slug)} submitLabel="Save and resubmit" />
      </div>
    </>
  );
}
