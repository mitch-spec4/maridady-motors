/**
 * Business information for the concept redesign.
 *
 * Phone numbers, WhatsApp, emails, address, departments and social links are edited by staff in Admin → Site content
 * (see src/lib/contact.ts and src/lib/content.ts). Anything that could not be verified is kept in `needsConfirmation`
 * so it can be shown with a clear label instead of being presented as fact.
 */

export const business = {
  name: "Maridady Motors",
  legalName: "Maridady Motors Limited",
  liveSite: "https://www.maridadymotors.com/",
  payment: {
    paybill: "",
    accountNumber: "Your phone number",
    featured30Days: 1200,
    featured15Days: 900,
    /** Starting listing fee for members posting a vehicle. The owner sets the real price (or switches it off) in Admin → Payments. */
    listingFee: 500,
  },
} as const;

/** Details published inconsistently (or not at all) on the live site. */
export const needsConfirmation = {
  featuredListingPrices: "Featured listing prices and the M-Pesa paybill are placeholders until Maridady Motors confirms them.",
} as const;

/**
 * This site is an unofficial concept, so it asks search engines to stay away. Once Maridady Motors has approved it, set
 * ALLOW_INDEXING=true (and redeploy) to let it be indexed.
 */
export const allowIndexing = process.env.ALLOW_INDEXING === "true";

/** Public address for links in metadata, WhatsApp messages and emails. On Vercel it falls back to the production domain. */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export type NavItem = { label: string; href: string; description?: string };

export const primaryNav: NavItem[] = [
  { label: "Vehicles", href: "/vehicles" },
  { label: "About", href: "/about" },
  { label: "Finance", href: "/car-loan-calculator" },
  { label: "Journal", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

/** The original site's menu, in its order (after Home). */
export const investmentNav: NavItem[] = [
  { label: "Import To Sell", href: "/importers-club", description: "Importers Club: invest in imports and earn on every resale" },
  { label: "Import To Lease", href: "/smart-cab", description: "Smart Cab: import a car that works for you" },
];

export const mainNav: NavItem[] = [
  { label: "About Us", href: "/about" },
  { label: "Stock List", href: "/vehicles" },
  { label: "Direct Importation", href: "/import-on-behalf" },
  { label: "Financing Plans", href: "/car-loan-calculator" },
  { label: "SACCO", href: "/sacco" },
  { label: "Driving School", href: "/driving-school" },
  { label: "Shop", href: "/shop" },
];

export const serviceNav: NavItem[] = [
  { label: "Import on Behalf", href: "/import-on-behalf", description: "Have a car imported for you" },
  { label: "Sale on Behalf", href: "/sale-on-behalf", description: "Have your car sold for you" },
  { label: "Trade-in", href: "/trade-in", description: "Put your car's value towards the next one" },
  { label: "Car Financing", href: "/car-loan-calculator#apply", description: "Bank asset finance and Flexi-Pay" },
  { label: "Importers Club", href: "/importers-club", description: "Invest in imports and earn on every resale" },
  { label: "Smart Cab", href: "/smart-cab", description: "Import to lease a car that works for you" },
  { label: "SACCO", href: "/sacco", description: "Save for your car and get up to 50% financed" },
  { label: "Driving Academy", href: "/driving-school", description: "Certified instructors, small classes" },
  { label: "Car Carrier", href: "/car-carrier", description: "Vehicle transport from the port or anywhere in Kenya" },
  { label: "Book an Appointment", href: "/book-appointment", description: "At our office, at your place or online" },
  { label: "Shop", href: "/shop", description: "Accessories, car care and merchandise" },
];

export const dealerNav: NavItem[] = [
  {
    label: "Partners",
    href: "/partners",
    description: "Partner benefits and dealer registration",
  },
  { label: "Our Dealers", href: "/dealers", description: "Dealers selling through Maridady and their cars" },
];

