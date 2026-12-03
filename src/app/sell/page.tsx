import Link from "next/link";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { scenes } from "@/data/vehicles";
import { business } from "@/lib/site";
import { formatNumber } from "@/lib/format";
import { PageHero } from "@/components/ui/PageHero";
import { Notice } from "@/components/ui/Notice";
import { ButtonLink } from "@/components/ui/Button";
import { isLaunched } from "@/lib/forms/config";
import { getListingFee, type ListingFee } from "@/lib/payments/fee";

export const metadata: Metadata = {
  title: "Sell your car",
  description: "How to list your car on this site: create an account, add details and photos, get it reviewed and go live.",
};

const steps = (fee: ListingFee): [string, string][] => [
  ["Create a free account", "Private seller or dealer. It takes a couple of minutes, and your phone number is never shown on a listing."],
  ["Add your car's details", "Make, model, year, price, mileage, gearbox, fuel, condition, features and a short description. Honest details sell faster."],
  ["Add clear photos", "Between 3 and 12. Daylight shots of the whole car (front, back, both sides), the interior, the dashboard and the engine bay."],
  fee.active
    ? [
        "Pay the listing fee and submit",
        `The listing fee is KES ${formatNumber(fee.price)}, paid by M-Pesa from your phone (dealers with an active plan are covered). Every listing is checked before it appears; if it needs changes you edit it and send it back without paying again. You can follow its progress in your account.`,
      ]
    : ["Submit for review", "Every listing is checked before it appears. You can follow its progress in your account and you are notified when it is approved or needs changes."],
  ["Go live", "Buyers can view, save and compare your car and send enquiries. Enquiries go to the site team's inbox, not directly to you."],
  ["Keep it up to date", `Mark it reserved when a buyer commits and sold when the deal is done. You can also feature it so it is shown first: KES ${formatNumber(business.payment.featured15Days)} for 15 days or KES ${formatNumber(business.payment.featured30Days)} for 30 days, the prices Maridady Motors publishes.`],
];

const ready = ["Photos taken in daylight (3 to 12)", "The right price and mileage", "A phone number and email for your account", "Your logbook and ownership papers to hand: buyers usually ask for them"];

export default async function SellPage() {
  const fee = await getListingFee();
  return (
    <>
      <PageHero
        eyebrow="Sell your car"
        title={
          <>
            List your car <em className="text-silver">in a few steps</em>
          </>
        }
        intro={fee.active ? "Post it yourself and follow its progress, or let the team present it for you." : "Post it yourself for free and follow its progress, or let the team present it for you."}
        image={scenes.prestige}
        imageAlt="Mercedes-Benz S-Class from the Maridady Motors Importers Club"
        crumbs={[{ label: "Home", href: "/" }, { label: "Sell your car" }]}
      />
      <section className="container-luxe py-16 sm:py-24">
        <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="font-display text-4xl">Post it yourself</h2>
            <ol className="mt-8 space-y-6">
              {steps(fee).map(([title, text], i) => (
                <li key={title} className="flex gap-5">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-white/25 text-sm font-semibold">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-silver">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/account/listings/new">Post your car</ButtonLink>
              <ButtonLink href="/account" variant="outline">
                Create an account or sign in
              </ButtonLink>
            </div>
          </div>
          <aside className="space-y-6">
            <div className="rounded-[1.25rem] border border-white/10 bg-charcoal p-6">
              <h2 className="font-display text-3xl">Have ready</h2>
              <ul className="mt-5 space-y-3 text-sm text-silver">
                {ready.map((r) => (
                  <li key={r} className="flex gap-3">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-white" /> {r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 p-6">
              <h2 className="font-display text-3xl">Prefer to hand it over?</h2>
              <p className="mt-3 text-sm leading-relaxed text-silver">With Sale on Behalf, you send the details and the team presents the car to buyers for you.</p>
              <ButtonLink href="/sale-on-behalf" variant="outline" className="mt-5">
                Sale on Behalf
              </ButtonLink>
            </div>
          </aside>
        </div>
        <Notice className="mt-14 max-w-3xl" title={isLaunched() ? "Before you list" : "On this concept site"}>
          {isLaunched()
            ? "Every listing is checked by the Maridady Motors team before it goes live."
            : "Listings appear on this independent site only, not on maridadymotors.com, and are reviewed by the site owner first."}{" "}
          See the{" "}
          <Link href="/terms" className="underline underline-offset-4">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            privacy notice
          </Link>
          .
        </Notice>
      </section>
    </>
  );
}
