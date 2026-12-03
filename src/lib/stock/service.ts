import "server-only";
import { randomBytes } from "node:crypto";
import { listPaths, remove } from "@/lib/storage";
import { deleteStock, readStock, writeStock } from "./store";
import type { ListingSource, ListingStatus, Vehicle } from "./types";
import type { ListingFields } from "./validate";
import { notifyAlerts } from "@/lib/alerts";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);

export function newSlug(f: Pick<ListingFields, "year" | "make" | "model">) {
  return `${slugify(`${f.year} ${f.make} ${f.model}`)}-${randomBytes(3).toString("hex")}`;
}

export async function createListing(
  fields: ListingFields,
  meta: { source: ListingSource; ownerId?: string; status: ListingStatus; featured?: boolean; importOffer?: boolean; listingFee?: Vehicle["listingFee"] },
) {
  const now = new Date().toISOString();
  const v: Vehicle = {
    ...fields,
    slug: newSlug(fields),
    previousPrice: null,
    notes: [],
    importOffer: meta.importOffer ?? false,
    status: meta.status,
    source: meta.source,
    ownerId: meta.ownerId,
    featured: meta.featured ?? false,
    ...(meta.listingFee ? { listingFee: meta.listingFee } : {}),
    listedAt: now,
    updatedAt: now,
  };
  await writeStock(v);
  if (v.status === "published") await notifyAlerts(v);
  return v;
}

/** Applies edited fields; the caller decides the resulting status. */
export async function updateListing(existing: Vehicle, fields: ListingFields, patch: Partial<Vehicle> = {}) {
  const priceChanged = existing.price !== null && fields.price !== null && fields.price < existing.price;
  const v: Vehicle = {
    ...existing,
    ...fields,
    previousPrice: priceChanged ? existing.price : existing.previousPrice,
    ...patch,
    slug: existing.slug,
    updatedAt: new Date().toISOString(),
  };
  await writeStock(v);
  // Photos that were removed from the listing no longer need storing.
  const dropped = existing.images.filter((i) => i.startsWith("/media/uploads/") && !v.images.includes(i));
  await Promise.all(dropped.map((i) => remove(i.replace(/^\/media\//, "")).catch(() => undefined)));
  return v;
}

export async function setStatus(slug: string, status: ListingStatus, extra: Partial<Vehicle> = {}) {
  const v = await readStock(slug);
  if (!v) return null;
  const next: Vehicle = { ...v, status, ...extra, updatedAt: new Date().toISOString() };
  if (status !== "rejected") delete next.rejectionReason;
  await writeStock(next);
  if (status === "published") await notifyAlerts(next);
  return next;
}

/** Deletes a listing and the photographs uploaded for it. */
export async function eraseListing(slug: string) {
  const v = await readStock(slug);
  if (!v) return false;
  await deleteStock(slug);
  await Promise.all(v.images.filter((i) => i.startsWith("/media/uploads/")).map((i) => remove(i.replace(/^\/media\//, "")).catch(() => undefined)));
  return true;
}

export async function countUploads(ownerKey: string) {
  return (await listPaths(`uploads/${ownerKey}/`)).length;
}
