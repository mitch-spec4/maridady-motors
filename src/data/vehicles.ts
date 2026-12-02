/**
 * Presentation constants for vehicle pages. The vehicles themselves live in `src/lib/stock`
 * (live storage, with the 30 November 2026 snapshot of maridadymotors.com as the starting point).
 */
import type { BodyType } from "@/lib/stock/types";

export { vehicleTitle } from "@/lib/stock/types";
export { SNAPSHOT_DATE } from "@/lib/stock/seed";

const car = (name: string) => `/images/cars/${name}.jpg`;
const site = (name: string) => `/images/site/${name}.jpg`;

/**
 * Body styles shown on the home page and in filters. `image` is a fallback photo of that body style; the home page
 * prefers a photo from current stock, and tiles without either are drawn as a typographic panel.
 */
export const bodyTypes: { value: BodyType; label: string; image?: string; blurb: string }[] = [
  { value: "SUV", label: "SUVs & 4x4s", image: car("toyota-rav4"), blurb: "Land Cruiser, Prado, Fortuner, Harrier, RAV4" },
  { value: "Van", label: "MPVs & vans", blurb: "Seven and eight seaters for family and business" },
  { value: "Hatchback", label: "Hatchbacks", image: car("mitsubishi-mirage"), blurb: "Efficient city companions" },
  { value: "Saloon", label: "Saloons", image: car("mercedes-c-class"), blurb: "Comfortable everyday saloons" },
  { value: "Wagon", label: "Wagons", blurb: "Space for family and business" },
  { value: "Pickup", label: "Pickups", blurb: "Built for work" },
];

export const priceRanges = [
  { value: "0-1000000", label: "Under KES 1M" },
  { value: "1000000-2000000", label: "KES 1M – 2M" },
  { value: "2000000-5000000", label: "KES 2M – 5M" },
  { value: "5000000-10000000", label: "KES 5M – 10M" },
  { value: "10000000-", label: "KES 10M and above" },
] as const;


/** Photography from the Maridady Motors website, used for page headers and editorial sections. */
export const scenes = {
  hero: site("hero"),
  heroAlt: site("owners-3"),
  landCruiserBeige: site("owners-6"),
  wheel: site("owners-5"),
  headlight: site("owners-4"),
  tailLight: site("owners-2"),
  pradoWhite: car("honda-crv"),
  dashboard: site("owners-1"),
  pajeroWhite: car("mitsubishi-outlander"),
  pajeroInterior: site("owners-5"),
  pajeroGrey: car("mazda-cx5"),
  harrier: car("toyota-rav4"),
  cx5: car("mazda-cx5"),
  prestige: car("mercedes-s-class"),
} as const;
