import type { Post } from "@/data/posts";
import { getAllPosts } from "@/lib/blog";
import { getPublishedCards } from "@/lib/stock/queries";
import type { VehicleCardData } from "@/lib/stock/types";
import { parseQuery, searchCards } from "./match";
import { sitePages, type SitePage } from "./pages";

export type PostHit = Pick<Post, "slug" | "title" | "excerpt" | "category" | "date" | "image">;

export type SearchResults = {
  query: string;
  chips: string[];
  vehicles: VehicleCardData[];
  totalVehicles: number;
  posts: PostHit[];
  pages: SitePage[];
};

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

function textScore(haystack: string, tokens: string[], weight: number) {
  const hay = words(haystack);
  let hits = 0;
  for (const t of tokens) if (hay.some((w) => w.startsWith(t))) hits++;
  return hits === tokens.length ? weight : 0;
}

/** Searches vehicles, articles and pages. Cheap enough to run on every keystroke (data is cached). */
export async function searchSite(query: string, opts: { vehicleLimit?: number } = {}): Promise<SearchResults> {
  const q = query.trim().slice(0, 100);
  const parsed = parseQuery(q);
  const textTokens = parsed.tokens.map((alts) => alts[0]);
  const empty: SearchResults = { query: q, chips: parsed.chips, vehicles: [], totalVehicles: 0, posts: [], pages: [] };
  if (!q || (textTokens.length === 0 && parsed.chips.length === 0)) return empty;

  const matched = searchCards(await getPublishedCards(), q);

  let postHits: PostHit[] = [];
  let pageHits: SitePage[] = [];
  if (textTokens.length > 0) {
    postHits = (await getAllPosts())
      .map((p) => ({
        p,
        s:
          textScore(p.title, textTokens, 5) +
          textScore(`${p.category} ${p.excerpt}`, textTokens, 2) +
          textScore(p.body.map((b) => ("text" in b ? b.text : "items" in b ? b.items.join(" ") : "")).join(" "), textTokens, 1),
      }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map(({ p }) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category, date: p.date, image: p.image }));

    pageHits = sitePages
      .map((p) => ({ p, s: textScore(p.title, textTokens, 5) + textScore(`${p.keywords} ${p.description}`, textTokens, 2) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.p);
  }

  return {
    query: q,
    chips: parsed.chips,
    vehicles: matched.slice(0, opts.vehicleLimit ?? 8),
    totalVehicles: matched.length,
    posts: postHits,
    pages: pageHits,
  };
}
