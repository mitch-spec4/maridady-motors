import "server-only";
import { getJson, listPaths, putJson, readAllJson, remove } from "@/lib/storage";
import { getRetentionDays } from "@/lib/forms/config";
import type { StoredEnquiry } from "@/lib/forms/store";
import type { FormKind } from "@/lib/forms/types";
import type { LeadStatus } from "./leadStatus";

/**
 * The CRM record kept for every enquiry: pipeline status, owner, follow-up date, quote and a timeline.
 * It shares the enquiry's reference and is deleted when the retention period after its last update has passed.
 */
export { leadStatuses, statusLabel, type LeadStatus } from "./leadStatus";

export type TimelineEvent = {
  at: string;
  by: string;
  kind: "status" | "note" | "message" | "quote" | "assign" | "customer";
  text: string;
  /** Shown to the customer on the tracking page. Internal notes are never visible. */
  visible: boolean;
};

export type Quote = { amount: number; terms: string; at: string; response?: "accepted" | "declined"; respondedAt?: string };

export type Lead = {
  id: string;
  kind: FormKind;
  label: string;
  name: string;
  email: string;
  phone: string;
  summary: string;
  receivedAt: string;
  status: LeadStatus;
  assignee?: string;
  assigneeName?: string;
  followUp?: string;
  /** The member account that made the request while signed in, or proved it by tracking it with its reference and email. */
  ownerId?: string;
  /** The dealer or seller whose vehicle the enquiry is about: they see it on their dashboard. */
  dealerId?: string;
  demo?: boolean;
  quote?: Quote;
  photos?: string[];
  documents?: StoredEnquiry["documents"];
  timeline: TimelineEvent[];
  updatedAt: string;
};

/** What the customer may see on the tracking page. */
export type PublicLead = Pick<Lead, "id" | "label" | "summary" | "status" | "receivedAt" | "quote"> & { updates: TimelineEvent[] };

export const toPublic = (l: Lead): PublicLead => ({
  id: l.id,
  label: l.label,
  summary: l.summary,
  status: l.status,
  receivedAt: l.receivedAt,
  quote: l.quote,
  updates: l.timeline.filter((e) => e.visible).reverse(),
});

const ID = /^[0-9A-F]{10}$/;
const path = (id: string) => `leads/${id}.json`;
const valueOf = (e: StoredEnquiry, name: string) => e.fields.find((f) => f.name === name)?.value ?? "";

/** A short line for lists: the vehicle, or what the customer asked for. */
function summaryOf(e: StoredEnquiry) {
  if (e.vehicle) return e.vehicle.title;
  const car = [valueOf(e, "year") || valueOf(e, "yearFrom"), valueOf(e, "make"), valueOf(e, "model")].filter(Boolean).join(" ");
  return car || valueOf(e, "subject") || valueOf(e, "topic") || valueOf(e, "role") || e.label;
}

export const leadFromEnquiry = (e: StoredEnquiry, photos?: string[]): Lead => ({
  id: e.id,
  kind: e.kind,
  label: e.label,
  name: valueOf(e, "name"),
  email: valueOf(e, "email").toLowerCase(),
  phone: valueOf(e, "phone"),
  summary: summaryOf(e),
  receivedAt: e.receivedAt,
  status: "new",
  ...(photos?.length ? { photos } : {}),
  ...(e.documents?.length ? { documents: e.documents } : {}),
  timeline: [],
  updatedAt: e.receivedAt,
});

export const getLead = async (id: string) => (ID.test(id) ? getJson<Lead>(path(id)) : null);
export const listLeads = () => readAllJson<Lead>("leads/", 2000);

/** A small pointer per lead under its owner, so a member's requests are found without reading every lead. */
const ownerDir = (ownerId: string) => `lead-owner/${ownerId}/`;

/** Pointers from a dealer to the enquiries about their vehicles. */
const dealerDir = (dealerId: string) => `lead-dealer/${dealerId}/`;

export async function saveLead(lead: Lead) {
  const keep = { overwrite: true, ttlDays: getRetentionDays() };
  await putJson(path(lead.id), { ...lead, updatedAt: new Date().toISOString() }, keep);
  if (lead.ownerId) await putJson(`${ownerDir(lead.ownerId)}${lead.id}.json`, { id: lead.id }, keep);
  if (lead.dealerId) await putJson(`${dealerDir(lead.dealerId)}${lead.id}.json`, { id: lead.id }, keep);
}

/** Enquiries about one dealer's vehicles. Only leads whose dealerId matches are returned, whatever the pointers say. */
export async function listLeadsForDealer(dealerId: string) {
  const ids = (await listPaths(dealerDir(dealerId), 500)).map((p) => p.slice(-15, -5));
  return (await Promise.all(ids.map(getLead))).filter((l): l is Lead => l !== null && l.dealerId === dealerId);
}

export async function listLeadsFor(ownerId: string) {
  const ids = (await listPaths(ownerDir(ownerId), 200)).map((p) => p.slice(-15, -5));
  return (await Promise.all(ids.map(getLead))).filter((l): l is Lead => l !== null);
}

export async function deleteLead(id: string) {
  if (!ID.test(id)) return;
  const lead = await getLead(id);
  await remove(path(id));
  if (lead?.ownerId) await remove(`${ownerDir(lead.ownerId)}${id}.json`).catch(() => undefined);
  if (lead?.dealerId) await remove(`${dealerDir(lead.dealerId)}${id}.json`).catch(() => undefined);
}

export const event = (by: string, kind: TimelineEvent["kind"], text: string, visible = false): TimelineEvent => ({
  at: new Date().toISOString(),
  by,
  kind,
  text: text.slice(0, 2000),
  visible,
});
