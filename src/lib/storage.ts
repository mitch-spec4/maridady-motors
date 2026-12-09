import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";

/**
 * One storage layer for stock, accounts, subscribers and uploaded photos.
 *
 * - blob: a private Vercel Blob store (BLOB_READ_WRITE_TOKEN). Used in production.
 * - fs:   JSON/bytes under ./.data. Development only.
 * - none: production without a token (e.g. a local `next build`). Reads return nothing and writes fail.
 */
export type Backend = "blob" | "fs" | "none";

export function backend(): Backend {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  // STORAGE_DRIVER=fs lets a production build keep its data in ./.data (local tests, one self-hosted server). Not for Vercel.
  return process.env.NODE_ENV !== "production" || process.env.STORAGE_DRIVER === "fs" ? "fs" : "none";
}

export class StorageUnavailableError extends Error {
  constructor() {
    super("Storage is not configured.");
    this.name = "StorageUnavailableError";
  }
}

export class AlreadyExistsError extends Error {
  constructor() {
    super("Already exists.");
    this.name = "AlreadyExistsError";
  }
}

const root = () => path.join(process.cwd(), ".data");
const safe = (p: string) => {
  if (!/^[a-z0-9][a-z0-9/._-]*$/i.test(p) || p.includes("..")) throw new Error("Invalid storage path.");
  return p;
};

export async function putJson(pathname: string, data: unknown, opts: { overwrite?: boolean; ttlDays?: number } = {}) {
  safe(pathname);
  const b = backend();
  if (b === "none") throw new StorageUnavailableError();
  const body = JSON.stringify(data);
  if (b === "blob") {
    try {
      await put(pathname, body, {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: opts.overwrite ?? true,
        ...(opts.ttlDays ? { ttlDays: opts.ttlDays } : {}),
      });
    } catch (err) {
      if (err instanceof Error && /already exists/i.test(err.message)) throw new AlreadyExistsError();
      throw err;
    }
    return;
  }
  const file = path.join(root(), pathname);
  await fs.mkdir(path.dirname(file), { recursive: true });
  try {
    await fs.writeFile(file, body, { encoding: "utf8", flag: opts.overwrite === false ? "wx" : "w" });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "EEXIST") throw new AlreadyExistsError();
    throw err;
  }
}

export async function getJson<T>(pathname: string): Promise<T | null> {
  safe(pathname);
  const b = backend();
  if (b === "none") return null;
  if (b === "blob") {
    // An unreachable or suspended store reads as empty, so pages and builds fall back to defaults; writes still fail loudly.
    const res = await get(pathname, { access: "private", useCache: false }).catch((err) => (console.error("Blob read failed:", err?.message), null));
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return JSON.parse(await new Response(res.stream).text()) as T;
  }
  try {
    return JSON.parse(await fs.readFile(path.join(root(), pathname), "utf8")) as T;
  } catch {
    return null;
  }
}

/** Pathnames under a prefix, in lexicographic order. */
export async function listPaths(prefix: string, max = 1000): Promise<string[]> {
  safe(prefix);
  const b = backend();
  if (b === "none") return [];
  if (b === "blob") {
    const out: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, limit: Math.min(1000, max - out.length), cursor }).catch((err) => (console.error("Blob list failed:", err?.message), null));
      if (!page) break;
      out.push(...page.blobs.map((x) => x.pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor && out.length < max);
    return out;
  }
  const out: string[] = [];
  const walk = async (dir: string) => {
    for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else out.push(path.relative(root(), full).split(path.sep).join("/"));
    }
  };
  await walk(root());
  return out.filter((p) => p.startsWith(prefix)).sort().slice(0, max);
}

/** Reads every JSON document under a prefix (a few at a time). */
export async function readAllJson<T>(prefix: string, max = 1000): Promise<T[]> {
  const paths = (await listPaths(prefix, max)).filter((p) => p.endsWith(".json"));
  const out: T[] = [];
  for (let i = 0; i < paths.length; i += 12) {
    const batch = await Promise.all(paths.slice(i, i + 12).map((p) => getJson<T>(p).catch(() => null)));
    for (const x of batch) if (x) out.push(x);
  }
  return out;
}

export async function remove(pathname: string) {
  safe(pathname);
  const b = backend();
  if (b === "none") throw new StorageUnavailableError();
  if (b === "blob") await del(pathname);
  else await fs.rm(path.join(root(), pathname), { force: true });
}

export async function putBytes(pathname: string, bytes: Uint8Array, contentType: string, ttlDays?: number) {
  safe(pathname);
  const b = backend();
  if (b === "none") throw new StorageUnavailableError();
  if (b === "blob") {
    await put(pathname, Buffer.from(bytes), { access: "private", contentType, addRandomSuffix: false, allowOverwrite: false, ...(ttlDays ? { ttlDays } : {}) });
    return;
  }
  const file = path.join(root(), pathname);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, bytes);
}

const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

export async function getBytes(pathname: string): Promise<{ body: BodyInit; contentType: string } | null> {
  safe(pathname);
  const b = backend();
  if (b === "none") return null;
  if (b === "blob") {
    const res = await get(pathname, { access: "private" });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return { body: res.stream as unknown as BodyInit, contentType: res.blob.contentType ?? "application/octet-stream" };
  }
  try {
    const buf = await fs.readFile(path.join(root(), pathname));
    return { body: new Uint8Array(buf), contentType: types[pathname.split(".").pop() ?? ""] ?? "application/octet-stream" };
  } catch {
    return null;
  }
}
