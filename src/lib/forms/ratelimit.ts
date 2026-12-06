import "server-only";

/**
 * Small in-memory fixed-window limiter. On serverless hosting each instance has its own memory, so this is a
 * best-effort brake against bursts, not a hard guarantee. Pair it with a platform firewall rule for strict limits.
 */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false as const, retryAfter: Math.ceil((windowMs - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 2000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    // Hard cap so a flood of distinct keys cannot grow memory without bound: drop the oldest entries.
    for (const k of hits.keys()) {
      if (hits.size <= 5000) break;
      hits.delete(k);
    }
  }
  return { ok: true as const, retryAfter: 0 };
}

/** Vercel sets x-vercel-forwarded-for itself, so it cannot be spoofed by the visitor; the others are fallbacks. */
export function clientIp(headers: Headers) {
  const first = (h: string) => headers.get(h)?.split(",")[0]?.trim();
  return first("x-vercel-forwarded-for") || first("x-forwarded-for") || headers.get("x-real-ip") || "unknown";
}
