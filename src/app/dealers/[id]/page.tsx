import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { MapPin, Phone } from "lucide-react";
import { scenes } from "@/data/vehicles";
import { PageHero } from "@/components/ui/PageHero";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getDealer } from "@/lib/dealers";
import { getPublishedVehicles } from "@/lib/stock/queries";
import { toCard } from "@/lib/stock/types";
import { phoneDigits, telHref } from "@/lib/contact";
import { formatDate } from "@/lib/format";

export async function generateStaticParams() {
  // Like the vehicle pages: dealer accounts live in private storage, so each profile is rendered when requested.
  return [{ id: "0000000000000000" }];
}

export async function generateMetadata({ params }: PageProps<"/dealers/[id]">): Promise<Metadata> {
  await connection();
  const d = await getDealer((await params).id);
  return d ? { title: d.company, description: `${d.company}${d.location ? `, ${d.location}` : ""}: cars for sale on Maridady Motors.` } : {};
}

export default async function DealerPage({ params }: PageProps<"/dealers/[id]">) {
  await connection();
  const { id } = await params;
  const d = await getDealer(id);
  if (!d) notFound();
  const cars = (await getPublishedVehicles()).filter((v) => v.ownerId === d.id).map(toCard);
  return (
    <>
      <PageHero
        eyebrow={d.demo ? "Demo dealer" : "Approved dealer"}
        title={d.company}
        intro={d.about ?? `Cars for sale by ${d.company}, an approved dealer on Maridady Motors.`}
        image={scenes.heroAlt}
        imageAlt=""
        crumbs={[{ label: "Home", href: "/" }, { label: "Dealers", href: "/dealers" }, { label: d.company }]}
      >
        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          {d.location && (
            <span className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-2">
              <MapPin aria-hidden className="size-4" /> {d.location}
            </span>
          )}
          <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-2 font-semibold hover:bg-white/20">
            <Phone aria-hidden className="size-4" /> {d.phone}
          </a>
          <a href={`https://wa.me/${phoneDigits(d.phone)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-2 font-semibold hover:bg-white/20">
            <WhatsAppIcon className="size-4" /> WhatsApp
          </a>
        </div>
      </PageHero>
      <section className="container-luxe py-16 sm:py-20" aria-labelledby="stock-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="stock-heading" className="font-display text-4xl">
            {cars.length} {cars.length === 1 ? "car" : "cars"} for sale
          </h2>
          <p className="text-sm text-mist">{d.demo ? "Demo dealer: calls go to the Maridady sales line." : `On Maridady since ${formatDate(d.since)}`}</p>
        </div>
        {cars.length === 0 ? (
          <p className="mt-10 rounded-lg border border-dashed border-white/15 px-6 py-14 text-center text-silver">This dealer has no cars on sale right now.</p>
        ) : (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((c) => (
              <li key={c.slug}>
                <VehicleCard vehicle={c} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
