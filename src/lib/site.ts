/**
 * Business information for the concept redesign.
 *
 * Everything in `business` was taken from the public website (maridadymotors.com) at the time of the
 * redesign. Anything that could not be verified is kept in `needsConfirmation` so it can be shown
 * with a clear label instead of being presented as fact.
 */

export const business = {
  name: "Maridady Motors",
  legalName: "Maridady Motors Limited",
  phoneDisplay: "0709 888 777",
  phoneHref: "tel:+254709888777",
  whatsappNumber: "254709888777",
  email: "info@maridadymotors.com",
  dealersEmail: "info@maridadymotors.com",
  dealersPhoneDisplay: "0709 888 777",
  dealersPhoneHref: "tel:+254709888777",
  addressLines: ["Maridady Motors Limited, Head Office", "Kiambu Road, Ridgeways", "Nairobi, Kenya"],
  addressShort: "Kiambu Road, Ridgeways, Nairobi",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Maridady+Motors+Kiambu+Road+Ridgeways+Nairobi",
  facebookUrl: "https://www.facebook.com/MaridadyMotors",
  postalAddress: "P.O. Box 1893-00621, Village Market, Nairobi",
  social: [
    { label: "Facebook", href: "https://www.facebook.com/MaridadyMotors" },
    { label: "Instagram", href: "https://www.instagram.com/maridadymotors" },
    { label: "X (Twitter)", href: "https://twitter.com/MaridadyMotors" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/maridady-motors" },
  ],
  /** Department contacts listed in the footer of maridadymotors.com. */
  departments: [
    { label: "Sales & call centre", phone: "0709 888 777", email: "info@maridadymotors.com" },
    { label: "Investment", phone: "0709 888 222", email: "investment@maridadymotors.com" },
    { label: "SACCO", phone: "0709 888 333", email: "sacco@maridadymotors.com" },
    { label: "Marketing", phone: "0714 663 923", email: "marketing@maridadymotors.com" },
    { label: "Driving Academy", email: "drivingacademy@maridadymotors.com" },
    { label: "Complaints", email: "complaints@maridadymotors.com" },
  ],
  liveSite: "https://www.maridadymotors.com/",
  payment: {
    paybill: "",
    accountNumber: "Your phone number",
    featured30Days: 1200,
    featured15Days: 900,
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
];

export const dealerNav: NavItem[] = [
  {
    label: "Partners",
    href: "/partners",
    description: "Partner benefits and dealer registration",
  },
];

export function whatsappUrl(message: string) {
  return `https://wa.me/${business.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
