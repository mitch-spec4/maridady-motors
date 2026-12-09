import type { VehicleCardData } from "@/lib/stock/types";

/**
 * Natural-language vehicle matching shared by the site search, the search page and the catalogue filter.
 * Understands prices ("under 6m", "over 900k", "1m-2m"), years ("2018") and everyday words ("auto", "sedan", "4x4").
 * Pure and dependency-free, so it runs in the browser and on the server.
 */
export type ParsedQuery = {
  /** Each entry is one word the user typed, with the alternatives it may stand for. */
  tokens: string[][];
  minPrice?: number;
  maxPrice?: number;
  year?: number;
  /** A Maridady stock ID such as "E118-036" (searched exactly, as on the original site). */
  stockId?: string;
  /** Human-readable summary of how the query was understood, e.g. ["Under KES 6M", "2018"]. */
  chips: string[];
};

const SYNONYMS: Record<string, string[]> = {
  auto: ["automatic"],
  automatic: ["automatic", "semi-automatic"],
  manual: ["manual"],
  petrol: ["petrol"],
  gas: ["petrol"],
  gasoline: ["petrol"],
  diesel: ["diesel"],
  hybrid: ["hybrid"],
  electric: ["electric"],
  ev: ["electric"],
  suv: ["suv"],
  "4x4": ["suv", "pickup"],
  "4wd": ["suv", "pickup"],
  jeep: ["suv"],
  sedan: ["saloon"],
  saloon: ["saloon"],
  estate: ["wagon"],
  wagon: ["wagon"],
  hatch: ["hatchback"],
  hatchback: ["hatchback"],
  pickup: ["pickup", "truck"],
  truck: ["pickup", "truck"],
  van: ["van", "wagon"],
  coupe: ["coupé"],
  family: ["suv", "wagon", "van"],
  lc: ["land cruiser"],
  prado: ["prado"],
  imported: ["import"],
  new: ["new"],
};

const STOP = new Set(["a", "an", "the", "for", "with", "in", "of", "and", "car", "cars", "vehicle", "vehicles", "kes", "ksh", "kshs", "shillings"]);

const UNIT = "(?:m|mn|mil|million|k|thousand)";
const NUM = "(\\d[\\d.,]*)";

function money(num: string, unit?: string) {
  const n = Number(num.replace(/,/g, ""));
  if (Number.isNaN(n)) return undefined;
  const u = (unit ?? "").toLowerCase();
  if (u.startsWith("m")) return Math.round(n * 1_000_000);
  if (u.startsWith("k") || u === "thousand") return Math.round(n * 1_000);
  // No unit: small numbers are assumed to be millions ("under 2"), large ones are shillings.
  return n < 1000 ? Math.round(n * 1_000_000) : Math.round(n);
}

export function formatMoneyShort(n: number) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

export function parseQuery(raw: string): ParsedQuery {
  let q = ` ${raw.toLowerCase().replace(/[“”"']/g, " ")} `;
  const out: ParsedQuery = { tokens: [], chips: [] };

  // Stock ID, e.g. "E118-036": matched exactly and nothing else is parsed.
  const stock = /\b([a-z]\d{2,4}-\d{2,4})\b/.exec(q);
  if (stock) {
    out.stockId = stock[1];
    out.chips.push(`Stock ID ${stock[1].toUpperCase()}`);
    return out;
  }

  // Range: "1m-2m", "1.5m to 3m"
  const range = new RegExp(`${NUM}\\s*(${UNIT})?\\s*(?:-|–|to)\\s*${NUM}\\s*(${UNIT})`, "i").exec(q);
  if (range) {
    const hi = money(range[3], range[4]);
    const lo = money(range[1], range[2] ?? range[4]);
    if (lo !== undefined && hi !== undefined) {
      out.minPrice = Math.min(lo, hi);
      out.maxPrice = Math.max(lo, hi);
      out.chips.push(`KES ${formatMoneyShort(out.minPrice)} – ${formatMoneyShort(out.maxPrice)}`);
      q = q.replace(range[0], " ");
    }
  }

  const upper = new RegExp(`(?:under|below|max|maximum|upto|up to|less than|cheaper than|<)\\s*(?:kes|ksh|kshs)?\\s*${NUM}\\s*(${UNIT})?`, "i").exec(q);
  if (upper && out.maxPrice === undefined) {
    const v = money(upper[1], upper[2]);
    if (v !== undefined) {
      out.maxPrice = v;
      out.chips.push(`Under KES ${formatMoneyShort(v)}`);
      q = q.replace(upper[0], " ");
    }
  }
  const lower = new RegExp(`(?:over|above|min|minimum|from|more than|at least|>)\\s*(?:kes|ksh|kshs)?\\s*${NUM}\\s*(${UNIT})?`, "i").exec(q);
  if (lower && out.minPrice === undefined) {
    const v = money(lower[1], lower[2]);
    if (v !== undefined) {
      out.minPrice = v;
      out.chips.push(`Over KES ${formatMoneyShort(v)}`);
      q = q.replace(lower[0], " ");
    }
  }

  const year = /\b(19[89]\d|20[0-3]\d)\b/.exec(q);
  if (year) {
    out.year = Number(year[1]);
    out.chips.push(year[1]);
    q = q.replace(year[0], " ");
  }

  for (const word of q.split(/[^a-z0-9àéèêîôûçé+-]+/i).filter(Boolean)) {
    if (STOP.has(word)) continue;
    out.tokens.push(SYNONYMS[word] ? [word, ...SYNONYMS[word]] : [word]);
  }
  return out;
}

const norm = (s: string) => s.toLowerCase();

/** 0 means "does not match". Higher is a better match. */
export function scoreCard(c: VehicleCardData, p: ParsedQuery): number {
  if (p.stockId) return c.stockId?.toLowerCase() === p.stockId ? 100 : 0;
  if (p.year !== undefined && c.year !== p.year) return 0;
  if (p.minPrice !== undefined || p.maxPrice !== undefined) {
    if (c.price === null) return 0;
    if (p.minPrice !== undefined && c.price < p.minPrice) return 0;
    if (p.maxPrice !== undefined && c.price > p.maxPrice) return 0;
  }

  const fields: [string, number][] = [
    [norm(c.model), 6],
    [norm(c.make), 5],
    [norm(c.body), 3],
    [norm(c.colour), 2],
    [norm(c.fuel), 2],
    [norm(c.transmission), 2],
    [norm(c.drive ?? ""), 2],
    [norm(c.condition), 1],
    [c.importOffer ? "import" : "", 1],
    [c.source === "dealer" ? "dealer" : c.source === "seller" ? "private seller" : "maridady", 1],
    [String(c.year), 1],
  ];

  let score = 1 + (c.featured ? 1 : 0);
  for (const alts of p.tokens) {
    let best = 0;
    for (const [text, weight] of fields) {
      if (!text) continue;
      const words = text.split(/[\s/-]+/);
      for (const a of alts) {
        if (words.some((w) => w.startsWith(a)) || (a.length >= 4 && text.includes(a))) best = Math.max(best, weight);
      }
    }
    if (best === 0) return 0; // every word must match something
    score += best;
  }
  return score;
}

export function searchCards(cards: VehicleCardData[], q: string): VehicleCardData[] {
  const parsed = parseQuery(q);
  if (parsed.tokens.length === 0 && parsed.chips.length === 0) return [];
  return cards
    .map((c) => ({ c, s: scoreCard(c, parsed) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.c.listedAt.localeCompare(a.c.listedAt))
    .map((x) => x.c);
}
