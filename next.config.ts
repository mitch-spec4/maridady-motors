import type { NextConfig } from "next";
import { posts } from "./src/data/posts";
import { opportunities } from "./src/data/investments";

// Old maridadymotors.com addresses that should keep working
const legacy: [string, string][] = [
  ["/car-details/:type/:slug", "/vehicles/:slug"], ["/car-listing/:page/:make([A-Za-z-]+)", "/vehicles?make=:make"], ["/car-listing/:path*", "/vehicles"], ["/home", "/"],
  ["/add-alert", "/car-alerts"], ["/smart-psvs", "/smart-cab"], ["/imposale", "/importers-club"], ["/car-detail/:id", "/vehicles"], ["/used-cars", "/vehicles"], ["/new-cars", "/vehicles?condition=New"],
  ["/blog/:page(\\d{1,3})", "/blog"], ["/about-us", "/about"], ["/my-team", "/team"], ["/get-financing", "/car-loan-calculator#apply"],
  ["/new-cars/get-financing", "/car-loan-calculator#apply"], ["/sell-car", "/sell"], ["/trade-in-car", "/trade-in"],
  ["/import-a-car", "/import-on-behalf"], ["/privacy-policy", "/privacy"], ["/register", "/account"],
  ["/review-testimonial", "/reviews"], ["/import_to_lease", "/smart-cab"],
  ["/import-to-sell", "/importers-club"], ["/private-seller-signup", "/account?tab=register"], ["/dealer", "/dealers"], ["/training", "/driving-school"],
];

// Nothing on this site loads scripts, styles, fonts, frames or media from other hosts, so the policy can be strict.
// (Next.js needs inline scripts/styles for hydration; it also needs eval in development, hence production only.)
// The one exception is the optional Zoho SalesIQ live chat, allowed only when its widget code is set.
const zoho = process.env.NEXT_PUBLIC_ZOHO_SALESIQ_WIDGET ? " https://*.zoho.com https://*.zohopublic.com https://*.zohocdn.com" : "";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${zoho}`,
  `style-src 'self' 'unsafe-inline'${zoho}`,
  `img-src 'self' data: blob:${zoho}`,
  `font-src 'self' data:${zoho}`,
  `connect-src 'self'${zoho}${zoho && " wss://*.zoho.com wss://*.zohopublic.com"}`,
  ...(zoho ? [`frame-src${zoho}`, `media-src 'self'${zoho}`] : []),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Optimised images stay cached for 31 days, so repeat views never wait for (or pay for) a new transformation.
  images: { minimumCacheTTL: 2678400 },
  cacheComponents: true,
  async redirects() {
    return [
      ...posts.filter((p) => p.legacyId).map((p) => ({ source: `/blog-detail/${p.legacyId}`, destination: `/blog/${p.slug}`, permanent: true })),
      // The old stock list's import tab: /car-listing/1?type=import-cars
      { source: "/car-listing/:path*", has: [{ type: "query", key: "type", value: "import-cars" }], destination: "/vehicles?location=Imports", permanent: true },
      { source: "/shop/", destination: "/shop", permanent: true },
      ...opportunities.map((o) => ({ source: `/importers-club/detail/${o.legacyId}`, destination: `/importers-club/${o.slug}`, permanent: true })),
      { source: "/importers-club/detail/:id", destination: "/importers-club#opportunities", permanent: true },
      ...legacy.map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
          ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
