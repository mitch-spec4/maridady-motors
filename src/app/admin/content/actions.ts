"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { isPhone, type Contact, type SiteSettings } from "@/lib/contact";
import {
  getDeliveries,
  getShopProducts,
  getTeam,
  getTestimonials,
  saveDeliveries,
  saveSettings,
  saveShopProducts,
  saveTeam,
  saveTestimonials,
  shopCategories,
  type Delivery,
  type ShopProduct,
  type TeamMember,
  type Testimonial,
} from "@/lib/content";
import { sanitize } from "@/lib/forms/validate";
import { remove } from "@/lib/storage";

const UPLOADED = /^\/media\/uploads\/maridady\/[a-f0-9]{32}\.(?:jpg|png|webp)$/;
const BUILT_IN = /^\/images\/site\/[a-z0-9-]+\.jpg$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const text = (fd: FormData, k: string, max: number, multiline = false) => sanitize(typeof fd.get(k) === "string" ? (fd.get(k) as string) : "", multiline).slice(0, max);
const all = (fd: FormData, k: string, max: number) => fd.getAll(k).map((v) => sanitize(typeof v === "string" ? v : "", false).slice(0, max));
const isUrl = (v: string) => {
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
};
const dropUpload = async (src: string | undefined) => {
  if (src && UPLOADED.test(src)) await remove(src.replace(/^\/media\//, "")).catch(() => undefined);
};
const done = (path: string, message: string): never => {
  updateTag("content");
  redirect(`${path}?saved=${encodeURIComponent(message)}`);
};
const fail = (path: string, message: string, open?: string): never =>
  redirect(`${path}?error=${encodeURIComponent(message)}${open ? `&open=${encodeURIComponent(open)}` : ""}`);

// ---------------------------------------------------------------- contact details, figures, finance estimate

export type SettingsState = { errors?: Record<string, string>; values?: SiteSettings; nonce?: number };

export async function saveSettingsAction(_prev: SettingsState, fd: FormData): Promise<SettingsState> {
  const admin = await requirePerm("content");
  const errors: Record<string, string> = {};

  const contact: Contact = {
    phone: text(fd, "phone", 30),
    whatsapp: text(fd, "whatsapp", 30),
    email: text(fd, "email", 120),
    dealersPhone: text(fd, "dealersPhone", 30),
    dealersEmail: text(fd, "dealersEmail", 120),
    addressLines: all(fd, "address", 120).filter(Boolean).slice(0, 4),
    addressShort: text(fd, "addressShort", 120),
    mapsUrl: text(fd, "mapsUrl", 500),
    postalAddress: text(fd, "postalAddress", 160),
    social: [],
    departments: [],
  };
  if (!isPhone(contact.phone)) errors.phone = "Enter a phone number, e.g. 0709 888 777.";
  if (!isPhone(contact.whatsapp)) errors.whatsapp = "Enter the WhatsApp number, e.g. 0709 888 777.";
  if (!EMAIL.test(contact.email)) errors.email = "Enter an email address.";
  if (contact.dealersPhone && !isPhone(contact.dealersPhone)) errors.dealersPhone = "Enter a phone number or leave it empty.";
  if (contact.dealersEmail && !EMAIL.test(contact.dealersEmail)) errors.dealersEmail = "Enter an email address or leave it empty.";
  if (contact.addressLines.length === 0) errors.address = "Enter the address.";
  if (!contact.addressShort) errors.addressShort = "Enter a short address.";
  if (contact.mapsUrl && !isUrl(contact.mapsUrl)) errors.mapsUrl = "Paste a link that starts with https://";

  const sLabels = all(fd, "socialLabel", 40);
  const sHrefs = all(fd, "socialHref", 300);
  sLabels.forEach((label, i) => {
    const href = sHrefs[i] ?? "";
    if (!label && !href) return;
    if (!label || !isUrl(href)) errors.social = "Each social link needs a name and a link that starts with https://";
    else contact.social.push({ label, href });
  });

  const dLabels = all(fd, "deptLabel", 60);
  const dPhones = all(fd, "deptPhone", 30);
  const dEmails = all(fd, "deptEmail", 120);
  dLabels.forEach((label, i) => {
    const phone = dPhones[i] ?? "";
    const email = dEmails[i] ?? "";
    if (!label && !phone && !email) return;
    if (!label || (!phone && !email) || (phone && !isPhone(phone)) || (email && !EMAIL.test(email)))
      errors.departments = "Each department needs a name and a valid phone number or email.";
    else contact.departments.push({ label, phone, email });
  });

  const fValues = all(fd, "figValue", 20);
  const fLabels = all(fd, "figLabel", 60);
  const figures = fValues.map((value, i) => ({ value, label: fLabels[i] ?? "" })).filter((f) => f.value || f.label);
  if (figures.some((f) => !f.value || !f.label)) errors.figures = "Each figure needs a number and a description.";

  const num = (k: string) => Number(text(fd, k, 10).replace(",", "."));
  const estimate = { depositPercent: num("depositPercent"), rate: num("rate"), months: num("months") };
  if (!(estimate.depositPercent >= 0 && estimate.depositPercent <= 90)) errors.depositPercent = "Use 0 to 90.";
  if (!(estimate.rate >= 1 && estimate.rate <= 30)) errors.rate = "Use 1 to 30.";
  if (!(Number.isInteger(estimate.months) && estimate.months >= 6 && estimate.months <= 84)) errors.months = "Use 6 to 84 months.";

  const values: SiteSettings = { contact, figures, estimate };
  if (Object.keys(errors).length) return { errors, values, nonce: Date.now() };

  await saveSettings(values);
  await audit(admin, "Edited contact details and figures");
  return done("/admin/content", "Saved. The website now shows these details.");
}

// ---------------------------------------------------------------- lists: team, new owners, testimonials

type ListKind = "team" | "owners" | "testimonials" | "shop";
type Item = { id: string };
const lists = {
  team: { path: "/admin/content/team", get: getTeam, save: saveTeam, photo: (i: TeamMember) => i.photo },
  owners: { path: "/admin/content/owners", get: getDeliveries, save: saveDeliveries, photo: (i: Delivery) => i.image },
  testimonials: { path: "/admin/content/testimonials", get: getTestimonials, save: saveTestimonials, photo: () => undefined },
  shop: { path: "/admin/content/shop", get: getShopProducts, save: saveShopProducts, photo: (i: ShopProduct) => i.photo },
} as const;
const noun: Record<ListKind, string> = { team: "team member", owners: "new owner photo", testimonials: "testimonial", shop: "shop product" };

const kindOf = (fd: FormData): ListKind => {
  const k = text(fd, "kind", 20);
  if (k === "team" || k === "owners" || k === "testimonials" || k === "shop") return k;
  throw new Error("Unknown list.");
};
const newId = () => randomBytes(5).toString("hex");

/** Adds the item when its id is new, otherwise replaces it in place. */
async function upsert<T extends Item>(kind: ListKind, item: T, label: string) {
  const admin = await requirePerm("content");
  const l = lists[kind];
  const items = (await l.get()) as unknown as T[];
  const at = items.findIndex((i) => i.id === item.id);
  const before = at >= 0 ? items[at] : undefined;
  // New team members join the end (the first person is featured); new photos and testimonials go first.
  const next = at >= 0 ? items.map((i, j) => (j === at ? item : i)) : kind === "team" ? [...items, item] : [item, ...items];
  await (l.save as unknown as (x: T[]) => Promise<unknown>)(next);
  const photoOf = l.photo as unknown as (x: T) => string | undefined;
  const oldPhoto = before ? photoOf(before) : undefined;
  if (oldPhoto && oldPhoto !== photoOf(item)) await dropUpload(oldPhoto);
  await audit(admin, `${at >= 0 ? "Edited" : "Added"} ${noun[kind]}`, label);
  done(l.path, at >= 0 ? `Saved ${label}.` : `Added ${label}.`);
}

const photoOk = (src: string) => UPLOADED.test(src) || BUILT_IN.test(src);

export async function saveTeamMemberAction(fd: FormData) {
  const id = text(fd, "id", 20) || newId();
  const name = text(fd, "name", 80);
  const role = text(fd, "role", 120);
  const bio = text(fd, "bio", 800, true);
  const photo = text(fd, "photo", 200);
  const path = lists.team.path;
  if (!name || !role) fail(path, "Enter the name and the role.", id);
  if (photo && !photoOk(photo)) fail(path, "That photo could not be used. Please upload it again.", id);
  await upsert<TeamMember>("team", { id, name, role, bio, ...(photo ? { photo } : {}) }, name);
}

export async function saveDeliveryAction(fd: FormData) {
  const id = text(fd, "id", 20) || newId();
  const title = text(fd, "title", 100);
  const date = text(fd, "date", 10);
  const body = text(fd, "text", 600, true);
  const image = text(fd, "image", 200);
  const path = lists.owners.path;
  if (!title) fail(path, "Enter a title, e.g. “Honda Vezel release”.", id);
  if (!DATE.test(date) || Number.isNaN(Date.parse(date))) fail(path, "Choose the date.", id);
  if (!photoOk(image)) fail(path, "Upload the handover photo.", id);
  await upsert<Delivery>("owners", { id, title, date, text: body, image }, title);
}

export async function saveTestimonialAction(fd: FormData) {
  const id = text(fd, "id", 20) || newId();
  const name = text(fd, "name", 100);
  const date = text(fd, "date", 10);
  const body = text(fd, "text", 1200, true);
  const path = lists.testimonials.path;
  if (!name || body.length < 10) fail(path, "Enter a name and the testimonial.", id);
  if (!DATE.test(date) || Number.isNaN(Date.parse(date))) fail(path, "Choose the date.", id);
  await upsert<Testimonial>("testimonials", { id, name, date, text: body, client: fd.get("client") === "on" }, name);
}

export async function saveShopProductAction(fd: FormData) {
  const id = text(fd, "id", 20) || newId();
  const name = text(fd, "name", 100);
  const category = text(fd, "category", 40) as ShopProduct["category"];
  const rawPrice = text(fd, "price", 12).replace(/[,\s]/g, "");
  const price = rawPrice ? Number(rawPrice) : undefined;
  const body = text(fd, "text", 600, true);
  const photo = text(fd, "photo", 200);
  const path = lists.shop.path;
  if (!name) fail(path, "Enter the product name.", id);
  if (!shopCategories.includes(category)) fail(path, "Choose a category.", id);
  if (price !== undefined && !(Number.isInteger(price) && price >= 50 && price <= 5_000_000)) fail(path, "Enter the price in whole shillings (50 to 5,000,000), or leave it empty for “price on request”.", id);
  if (photo && !photoOk(photo)) fail(path, "That photo could not be used. Please upload it again.", id);
  await upsert<ShopProduct>("shop", { id, name, category, ...(price !== undefined ? { price } : {}), text: body, ...(photo ? { photo } : {}), available: fd.get("available") === "on" }, name);
}

export async function moveItemAction(fd: FormData) {
  const admin = await requirePerm("content");
  const kind = kindOf(fd);
  const l = lists[kind];
  const items: Item[] = await l.get();
  const id = text(fd, "id", 20);
  const at = items.findIndex((i) => i.id === id);
  const to = at + (text(fd, "dir", 4) === "up" ? -1 : 1);
  if (at < 0 || to < 0 || to >= items.length) redirect(l.path);
  const next = [...items];
  [next[at], next[to]] = [next[to], next[at]];
  await (l.save as (x: Item[]) => Promise<unknown>)(next);
  await audit(admin, "Reordered site content", kind);
  done(l.path, "Order saved.");
}

export async function deleteItemAction(fd: FormData) {
  const admin = await requirePerm("content");
  const kind = kindOf(fd);
  const l = lists[kind];
  const items: Item[] = await l.get();
  const id = text(fd, "id", 20);
  const item = items.find((i) => i.id === id);
  if (!item) redirect(l.path);
  await (l.save as (x: Item[]) => Promise<unknown>)(items.filter((i) => i.id !== id));
  await dropUpload((l.photo as (x: Item) => string | undefined)(item!));
  await audit(admin, "Deleted site content", kind, (item as { name?: string; title?: string }).name ?? (item as { title?: string }).title ?? "");
  done(l.path, "Deleted.");
}
