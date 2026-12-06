import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/accounts/session";
import { ListingForm } from "@/components/stock/ListingForm";
import { Notice } from "@/components/ui/Notice";
import { saveListingAction } from "../../actions";
import { isLaunched } from "@/lib/forms/config";
import { listingFeeProduct } from "@/lib/payments/store";
import { formatKES } from "@/lib/format";

export const metadata: Metadata = { title: "Post a vehicle", robots: { index: false, follow: false } };

export default function NewListingPage() {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Link href="/account" className="inline-flex items-center gap-2 text-xs text-silver hover:text-white">
        <ArrowLeft aria-hidden className="size-3.5" /> Your account
      </Link>
      <h1 className="mt-8 font-display text-5xl sm:text-6xl">Post a vehicle</h1>
      <Notice className="mt-8 max-w-2xl" title="Reviewed before it goes live">
        {isLaunched()
          ? "The Maridady Motors team checks every listing. Once approved it appears in the vehicle list, and the team handles the enquiries it receives."
          : "The owner of this concept site reviews every listing. Once approved it appears in the vehicle list. Enquiries are sent to the owner's inbox, not to Maridady Motors."}
      </Notice>
      <div className="mt-12 max-w-4xl">
        <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
          <Form />
        </Suspense>
      </div>
    </section>
  );
}

async function Form() {
  const user = await currentUser();
  if (!user) redirect("/account");
  const fee = await listingFeeProduct();
  const covered = Boolean(user.plan && user.plan.until > new Date().toISOString());
  const pays = fee.active && !covered;
  return (
    <>
      {fee.active && (
        <p className="mb-8 max-w-2xl rounded-md border border-white/10 px-4 py-3 text-sm text-silver">
          {covered ? (
            <>Your plan ({user.plan!.name}) covers the listing fee, so this listing goes straight for review.</>
          ) : (
            <>
              Listing fee: <strong className="text-white">{formatKES(fee.price)}</strong>, paid by M-Pesa on the next step. If the team asks for changes,
              you can edit the listing and send it back without paying again.
            </>
          )}
        </p>
      )}
      <ListingForm mode="account" action={saveListingAction.bind(null, null)} submitLabel={pays ? "Continue to payment" : "Submit for review"} />
    </>
  );
}
