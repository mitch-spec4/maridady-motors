import type { Metadata } from "next";
import { Suspense } from "react";
import { SNAPSHOT_DATE, scenes } from "@/data/vehicles";
import { formatDate } from "@/lib/format";
import { getPublishedCards } from "@/lib/stock/queries";
import type { VehicleCardData } from "@/lib/stock/types";
import { PageHero } from "@/components/ui/PageHero";
import { Notice } from "@/components/ui/Notice";
import { InventoryBrowser, PAGE_SIZE } from "@/components/vehicles/InventoryBrowser";
import { PopularCars } from "@/components/vehicles/PopularCars";
import { StockFaq } from "@/components/vehicles/StockFaq";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { isLaunched } from "@/lib/forms/config";

export const metadata: Metadata = {
  title: "All Vehicles",
  description:
    "Browse SUVs, MPVs, saloons, hatchbacks, wagons and pickups from Maridady Motors' listings. Search and filter by make, model, price, year, mileage, transmission and fuel.",
};

export default async function VehiclesPage() {
  const cards = await getPublishedCards();
  return (
    <>
      <PageHero
        eyebrow="All vehicles"
        title={
          <>
            Vehicles for sale <em className="text-silver">in Nairobi</em>
          </>
        }
        intro="Search and refine the listings by manufacturer, model, price, year, mileage, transmission and fuel type."
        image={scenes.prestige}
        imageAlt="Mercedes-Benz S-Class from the Maridady Motors Importers Club"
        crumbs={[{ label: "Home", href: "/" }, { label: "All vehicles" }]}
      />
      <section className="container-luxe py-16 sm:py-20">
        <Notice title="About these listings" className="mb-10">
          {isLaunched() ? (
            <>
              Prices, mileage and availability can change—please confirm with our team before you buy. Dealer and private-seller listings are
              posted by their owners and checked by the Maridady Motors team.
            </>
          ) : (
            <>
              Vehicles marked as Maridady stock were captured from maridadymotors.com on {formatDate(SNAPSHOT_DATE)}; prices, mileage and
              availability may have changed—please confirm with Maridady Motors. Dealer and private-seller listings are posted
              by their owners and reviewed by the owner of this concept site.
            </>
          )}
        </Notice>
        <Suspense fallback={<StaticFallback cards={cards} />}>
          <InventoryBrowser vehicles={cards} />
        </Suspense>
      </section>
      <PopularCars />
      <StockFaq />
    </>
  );
}

/** Server-rendered first page shown before filters hydrate (also indexed content). */
function StaticFallback({ cards }: { cards: VehicleCardData[] }) {
  return (
    <div className="lg:pl-[calc(18rem+3.5rem)]">
      <div className="h-13 rounded-md border border-white/10 bg-charcoal" />
      <ul className="mt-16 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {[...cards].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, PAGE_SIZE).map((v, i) => (
          <li key={v.slug}>
            <VehicleCard vehicle={v} priority={i < 3} />
          </li>
        ))}
      </ul>
    </div>
  );
}
