import { cacheLife, cacheTag } from "next/cache";
import { readAllStock, readStock } from "./store";
import { toCard, type Vehicle, type VehicleCardData } from "./types";

/**
 * Cached reads for the public site. Every function carries the "stock" tag, which the admin and account
 * actions expire whenever a listing changes, so edits appear immediately.
 */
const byNewest = (a: Vehicle, b: Vehicle) => b.listedAt.localeCompare(a.listedAt) || (a.rank ?? 0) - (b.rank ?? 0);

export async function getPublishedVehicles(): Promise<Vehicle[]> {
  "use cache";
  cacheTag("stock");
  cacheLife("hours");
  return (await readAllStock()).filter((v) => v.status === "published" || v.status === "reserved").sort(byNewest);
}

export async function getPublishedCards(): Promise<VehicleCardData[]> {
  "use cache";
  cacheTag("stock");
  cacheLife("hours");
  return (await getPublishedVehicles()).map(toCard);
}

/** Recently sold vehicles, newest first, for the catalogue's "Sold" filter. */
export async function getSoldCards(): Promise<VehicleCardData[]> {
  "use cache";
  cacheTag("stock");
  cacheLife("hours");
  return (await readAllStock()).filter((v) => v.status === "sold").sort(byNewest).slice(0, 60).map(toCard);
}

/** A listing that is live, reserved or marked sold (each shows its own notice). Anything else is not public. */
export async function getPublicVehicle(slug: string): Promise<Vehicle | null> {
  "use cache";
  cacheTag("stock");
  cacheLife("hours");
  const v = await readStock(slug);
  return v && (v.status === "published" || v.status === "reserved" || v.status === "sold") ? v : null;
}

/** Flagged listings first, topped up with the highest-priced ones. */
export async function getFeaturedCards(count = 6): Promise<VehicleCardData[]> {
  "use cache";
  cacheTag("stock");
  cacheLife("hours");
  const cards = await getPublishedCards();
  const flagged = cards.filter((c) => c.featured);
  const rest = cards
    .filter((c) => !c.featured && c.price)
    .sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  return [...flagged, ...rest].slice(0, count);
}

export async function getRecentCards(count = 4): Promise<VehicleCardData[]> {
  "use cache";
  cacheTag("stock");
  cacheLife("hours");
  return (await getPublishedCards()).slice(0, count);
}

export async function getSimilarCards(slug: string, count = 3): Promise<VehicleCardData[]> {
  "use cache";
  cacheTag("stock");
  cacheLife("hours");
  const cards = await getPublishedCards();
  const ref = cards.find((c) => c.slug === slug) ?? (await getPublicVehicle(slug));
  if (!ref) return cards.slice(0, count);
  const price = ref.price ?? 2_000_000;
  return cards
    .filter((c) => c.slug !== slug)
    .map((c) => ({
      c,
      score:
        (c.body === ref.body ? 0 : 1) +
        (c.make === ref.make ? -0.3 : 0) +
        (c.model === ref.model ? -0.3 : 0) +
        Math.abs((c.price ?? price) - price) / price,
    }))
    .sort((a, b) => a.score - b.score)
    .slice(0, count)
    .map((x) => x.c);
}
