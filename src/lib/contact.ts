/**
 * The dealership details that staff edit in Admin → Site content: phone numbers, WhatsApp, emails, address,
 * department contacts, social links, the homepage figures and the finance estimate shown on car pages.
 *
 * The defaults are the details published on maridadymotors.com when the site was built. Whatever staff save
 * replaces them everywhere on the site. This file is safe to use in the browser.
 */

export type Department = { label: string; phone: string; email: string };
export type SocialLink = { label: string; href: string };

export type Contact = {
  /** Main phone, as people should read it, e.g. "0709 888 777". */
  phone: string;
  /** Number that receives WhatsApp messages. */
  whatsapp: string;
  email: string;
  /** Contact for dealers and partners; empty means the main phone or email. */
  dealersPhone: string;
  dealersEmail: string;
  addressLines: string[];
  /** One line, used where space is short. */
  addressShort: string;
  mapsUrl: string;
  postalAddress: string;
  social: SocialLink[];
  departments: Department[];
};

/** Homepage highlight, e.g. "5,000+" / "Cars imported and delivered". */
export type Figure = { value: string; label: string };

/** Assumptions behind the illustrative "or about KES … per month" figure on car pages and the calculator's starting values. */
export type Estimate = { depositPercent: number; rate: number; months: number };

export type SiteSettings = { contact: Contact; figures: Figure[]; estimate: Estimate };

export const defaultSettings: SiteSettings = {
  contact: {
    phone: "0709 888 777",
    whatsapp: "0709 888 777",
    email: "info@maridadymotors.com",
    dealersPhone: "",
    dealersEmail: "",
    addressLines: ["Maridady Motors Limited, Head Office", "Kiambu Road, Ridgeways", "Nairobi, Kenya"],
    addressShort: "Kiambu Road, Ridgeways, Nairobi",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Maridady+Motors+Kiambu+Road+Ridgeways+Nairobi",
    postalAddress: "P.O. Box 1893-00621, Village Market, Nairobi",
    social: [
      { label: "Facebook", href: "https://www.facebook.com/MaridadyMotors" },
      { label: "Instagram", href: "https://www.instagram.com/maridadymotors" },
      { label: "X (Twitter)", href: "https://twitter.com/MaridadyMotors" },
      { label: "LinkedIn", href: "https://www.linkedin.com/company/maridady-motors" },
    ],
    departments: [
      { label: "Sales & call centre", phone: "0709 888 777", email: "info@maridadymotors.com" },
      { label: "Investment", phone: "0709 888 222", email: "investment@maridadymotors.com" },
      { label: "SACCO", phone: "0709 888 333", email: "sacco@maridadymotors.com" },
      { label: "Marketing", phone: "0714 663 923", email: "marketing@maridadymotors.com" },
      { label: "Driving Academy", phone: "", email: "drivingacademy@maridadymotors.com" },
      { label: "Complaints", phone: "", email: "complaints@maridadymotors.com" },
    ],
  },
  figures: [
    { value: "5,000+", label: "Cars imported and delivered" },
    { value: "Since 2012", label: "Selling and importing cars" },
    { value: "60 months", label: "Longest finance term" },
  ],
  // A 30% deposit (the old site quotes 10–30%) at the calculator's usual rate and term. Real terms are set by the bank.
  estimate: { depositPercent: 30, rate: 14, months: 48 },
};

/** International digits without "+", e.g. "0709 888 777" → "254709888777". Kenyan numbers may be written locally. */
export function phoneDigits(phone: string): string {
  const d = phone.replace(/[^\d+]/g, "");
  if (/^\+\d{7,15}$/.test(d)) return d.slice(1);
  if (/^0\d{9}$/.test(d)) return `254${d.slice(1)}`;
  if (/^[17]\d{8}$/.test(d)) return `254${d}`;
  return d.replace(/\D/g, "");
}

/** True when the text is a phone number the site can link to. */
export const isPhone = (phone: string) => /^\d{9,15}$/.test(phoneDigits(phone)) && /^[\d\s()+-]+$/.test(phone.trim());

export const telHref = (phone: string) => `tel:+${phoneDigits(phone)}`;

export const whatsappLink = (c: Pick<Contact, "whatsapp">, message: string) => `https://wa.me/${phoneDigits(c.whatsapp)}?text=${encodeURIComponent(message)}`;

export const dealersPhone = (c: Contact) => c.dealersPhone || c.phone;
export const dealersEmail = (c: Contact) => c.dealersEmail || c.email;
export const facebookUrl = (c: Contact) => c.social.find((s) => /(^|\.)facebook\.com\//i.test(s.href.replace(/^https?:\/\//, "")))?.href;

/** Saved settings laid over the defaults, so a field that was never saved keeps its default. */
export function withDefaults(saved: Partial<SiteSettings> | null | undefined): SiteSettings {
  if (!saved) return defaultSettings;
  return {
    contact: { ...defaultSettings.contact, ...saved.contact },
    figures: Array.isArray(saved.figures) ? saved.figures : defaultSettings.figures,
    estimate: { ...defaultSettings.estimate, ...saved.estimate },
  };
}
