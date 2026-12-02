import type { MetadataRoute } from "next";
import { allowIndexing, siteUrl } from "@/lib/site";

// Unofficial concept: crawlers are asked to stay away until ALLOW_INDEXING=true. Private areas are never crawlable.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", ...(allowIndexing ? { allow: "/" } : {}), disallow: allowIndexing ? ["/admin", "/api", "/account", "/media", "/newsletter", "/search", "/saved"] : ["/"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
