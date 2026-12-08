import type { Post } from "@/data/posts";
import type { Contact } from "./contact";
import { allowIndexing, business, siteUrl } from "./site";
import { isRepresentative, vehicleTitle, type Vehicle } from "./stock/types";
import { isLaunched } from "@/lib/forms/config";

/** Structured data (schema.org). Only facts that are on the page or in the listing are included; nothing is invented. */
const abs = (path: string) => new URL(path, siteUrl).toString();
const ctx = { "@context": "https://schema.org" } as const;

export const websiteLd = () => ({
  ...ctx,
  "@type": "WebSite",
  name: isLaunched() ? "Maridady Motors" : "Maridady Motors (concept redesign)",
  url: siteUrl,
  potentialAction: { "@type": "SearchAction", target: `${siteUrl}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
});

/** Describes the dealership itself, so it is only published once the owner has switched indexing on (i.e. Maridady approved this site). */
export const dealerLd = (c: Contact) =>
  allowIndexing
    ? {
        ...ctx,
        "@type": "AutoDealer",
        name: business.name,
        url: siteUrl,
        telephone: c.phone,
        email: c.email,
        address: { "@type": "PostalAddress", streetAddress: c.addressLines.join(", "), addressCountry: "KE" },
        sameAs: c.social.map((s) => s.href),
      }
    : null;

const availability = { published: "InStock", reserved: "LimitedAvailability", sold: "SoldOut", pending: "OutOfStock", rejected: "OutOfStock", hidden: "OutOfStock" } as const;

export const vehicleLd = (v: Vehicle) => ({
  ...ctx,
  "@type": "Car",
  name: vehicleTitle(v),
  url: abs(`/vehicles/${v.slug}`),
  brand: { "@type": "Brand", name: v.make },
  model: v.model,
  vehicleModelDate: String(v.year),
  bodyType: v.body,
  color: v.colour && v.colour !== "Not stated" ? v.colour : undefined,
  fuelType: v.fuel,
  vehicleTransmission: v.transmission,
  itemCondition: `https://schema.org/${v.condition === "New" ? "NewCondition" : "UsedCondition"}`,
  // A representative model photo is not a picture of this car, so it is not offered as one.
  ...(isRepresentative(v) ? {} : { image: v.images.slice(0, 6).map(abs) }),
  ...(v.mileage !== null ? { mileageFromOdometer: { "@type": "QuantitativeValue", value: v.mileage, unitCode: "KMT" } } : {}),
  ...(v.engineCc ? { vehicleEngine: { "@type": "EngineSpecification", engineDisplacement: { "@type": "QuantitativeValue", value: v.engineCc, unitCode: "CMQ" } } } : {}),
  ...(v.price !== null ? { offers: { "@type": "Offer", price: v.price, priceCurrency: "KES", availability: `https://schema.org/${availability[v.status]}`, url: abs(`/vehicles/${v.slug}`) } } : {}),
});

export const articleLd = (p: Post) => ({
  ...ctx,
  "@type": "Article",
  headline: p.title,
  description: p.excerpt,
  datePublished: p.date,
  image: abs(p.image),
  mainEntityOfPage: abs(`/blog/${p.slug}`),
  author: { "@type": "Organization", name: p.sourceUrl || isLaunched() ? business.name : "Maridady Motors concept site team" },
});

export const breadcrumbLd = (trail: [name: string, path: string][]) => ({
  ...ctx,
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })),
});
