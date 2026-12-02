import { NextResponse, type NextRequest } from "next/server";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { searchSite } from "@/lib/search/site";

/** Public data only (published listings, articles, pages), so this is safe to cache briefly. */
export async function GET(req: NextRequest) {
  if (!rateLimit(`search:${clientIp(req.headers)}`, 120, 60 * 1000).ok) {
    return NextResponse.json({ error: "Too many searches. Please slow down." }, { status: 429 });
  }
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  const results = await searchSite(q, { vehicleLimit: 5 });
  return NextResponse.json(
    { ...results, posts: results.posts.slice(0, 3), pages: results.pages.slice(0, 4) },
    { headers: { "Cache-Control": "public, max-age=30, s-maxage=30, stale-while-revalidate=60" } },
  );
}
