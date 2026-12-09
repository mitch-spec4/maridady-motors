import stock from "@/data/stock.json";
import representative from "@/data/representative-photos.json";
import demoStock from "@/data/demo-stock.json";
import { PLACEHOLDER_IMAGE } from "./validate";
import type { BodyType, FuelType, PhotoCredit, Transmission, Vehicle } from "./types";

/** Freely licensed photos of each model (Wikimedia Commons), used until a listing's own photos are added. */
type ModelPhoto = PhotoCredit & { file: string };
const modelPhotos = representative as Record<string, ModelPhoto & { more?: ModelPhoto[] }>;
const gallery = (m: ModelPhoto & { more?: ModelPhoto[] }) => [m, ...(m.more ?? [])];
const creditFor = (p: PhotoCredit): PhotoCredit => ({ author: p.author, license: p.license, licenseUrl: p.licenseUrl, source: p.source });

/**
 * Optional starting listings (src/data/stock.json, photos in public/images/stock/<id>/). Used as the starting point
 * for live stock (imported once from the admin) and as a read-only fallback until then. Imported from maridadymotors.com on SNAPSHOT_DATE (see scripts in README).
 */
export const SNAPSHOT_DATE = "2026-12-02";

type Raw = {
  id: string; sourceUrl: string; location: string; order: number; year: number; make: string; model: string; colour: string;
  price: number; previousPrice: number | null; mileage: number | null; condition: string; body: string; fuel: string; transmission: string;
  duty: string | null; interior: string | null; engineCc: number | null; seats: number | null; features: string[]; notes: string[];
  addedMonthsAgo?: number; photoCount: number;
};
const listings = stock as Raw[];

const bodyMap: Record<string, BodyType> = { suv: "SUV", sedan: "Saloon", hatchback: "Hatchback", wagon: "Wagon", van: "Van", "pickup truck": "Pickup" };
const transmissionMap: Record<string, Transmission> = { automatic: "Automatic", "semi-automatic": "Semi-automatic", manual: "Manual" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function normalise(r: Raw): Vehicle {
  const base = new Date(`${SNAPSHOT_DATE}T09:00:00Z`).getTime();
  const months = r.addedMonthsAgo ?? 11;
  // Older listings are further back; within a group, the site's own order breaks ties.
  const listedAt = new Date(base - months * 30 * 86_400_000 - r.order * 60_000).toISOString();
  return {
    slug: r.id,
    sourceUrl: r.sourceUrl,
    make: r.make,
    model: r.model,
    year: r.year,
    price: r.price,
    previousPrice: r.previousPrice,
    mileage: r.mileage,
    transmission: transmissionMap[r.transmission ?? ""] ?? "Automatic",
    fuel: cap(r.fuel ?? "petrol") as FuelType,
    body: bodyMap[r.body ?? ""] ?? "SUV",
    colour: r.colour,
    location: r.location,
    engineCc: r.engineCc,
    seats: r.seats,
    condition: r.condition,
    duty: r.duty === "paid" ? "Duty paid" : r.duty,
    interior: r.interior ? cap(r.interior) : null,
    drive: r.notes.map((n) => /^Drive type: (\w+)/.exec(n)?.[1]).find(Boolean) ?? null,
    features: r.features,
    notes: r.notes,
    importOffer: r.notes.some((n) => /total landing cost/i.test(n)),
    // Listings whose photos have not been copied yet show a labelled photo of the model, or the "photos coming soon" card.
    images:
      r.photoCount > 0
        ? Array.from({ length: r.photoCount }, (_, i) => `/images/stock/${r.id}/${i}.jpg`)
        : modelPhotos[`${r.make}|${r.model}`] ? gallery(modelPhotos[`${r.make}|${r.model}`]).map((p) => p.file) : [PLACEHOLDER_IMAGE],
    ...(r.photoCount === 0 && modelPhotos[`${r.make}|${r.model}`]
      ? { photoCredit: creditFor(modelPhotos[`${r.make}|${r.model}`]), photoCredits: gallery(modelPhotos[`${r.make}|${r.model}`]).map(creditFor) }
      : {}),
    status: "published",
    source: "maridady",
    listedAt,
    updatedAt: listedAt,
    rank: r.order,
  };
}

/**
 * Demo inventory (src/data/demo-stock.json): realistic listings owned by the demo dealers, every one flagged demo.
 * Set DEMO_INVENTORY=off to leave it out of the built-in stock; once imported into storage, Admin → Demo content removes it.
 */
export const demoVehicles = demoStock as unknown as Vehicle[];

export const seedVehicles: Vehicle[] = [...listings.map(normalise), ...(process.env.DEMO_INVENTORY === "off" ? [] : demoVehicles)];
