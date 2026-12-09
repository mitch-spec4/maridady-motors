import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import type { DeliveryMode, FormKind } from "./types";
import { getRetentionDays } from "./config";
import { backend as storageBackend } from "@/lib/storage";

export type StoredEnquiry = {
  id: string;
  kind: FormKind;
  label: string;
  receivedAt: string;
  mode: DeliveryMode;
  /** Whether the enquiry was emailed: sent, failed, or not attempted. */
  email: "sent" | "failed" | "not-configured";
  fields: { name: string; label: string; value: string }[];
  vehicle?: { slug: string; title: string; url: string };
  /** Photographs attached to a sale-on-behalf request (addresses under /media/uploads/requests/). */
  photos?: string[];
  /** Private documents (ids under documents/), opened by staff through /admin/documents/<id>. */
  documents?: { label: string; id: string }[];
};

export type StoredItem = StoredEnquiry & { pathname: string };

const PREFIX = "enquiries/";
const PATHNAME = /^enquiries\/\d{16}-[0-9A-F]{10}\.json$/;

/**
 * Production uses a private Vercel Blob store (BLOB_READ_WRITE_TOKEN). Without a token, local development
 * falls back to JSON files in ./.data (git-ignored). Production never falls back to local disk.
 */
function backend() {
  const b = storageBackend();
  if (b === "none") throw new Error("No storage configured: BLOB_READ_WRITE_TOKEN is missing.");
  return b;
}

const dir = () => path.join(process.cwd(), ".data");

/** Newest-first ordering: lexicographic order of the key is reverse chronological order. */
function pathnameFor(e: StoredEnquiry) {
  const rev = String(8_640_000_000_000_000 - new Date(e.receivedAt).getTime()).padStart(16, "0");
  return `${PREFIX}${rev}-${e.id}.json`;
}

export function isValidPathname(p: string) {
  return PATHNAME.test(p);
}

export async function saveEnquiry(e: StoredEnquiry) {
  const pathname = pathnameFor(e);
  const body = JSON.stringify(e);
  if (backend() === "blob") {
    await put(pathname, body, {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
      ttlDays: getRetentionDays(),
    });
  } else {
    const file = path.join(dir(), pathname);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body, "utf8");
  }
  return pathname;
}

async function readBlob(pathname: string): Promise<StoredItem | null> {
  const res = await get(pathname, { access: "private", useCache: false });
  if (!res || res.statusCode !== 200 || !res.stream) return null;
  const text = await new Response(res.stream).text();
  return { ...(JSON.parse(text) as StoredEnquiry), pathname };
}

/** Lists enquiries newest first. `max` caps how many are loaded. */
export async function listEnquiries(max = 200): Promise<StoredItem[]> {
  if (backend() === "blob") {
    const items: StoredItem[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: PREFIX, limit: Math.min(100, max - items.length), cursor });
      const loaded = await Promise.all(page.blobs.map((b) => readBlob(b.pathname).catch(() => null)));
      for (const l of loaded) if (l) items.push(l);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor && items.length < max);
    return items;
  }
  const folder = path.join(dir(), PREFIX);
  const names = (await fs.readdir(folder).catch(() => [] as string[])).filter((n) => n.endsWith(".json")).sort();
  const out: StoredItem[] = [];
  for (const n of names.slice(0, max)) {
    const text = await fs.readFile(path.join(folder, n), "utf8");
    out.push({ ...(JSON.parse(text) as StoredEnquiry), pathname: `${PREFIX}${n}` });
  }
  return out;
}

export async function deleteEnquiry(pathname: string) {
  if (!isValidPathname(pathname)) throw new Error("Invalid enquiry path.");
  if (backend() === "blob") await del(pathname);
  else await fs.rm(path.join(dir(), pathname), { force: true });
}
