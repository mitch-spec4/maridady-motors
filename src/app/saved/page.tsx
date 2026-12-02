import type { Metadata } from "next";
import { getPublishedCards } from "@/lib/stock/queries";
import { SavedList } from "@/components/vehicles/SavedList";

export const metadata: Metadata = {
  title: "Saved vehicles",
  description: "Your shortlist of vehicles.",
  robots: { index: false, follow: false },
};

export default async function SavedPage() {
  const cards = await getPublishedCards();
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <p className="eyebrow text-mist">Your shortlist</p>
      <h1 className="mt-3 font-display text-5xl sm:text-6xl">Saved vehicles</h1>
      <p className="mt-4 max-w-xl text-silver">Kept in this browser only. No account needed.</p>
      <SavedList cards={cards} />
    </section>
  );
}
