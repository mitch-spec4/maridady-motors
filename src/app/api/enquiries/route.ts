import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { formDefinitions } from "@/lib/forms/definitions";
import { validateFields } from "@/lib/forms/validate";
import { getDeliveryMode, getEmailConfig, getRetentionDays } from "@/lib/forms/config";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { saveEnquiry, type StoredEnquiry } from "@/lib/forms/store";
import { leadFromEnquiry, saveLead } from "@/lib/leads";
import { putReview } from "@/lib/reviews";
import { currentUserId } from "@/lib/accounts/session";
import { sendEnquiryEmail } from "@/lib/forms/email";
import type { EnquiryRequest, EnquiryResponse, FormKind } from "@/lib/forms/types";
import { getPublicVehicle, getPublishedVehicles } from "@/lib/stock/queries";
import { alertFromFields, createAlert } from "@/lib/alerts";
import { vehicleTitle } from "@/lib/stock/types";
import { siteUrl } from "@/lib/site";
import { sameOrigin } from "@/lib/origin";

const MAX_BODY = 32 * 1024;
const vehicleRequired = new Set<FormKind>(["offer", "reservation"]);
const vehicleOptional = new Set<FormKind>(["finance", "tradein", "appointment"]);
const photoKinds = new Set<FormKind>(["sale", "tradein"]);
const MIN_FILL_MS = 1500;
const LIMIT = { count: 5, windowMs: 10 * 60 * 1000 };

const json = (body: EnquiryResponse, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

const fail = (status: number, code: string, message: string, errors?: Record<string, string>) =>
  json({ ok: false, code, message, errors }, status);

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail(403, "forbidden", "This request was not allowed.");
  if (!req.headers.get("content-type")?.includes("application/json"))
    return fail(415, "unsupported", "Please send the form as JSON.");

  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail(413, "too_large", "That submission is too large.");

  let body: EnquiryRequest;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "bad_request", "That submission could not be read.");
  }
  if (!body || typeof body !== "object" || typeof body.fields !== "object" || body.fields === null)
    return fail(400, "bad_request", "That submission could not be read.");

  const kind = body.kind as FormKind;
  const definition = formDefinitions[kind];
  if (!definition) return fail(400, "bad_request", "Unknown form.");

  // Honeypot: pretend it worked so bots do not learn anything, but store and send nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true, id: randomBytes(5).toString("hex").toUpperCase(), mode: getDeliveryMode(), retentionDays: getRetentionDays() });
  }
  if (typeof body.startedAt === "number" && Date.now() - body.startedAt < MIN_FILL_MS && body.startedAt <= Date.now()) {
    return fail(400, "too_fast", "That was very quick. Please check your details and try again.");
  }

  const limit = rateLimit(`enq:${clientIp(req.headers)}`, LIMIT.count, LIMIT.windowMs);
  if (!limit.ok) {
    return json(
      { ok: false, code: "rate_limited", message: "Too many submissions. Please wait a few minutes and try again." },
      429,
      { "Retry-After": String(limit.retryAfter) },
    );
  }

  const { errors, clean, valid } = validateFields(definition.fields, body.fields);
  if (!valid) return fail(422, "invalid", "Please check the highlighted fields.", errors);

  // Reviews are not enquiries: they wait in the moderation queue and are only shown once the owner approves them.
  // A car review is a review of the model the customer bought.
  if (kind === "carreview") {
    clean.about = `My ${clean.make} ${clean.model} (${clean.bought.toLowerCase()})`;
  }
  if (kind === "review" || kind === "carreview") {
    const id = randomBytes(5).toString("hex").toUpperCase();
    const parts = clean.name.split(/\s+/);
    const shown = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
    try {
      await putReview({ id, name: shown, email: clean.email.toLowerCase(), rating: Number(clean.rating[0]), about: clean.about, text: clean.message, status: "pending", createdAt: new Date().toISOString() });
    } catch (err) {
      console.error("Review could not be stored", err instanceof Error ? err.message : "unknown");
      return fail(503, "storage_unavailable", "We could not save your review. Please try again later.");
    }
    return json({ ok: true, id, mode: getDeliveryMode(), retentionDays: getRetentionDays() });
  }

  let vehicle: StoredEnquiry["vehicle"];
  if (kind === "vehicle") {
    const v = typeof body.context?.vehicle === "string" ? await getPublicVehicle(body.context.vehicle) : null;
    if (!v || (v.status !== "published" && v.status !== "reserved")) return fail(422, "invalid", "That vehicle could not be found.");
    vehicle = { slug: v.slug, title: vehicleTitle(v), url: `${siteUrl}/vehicles/${v.slug}` };
  } else if (vehicleRequired.has(kind) || vehicleOptional.has(kind)) {
    // Offers and reservations are always about a listing; other requests started from a vehicle page are linked to it.
    const v = typeof body.context?.vehicle === "string" ? await getPublicVehicle(body.context.vehicle) : null;
    const onSale = v && (v.status === "published" || v.status === "reserved");
    if (onSale) vehicle = { slug: v.slug, title: vehicleTitle(v), url: `${siteUrl}/vehicles/${v.slug}` };
    else if (vehicleRequired.has(kind)) return fail(422, "invalid", "That vehicle could not be found.");
  }

  const mode = getDeliveryMode();
  if (mode === "live" && !(await getEmailConfig())) {
    // Never silently downgrade: a visitor must not be told their enquiry went to Maridady when it did not.
    console.error("FORMS_DELIVERY=live but email settings are incomplete");
    return fail(503, "not_configured", "Enquiries are temporarily unavailable. Please contact Maridady Motors directly.");
  }

  const photoPattern = /^\/media\/uploads\/requests\/[a-f0-9]{32}\.(?:jpg|png|webp)$/;
  const photos = photoKinds.has(kind) && Array.isArray(body.photos) ? [...new Set(body.photos.filter((p): p is string => typeof p === "string" && photoPattern.test(p)))].slice(0, 6) : [];

  const record: StoredEnquiry = {
    id: randomBytes(5).toString("hex").toUpperCase(),
    kind,
    label: definition.label,
    receivedAt: new Date().toISOString(),
    mode,
    email: "not-configured",
    fields: definition.fields
      .filter((f) => clean[f.name])
      .map((f) => ({ name: f.name, label: f.label, value: clean[f.name] })),
    vehicle,
    ...(photos.length ? { photos } : {}),
  };

  record.email = await sendEnquiryEmail(record);

  let saved = true;
  try {
    await saveEnquiry(record);
    // Signed-in members own the requests they make themselves; nobody gets a request by merely using the same email address.
    await saveLead({ ...leadFromEnquiry(record, photos), ownerId: (await currentUserId()) ?? undefined }).catch((err) => console.error("Lead could not be stored", err instanceof Error ? err.message : "unknown"));
  } catch (err) {
    saved = false;
    console.error("Enquiry could not be stored", err instanceof Error ? err.message : "unknown");
  }

  if (kind === "alert" && saved) {
    try {
      await createAlert(alertFromFields(clean), await getPublishedVehicles());
    } catch (err) {
      console.error("Alert could not be stored", err instanceof Error ? err.message : "unknown");
    }
  }

  const delivered = saved || record.email === "sent";
  if (!delivered) return fail(503, "storage_unavailable", "We could not save your enquiry. Please try again or contact Maridady Motors directly.");
  if (mode === "live" && record.email !== "sent") {
    return fail(502, "delivery_failed", "We could not send your enquiry to Maridady Motors. Please contact them directly on WhatsApp or by phone.");
  }

  return json({ ok: true, id: record.id, mode, retentionDays: getRetentionDays() });
}
