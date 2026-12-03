import { cacheLife, cacheTag } from "next/cache";
import { business } from "@/lib/site";
import { getJson } from "@/lib/storage";

/**
 * The listing fee a member pays to post a vehicle. It is stored as a product (products/listing-fee.json) whose price
 * and on/off switch the owner sets in Admin → Payments; until then the starting price in src/lib/site.ts applies.
 */
export const LISTING_FEE_ID = "listing-fee";
export const LISTING_FEE_PATH = `products/${LISTING_FEE_ID}.json`;

export const listingFeeDefault = {
  id: LISTING_FEE_ID,
  name: "Listing fee",
  kind: "listing" as const,
  price: business.payment.listingFee as number,
  days: 0,
  description: "One payment per vehicle. Once it is paid, your listing goes to the team for review.",
  active: true,
};

export type ListingFee = { price: number; active: boolean };

/** For public pages (cached; saving the fee calls updateTag("products")). Account and admin pages read it uncached. */
export async function getListingFee(): Promise<ListingFee> {
  "use cache";
  cacheTag("products");
  cacheLife("days");
  const saved = await getJson<Partial<ListingFee>>(LISTING_FEE_PATH).catch(() => null);
  return { price: saved?.price ?? listingFeeDefault.price, active: saved?.active ?? listingFeeDefault.active };
}
