"use client";

import { useEffect, useState } from "react";
import { useSlugList } from "@/lib/slugStore";
import type { VehicleCardData } from "@/lib/stock/types";
import { VehicleCard } from "./VehicleCard";

const KEY = "vz-recent";

/** Remembers the vehicle being viewed (renders nothing). */
export function RecentTracker({ slug }: { slug: string }) {
  const { push, ready } = useSlugList(KEY, 8);
  useEffect(() => {
    if (ready) push(slug);
    // push is stable enough for this one-off effect; re-running on every list change would loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, ready]);
  return null;
}

/** The last few vehicles this browser looked at, newest first. */
export function RecentlyViewed({ exclude, heading = "Recently viewed" }: { exclude?: string; heading?: string }) {
  const { list, ready } = useSlugList(KEY, 8);
  const [cards, setCards] = useState<VehicleCardData[]>([]);
  const key = list.filter((s) => s !== exclude).slice(0, 4).join(",");

  useEffect(() => {
    if (!ready || !key) return;
    let live = true;
    fetch(`/api/vehicles?slugs=${encodeURIComponent(key)}`)
      .then((r) => r.json())
      .then((d: { vehicles: VehicleCardData[] }) => live && setCards(key.split(",").map((s) => d.vehicles.find((v) => v.slug === s)).filter((v): v is VehicleCardData => Boolean(v))))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [key, ready]);

  if (!ready || !key || cards.length === 0) return null;
  return (
    <section aria-labelledby="recent-heading" className="container-luxe pb-20">
      <h2 id="recent-heading" className="font-display text-3xl sm:text-4xl">
        {heading}
      </h2>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((v) => (
          <li key={v.slug}>
            <VehicleCard vehicle={v} sizes="(min-width: 1280px) 22vw, (min-width: 768px) 45vw, 100vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
