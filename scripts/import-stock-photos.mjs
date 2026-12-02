#!/usr/bin/env node
/**
 * Copies the photo gallery of every listing in src/data/stock.json from its page on maridadymotors.com into
 * public/images/stock/<listing id>/0.jpg, 1.jpg, … (resized to 1600 px) and records the number of photos.
 *
 * Run it only with Maridady Motors' permission (the photos are theirs):
 *   node scripts/import-stock-photos.mjs
 *
 * The old site only serves its photos to its own pages, so requests say they come from maridadymotors.com.
 * Listings that already have photos are skipped; pass --force to download them again.
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const STOCK = path.join(ROOT, "src/data/stock.json");
const OUT = path.join(ROOT, "public/images/stock");
const SITE = "https://www.maridadymotors.com/";
const headers = { "User-Agent": "Mozilla/5.0 (Maridady Motors website migration)", Referer: SITE };
const force = process.argv.includes("--force");

/** Gallery photos are the `<img class="p-2 w-100">` elements between the title and "Latest Deliveries". */
function galleryUrls(html) {
  const start = html.indexOf("for sale in Kenya");
  const end = html.indexOf("Latest Deliveries", start);
  const part = html.slice(start, end > 0 ? end : undefined);
  const urls = [];
  for (const m of part.matchAll(/<img class="p-2 w-100"([\s\S]*?)>/g)) {
    const src = /\ssrc="([^"]+)"/.exec(m[1])?.[1];
    if (src && /\.(jpe?g|png|webp)$/i.test(src) && !urls.includes(src)) urls.push(src);
  }
  return urls;
}

const listings = JSON.parse(await fs.readFile(STOCK, "utf8"));
let total = 0;
for (const l of listings) {
  if (l.photoCount > 0 && !force) continue;
  try {
    const page = await fetch(l.sourceUrl, { headers });
    if (!page.ok) throw new Error(`listing page ${page.status}`);
    const urls = galleryUrls(await page.text());
    const dir = path.join(OUT, l.id);
    await fs.mkdir(dir, { recursive: true });
    let n = 0;
    for (const url of urls) {
      const res = await fetch(url, { headers });
      if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      await sharp(buf).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80, progressive: true, mozjpeg: true }).toFile(path.join(dir, `${n}.jpg`));
      n++;
    }
    l.photoCount = n;
    total += n;
    console.log(`${l.id}: ${n} photo${n === 1 ? "" : "s"}`);
  } catch (err) {
    console.error(`${l.id}: failed (${err instanceof Error ? err.message : err})`);
  }
}
await fs.writeFile(STOCK, JSON.stringify(listings, null, 1) + "\n");
console.log(`\nDone: ${total} photos. Commit public/images/stock and src/data/stock.json, then redeploy.`);
