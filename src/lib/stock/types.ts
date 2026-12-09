export type Transmission = "Automatic" | "Semi-automatic" | "Manual";
export type FuelType = "Petrol" | "Diesel" | "Hybrid" | "Electric";
export const bodyOptions = ["SUV", "Saloon", "Hatchback", "Wagon", "Pickup", "Van", "Coupé", "Convertible", "Truck", "Other"] as const;
export type BodyType = (typeof bodyOptions)[number];

/** "hidden": taken off the site by its owner (unpublished); it can be put back live without another review. */
export type ListingStatus = "pending" | "published" | "reserved" | "rejected" | "sold" | "hidden";
export type ListingSource = "maridady" | "dealer" | "seller";

export const transmissionOptions: Transmission[] = ["Automatic", "Semi-automatic", "Manual"];
export const fuelOptions: FuelType[] = ["Petrol", "Diesel", "Hybrid", "Electric"];
export const conditionOptions = ["Foreign used", "Locally used", "New"] as const;
export const dutyOptions = ["Duty paid", "Duty not paid", "Duty exempted"] as const;
export const driveOptions = ["2WD", "4WD", "AWD", "FWD", "RWD"] as const;
export const interiorOptions = ["Cloth", "Half leather", "Full leather"] as const;

/** The equipment checklist used on the existing Maridady listings. */
export const featureOptions = [
  "4WD",
  "360 Degree Cameras",
  "AM/FM Radio",
  "Air Conditioning",
  "Airbags",
  "Alloy Wheels",
  "Anti-Lock Brakes",
  "Armrests",
  "CD Player",
  "Cup Holders",
  "Electric Mirrors",
  "Electric Windows",
  "Fog Lights",
  "Keyless Entry",
  "Lane assist",
  "Power Steering",
  "Rear Camera",
  "Sun Roof",
  "Tinted Windows",
  "Traction Control",
  "Turbo Charged",
  "Wheel Locks",
  "Xenon Lights",
] as const;

export type Vehicle = {
  slug: string;
  /** Address of the original listing on maridadymotors.com (only for the imported snapshot). */
  sourceUrl?: string;
  make: string;
  model: string;
  year: number;
  /** Listed price in KES, or null when no price is shown. */
  price: number | null;
  previousPrice: number | null;
  mileage: number | null;
  transmission: Transmission;
  fuel: FuelType;
  body: BodyType;
  colour: string;
  engineCc: number | null;
  seats: number | null;
  condition: string;
  duty: string | null;
  interior: string | null;
  /** Drive type (2WD, 4WD, AWD, FWD, RWD), when known. */
  drive?: string | null;
  /** The seller is open to offers: shown as "Negotiable" by the price. */
  negotiable?: boolean;
  features: string[];
  /** Free-text notes (the original listing's own wording for imported stock). */
  notes: string[];
  description?: string;
  location?: string;
  /** Listing quotes a total landing cost (import on behalf offer). */
  importOffer: boolean;
  images: string[];
  status: ListingStatus;
  source: ListingSource;
  ownerId?: string;
  /** Demo inventory: removed by Admin → Demo content, never mixed up with real stock. */
  demo?: boolean;
  featured?: boolean;
  /** A paid or scheduled feature ends at this time; empty means featured until switched off. */
  featuredUntil?: string;
  rejectionReason?: string;
  /** Members' listings posted while a listing fee applies. "unpaid" listings wait for the fee before they go for review. */
  listingFee?: { status: "unpaid" | "paid" | "waived"; paymentId?: string; at?: string; by?: string };
  listedAt: string;
  updatedAt: string;
  /** Position on the original site (0 = newest); used only to order the imported snapshot. */
  rank?: number;
  /**
   * Set when the listing shows a freely licensed photo of the same model instead of the car itself (until the
   * dealership's own photos are added). Always labelled "Representative photo" with the photographer's credit.
   */
  photoCredit?: PhotoCredit;
  /** One credit per photo, in the same order as images, when the photos come from different photographers. */
  photoCredits?: PhotoCredit[];
};

export type PhotoCredit = { author: string; license: string; licenseUrl: string; source: string };

/** The small subset of a listing needed to draw a card; keeps list pages light. */
export type VehicleCardData = Pick<
  Vehicle,
  | "slug"
  | "make"
  | "model"
  | "year"
  | "price"
  | "previousPrice"
  | "mileage"
  | "transmission"
  | "fuel"
  | "body"
  | "colour"
  | "engineCc"
  | "condition"
  | "importOffer"
  | "listedAt"
  | "source"
  | "features"
  | "drive"
> & { stockId?: string; representative?: boolean; image: string; image2?: string; featured: boolean; location: string | null; status: "published" | "reserved" | "sold" };

/** The locations the original site filters by. A listing may state any place; these match by name (for example "Westlands, Nairobi" is in Nairobi). */
export const locationOptions = ["Nairobi", "On Ship", "At Port Clearing", "Imports"] as const;

export const vehicleTitle = (v: Pick<Vehicle, "year" | "make" | "model">) => `${v.year} ${v.make} ${v.model}`;

/** A listing still waiting for review whose fee is unpaid (while the fee is switched on), so it cannot be approved yet. */
export const feeDue = (v: Pick<Vehicle, "listingFee" | "status">, feeActive: boolean) =>
  feeActive && v.listingFee?.status === "unpaid" && (v.status === "pending" || v.status === "rejected");

/** Featured and not past its end date. Cached lists may lag by up to an hour. */
export const isFeatured = (v: Pick<Vehicle, "featured" | "featuredUntil">) =>
  Boolean(v.featured) && (!v.featuredUntil || v.featuredUntil > new Date().toISOString());

/** Maridady's own stock number, kept in the listing notes ("Stock ID E118-036"). */
export const stockIdOf = (v: Pick<Vehicle, "notes">) => v.notes.map((n) => /^Stock ID (\S+)/.exec(n)?.[1]).find(Boolean);

/** The listed colour, or undefined when the listing does not state one. */
export const knownColour = (v: Pick<Vehicle, "colour">) => (v.colour && v.colour !== "Not stated" ? v.colour : undefined);

/** True while the listing still shows a representative model photo rather than photos of the car itself. */
export const isRepresentative = (v: Pick<Vehicle, "images" | "photoCredit">) =>
  Boolean(v.photoCredit) && v.images.length > 0 && v.images.every((i) => i.startsWith("/images/representative/"));

export function toCard(v: Vehicle): VehicleCardData {
  return {
    slug: v.slug,
    make: v.make,
    model: v.model,
    year: v.year,
    price: v.price,
    previousPrice: v.previousPrice,
    mileage: v.mileage,
    transmission: v.transmission,
    fuel: v.fuel,
    body: v.body,
    colour: v.colour,
    engineCc: v.engineCc,
    condition: v.condition,
    importOffer: v.importOffer,
    listedAt: v.listedAt,
    source: v.source,
    features: v.features,
    ...(v.drive ? { drive: v.drive } : {}),
    stockId: stockIdOf(v),
    ...(isRepresentative(v) ? { representative: true } : {}),
    image: v.images[0] ?? "",
    image2: v.images[1],
    featured: isFeatured(v),
    location: v.location ?? null,
    status: v.status === "reserved" ? "reserved" : v.status === "sold" ? "sold" : "published",
  };
}
