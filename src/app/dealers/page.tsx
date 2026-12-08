import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Store } from "lucide-react";
import { scenes } from "@/data/vehicles";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { listDealers } from "@/lib/dealers";
import { getPublishedVehicles } from "@/lib/stock/queries";

export const metadata: Metadata = {
  title: "Dealers",
  description: "Approved car dealers selling on Maridady Motors: browse each dealer's stock and contact them directly.",
};

export default async function DealersPage() {
  const [dealers, stock] = await Promise.all([listDealers(), getPublishedVehicles()]);
  const count = (id: string) => stock.filter((v) => v.ownerId === id).length;
  return (
    <>
      <PageHero
        eyebrow="Marketplace"
        title={
          <>
            Approved <em className="text-silver">dealers</em>
          </>
        }
        intro="Every dealer on Maridady is approved by our team before they can sell. Browse their stock and contact them directly."
        image={scenes.hero}
        imageAlt="Cars on display at a Nairobi car yard"
        crumbs={[{ label: "Home", href: "/" }, { label: "Dealers" }]}
      />
      <section className="container-luxe py-20 sm:py-24">
        {dealers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/15 px-6 py-14 text-center text-silver">No dealers are listed yet.</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {dealers.map((d) => (
              <li key={d.id}>
                <Link href={`/dealers/${d.id}`} className="group flex h-full flex-col rounded-lg bg-charcoal p-6 transition-colors hover:bg-carbon">
                  <Store aria-hidden className="size-6 text-silver" />
                  <p className="mt-4 font-display text-2xl group-hover:underline">{d.company}</p>
                  {d.location && (
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-silver">
                      <MapPin aria-hidden className="size-4" /> {d.location}
                    </p>
                  )}
                  {d.about && <p className="mt-3 text-sm text-mist">{d.about}</p>}
                  <p className="mt-auto pt-5 text-sm font-semibold">
                    {count(d.id)} {count(d.id) === 1 ? "car" : "cars"} for sale →
                    {d.demo && <span className="ml-2 rounded-md bg-amber-300/15 px-2 py-0.5 text-[0.625rem] uppercase tracking-[0.14em] text-amber-200">Demo</span>}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-16 rounded-lg bg-charcoal p-8 sm:flex sm:items-center sm:justify-between sm:gap-8">
          <div>
            <h2 className="font-display text-3xl">Sell your stock on Maridady</h2>
            <p className="mt-2 max-w-xl text-silver">Create an account and choose “Dealer”. Our team approves dealer accounts, then your listings show your business name and contacts.</p>
          </div>
          <ButtonLink href="/account?tab=register" className="mt-6 sm:mt-0">
            Apply as a dealer
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
