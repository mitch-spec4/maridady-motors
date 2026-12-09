import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getJson, putJson, readAllJson, remove } from "@/lib/storage";
import { sendEmail } from "@/lib/email";
import { getRetentionDays } from "@/lib/forms/config";
import { formatKES } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import { vehicleTitle, type Vehicle } from "@/lib/stock/types";
import { getContact } from "@/lib/content";
import { sendSms } from "@/lib/sms";

/**
 * Car alerts (the old site's "Email and SMS Alerts"): a visitor describes the car they want and is emailed when a
 * matching car is published. Alerts expire with the forms retention period and every email has a one-click stop link.
 */
export type CarAlert = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  make?: string;
  model?: string;
  body?: string;
  fuel?: string;
  maxPrice?: number;
  minPrice?: number;
  minYear?: number;
  /** One of the stock locations (Nairobi, On Ship, …). */
  location?: string;
  /** Also text the phone number (needs the SMS provider; see lib/sms.ts). */
  sms?: boolean;
  createdAt: string;
  /** Listings already emailed, so nobody gets the same car twice. */
  sent: string[];
};

const ID = /^[a-f0-9]{16}$/;
const path = (id: string) => `alerts/${id}.json`;
const secret = () => process.env.SESSION_SECRET ?? "";
const sign = (id: string) => createHmac("sha256", secret()).update(`alert:stop:${id}`).digest("hex");

export const stopLink = (id: string) => `${siteUrl}/alerts/stop?id=${id}&t=${sign(id)}`;

export function verifyStop(id: string, token: string) {
  if (!secret() || !ID.test(id)) return false;
  const a = Buffer.from(sign(id));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

const any = (v: string | undefined) => !v || /^any /i.test(v);
const num = (v: string | undefined) => (v && Number.isFinite(Number(v)) ? Number(v) : undefined);

/** Builds an alert from the validated form fields. */
export function alertFromFields(f: Record<string, string>): CarAlert {
  return {
    id: randomBytes(8).toString("hex"),
    name: f.name,
    email: f.email.trim().toLowerCase(),
    phone: f.phone || undefined,
    make: any(f.make) ? undefined : f.make,
    model: f.model?.trim() || undefined,
    body: any(f.body) ? undefined : f.body,
    fuel: any(f.fuel) ? undefined : f.fuel,
    maxPrice: num(f.maxPrice),
    minPrice: num(f.minPrice),
    location: any(f.location) ? undefined : f.location,
    sms: Boolean(f.phone) && /sms/i.test(f.channel ?? ""),
    minYear: num(f.minYear),
    createdAt: new Date().toISOString(),
    sent: [],
  };
}

export function matches(a: CarAlert, v: Pick<Vehicle, "make" | "model" | "body" | "fuel" | "price" | "year" | "location">) {
  if (a.make && a.make.toLowerCase() !== v.make.toLowerCase()) return false;
  if (a.model && !v.model.toLowerCase().includes(a.model.toLowerCase())) return false;
  if (a.body && a.body !== v.body) return false;
  if (a.fuel && a.fuel !== v.fuel) return false;
  if (a.maxPrice && (v.price === null || v.price > a.maxPrice)) return false;
  if (a.minPrice && (v.price === null || v.price < a.minPrice)) return false;
  // Same rule as the catalogue's location filter: "Westlands, Nairobi" is in Nairobi.
  if (a.location && !v.location?.toLowerCase().includes(a.location.toLowerCase())) return false;
  if (a.minYear && v.year < a.minYear) return false;
  return true;
}

export const describe = (a: CarAlert) =>
  [
    a.make ?? "Any make",
    a.model,
    a.body,
    a.fuel,
    a.location,
    a.minYear ? `${a.minYear} or newer` : undefined,
    a.minPrice ? `from ${formatKES(a.minPrice)}` : undefined,
    a.maxPrice ? `up to ${formatKES(a.maxPrice)}` : undefined,
  ]
    .filter(Boolean)
    .join(", ");

const line = (v: Vehicle) => `• ${vehicleTitle(v)}${v.price ? `, ${formatKES(v.price)}` : ""}\n  ${siteUrl}/vehicles/${v.slug}`;

const footer = async (a: CarAlert) => {
  const c = await getContact();
  return `\n\nMaridady Motors, ${c.addressShort} · ${c.phone}\nStop this alert: ${stopLink(a.id)}`;
};

/** Saves a new alert and emails the cars that already match. */
export async function createAlert(a: CarAlert, current: Vehicle[]) {
  const now = current.filter((v) => matches(a, v)).slice(0, 10);
  a.sent = now.map((v) => v.slug);
  await putJson(path(a.id), a, { overwrite: false, ttlDays: getRetentionDays() });
  await sendEmail({
    to: a.email,
    subject: "Your Maridady Motors car alert is set",
    text:
      `Hello ${a.name.split(/\s+/)[0]},\n\nWe will email you when a car matching "${describe(a)}" is listed.` +
      (now.length ? `\n\nThese match already:\n\n${now.map(line).join("\n")}` : "\n\nNothing matches right now; we'll let you know as soon as something does.") +
      await footer(a),
  });
  return now.length;
}

export async function stopAlert(id: string) {
  if (!ID.test(id)) return false;
  if (!(await getJson<CarAlert>(path(id)))) return false;
  await remove(path(id));
  return true;
}

/** Emails everyone whose alert matches a newly published car. Never throws. */
export async function notifyAlerts(v: Vehicle) {
  if (v.status !== "published") return 0;
  try {
    const alerts = await readAllJson<CarAlert>("alerts/", 5000);
    let n = 0;
    for (const a of alerts) {
      if (a.sent.includes(v.slug) || !matches(a, v)) continue;
      a.sent = [...a.sent, v.slug].slice(-200);
      await putJson(path(a.id), a, { overwrite: true, ttlDays: getRetentionDays() });
      await sendEmail({
        to: a.email,
        subject: `New at Maridady Motors: ${vehicleTitle(v)}`,
        text: `Hello ${a.name.split(/\s+/)[0]},\n\nA car matching your alert (${describe(a)}) has just been listed:\n\n${line(v)}` + (await footer(a)),
      });
      if (a.sms && a.phone) await sendSms(a.phone, `Maridady Motors: ${vehicleTitle(v)}${v.price ? `, ${formatKES(v.price)}` : ""} matches your alert. ${siteUrl}/vehicles/${v.slug}`);
      n++;
    }
    return n;
  } catch (err) {
    console.error("Car alerts failed", err instanceof Error ? err.message : "unknown");
    return 0;
  }
}
