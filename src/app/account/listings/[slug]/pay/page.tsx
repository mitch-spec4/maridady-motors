import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/accounts/session";
import { mpesaMode } from "@/lib/payments/mpesa";
import { listingFeeProduct } from "@/lib/payments/store";
import { readStock } from "@/lib/stock/store";
import { feeDue, vehicleTitle } from "@/lib/stock/types";
import { formatKES } from "@/lib/format";
import { PayPanel } from "@/components/payments/PayPanel";

export const metadata: Metadata = { title: "Pay the listing fee", robots: { index: false, follow: false } };

export default function PayListingPage({ params }: PageProps<"/account/listings/[slug]/pay">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Link href="/account" className="inline-flex items-center gap-2 text-xs text-silver hover:text-white">
        <ArrowLeft aria-hidden className="size-3.5" /> Your account
      </Link>
      <h1 className="mt-8 font-display text-5xl sm:text-6xl">Pay the listing fee</h1>
      <Suspense fallback={<p className="mt-8 text-sm text-mist">Loading…</p>}>
        <Pay params={params} />
      </Suspense>
    </section>
  );
}

async function Pay({ params }: { params: PageProps<"/account/listings/[slug]/pay">["params"] }) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) redirect("/account");
  const [v, fee] = await Promise.all([readStock(slug), listingFeeProduct()]);
  if (!v || v.ownerId !== user.id) notFound();
  // Already paid, waived, or the fee has been switched off: nothing to pay.
  if (!feeDue(v, fee.active)) redirect("/account");

  return (
    <div className="mt-10 grid max-w-4xl gap-8 md:grid-cols-[14rem_1fr]">
      <div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-carbon">
          <Image src={v.images[0]} alt="" fill sizes="224px" className="object-cover" />
        </div>
        <p className="mt-3 font-semibold">{vehicleTitle(v)}</p>
        <p className="text-sm text-mist">{v.price ? formatKES(v.price) : "No price"}</p>
      </div>
      <div>
        <p className="leading-relaxed text-silver">
          Your listing is saved. Pay the listing fee of <strong className="text-white">{formatKES(fee.price)}</strong> by M-Pesa and it goes to the team
          for review. If they ask for changes, you can edit it and send it back without paying again.
        </p>
        <div className="mt-6 rounded-[1.25rem] border border-white/10 bg-charcoal p-5">
          <PayPanel
            items={[{ id: fee.id, name: fee.name, price: fee.price, days: fee.days, description: fee.description }]}
            phone={user.phone}
            slug={v.slug}
            mode={mpesaMode()}
            cta={`Pay ${formatKES(fee.price)} with M-Pesa`}
            done={{ text: "Your listing is now waiting for review.", href: "/account", label: "Back to your account" }}
          />
        </div>
        <p className="mt-4 text-xs text-mist">You can also pay later from your account page. The listing is not reviewed until the fee is paid.</p>
      </div>
    </div>
  );
}
