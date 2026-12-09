import type { MetadataRoute } from "next";
import { getPublishedVehicles } from "@/lib/stock/queries";
import { getAllPosts } from "@/lib/blog";
import { siteUrl } from "@/lib/site";
import { contentPages } from "@/data/pages";
import { opportunities } from "@/data/investments";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [vehicles, posts] = await Promise.all([getPublishedVehicles(), getAllPosts()]);
  const pages = [
    "",
    "/vehicles",
    "/about",
    "/import-on-behalf",
    "/sale-on-behalf",
    "/trade-in",
    "/team",
    "/book-appointment",
    "/car-alerts",
    "/car-carrier",
    "/referral",
    "/shop",
    "/dealers",
    "/review-your-car",
    "/sell",
    "/partners",
    "/car-loan-calculator",
    "/blog",
    "/contact",
    "/privacy",
    "/terms",
    "/reviews",
  ];
  return [
    ...pages.map((p) => ({ url: `${siteUrl}${p}` })),
    ...contentPages.map((p) => ({ url: `${siteUrl}/${p.slug}` })),
    ...opportunities.map((o) => ({ url: `${siteUrl}/importers-club/${o.slug}` })),
    ...vehicles.map((v) => ({ url: `${siteUrl}/vehicles/${v.slug}`, lastModified: v.updatedAt })),
    ...posts.map((p) => ({ url: `${siteUrl}/blog/${p.slug}`, lastModified: p.date })),
  ];
}
