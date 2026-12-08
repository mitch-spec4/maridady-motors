import type { NextConfig } from "next";
import { posts } from "./src/data/posts";

// Old maridadymotors.com addresses that should keep working
const legacy: [string, string][] = [
  ["/car-details/:type/:slug", "/vehicles/:slug"], ["/car-listing/:page/:make([A-Za-z-]+)", "/vehicles?make=:make"], ["/car-listing/:path*", "/vehicles"], ["/home", "/"],
  ["/add-alert", "/car-alerts"], ["/smart-psvs", "/smart-cab"], ["/imposale", "/importers-club"], ["/car-detail/:id", "/vehicles"], ["/used-cars", "/vehicles"], ["/new-cars", "/vehicles?condition=New"],
  ["/blog/:page(\\d{1,3})", "/blog"], ["/about-us", "/about"], ["/my-team", "/team"], ["/get-financing", "/car-loan-calculator#apply"],
  ["/new-cars/get-financing", "/car-loan-calculator#apply"], ["/sell-car", "/sell"], ["/trade-in-car", "/trade-in"],
  ["/import-a-car", "/import-on-behalf"], ["/privacy-policy", "/privacy"], ["/register", "/account"],
  ["/review-testimonial", "/reviews"], ["/importers-club/detail/:id", "/importers-club"], ["/import_to_lease", "/smart-cab"],
];

// Nothing on this site loads scripts, styles, fonts, frames or media from other hosts, so the policy can be strict.
// (Next.js needs inline scripts/styles for hydration; it also needs eval in development, hence production only.)
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  async redirects() {
    return [
      ...posts.filter((p) => p.legacyId).map((p) => ({ source: `/blog-detail/${p.legacyId}`, destination: `/blog/${p.slug}`, permanent: true })),
      // The old stock list's import tab: /car-listing/1?type=import-cars
      { source: "/car-listing/:path*", has: [{ type: "query", key: "type", value: "import-cars" }], destination: "/vehicles?location=Imports", permanent: true },
      { source: "/shop/", destination: "/shop", permanent: true },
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
