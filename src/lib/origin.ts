import { siteUrl } from "@/lib/site";

/** Rejects browser requests that originate from another site (a basic CSRF and abuse guard for JSON/upload routes). */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const host = new URL(origin).host;
      if (host !== req.headers.get("host") && host !== new URL(siteUrl).host) return false;
    } catch {
      return false;
    }
  }
  return req.headers.get("sec-fetch-site") !== "cross-site";
}
