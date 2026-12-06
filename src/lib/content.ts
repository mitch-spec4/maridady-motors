import { cacheLife, cacheTag } from "next/cache";
import { deliveries as defaultDeliveries } from "@/data/deliveries";
import { team as defaultTeam } from "@/data/team";
import { testimonials as defaultTestimonials } from "@/data/testimonials";
import { withDefaults, type SiteSettings } from "@/lib/contact";
import { getJson, putJson } from "@/lib/storage";

/**
 * Website content that staff edit in Admin → Site content. Each part is one stored document; until it is first saved,
 * the site shows the content captured from maridadymotors.com (src/data). Saving calls updateTag("content").
 */

export type TeamMember = { id: string; name: string; role: string; bio: string; photo?: string };
export type Delivery = { id: string; title: string; date: string; text: string; image: string };
export type Testimonial = { id: string; name: string; date: string; text: string; client: boolean };

const PATHS = { settings: "content/settings.json", team: "content/team.json", deliveries: "content/deliveries.json", testimonials: "content/testimonials.json" } as const;

const read = async <T,>(path: string): Promise<T | null> => getJson<T>(path).catch(() => null);

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("content");
  cacheLife("days");
  return withDefaults(await read<Partial<SiteSettings>>(PATHS.settings));
}

export const getContact = async () => (await getSettings()).contact;

export async function getTeam(): Promise<TeamMember[]> {
  "use cache";
  cacheTag("content");
  cacheLife("days");
  return (await read<{ items: TeamMember[] }>(PATHS.team))?.items ?? defaultTeam.map((m, i) => ({ id: `t${i + 1}`, ...m }));
}

export async function getDeliveries(): Promise<Delivery[]> {
  "use cache";
  cacheTag("content");
  cacheLife("days");
  return (await read<{ items: Delivery[] }>(PATHS.deliveries))?.items ?? defaultDeliveries.map((d, i) => ({ id: `d${i + 1}`, ...d }));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheTag("content");
  cacheLife("days");
  return (await read<{ items: Testimonial[] }>(PATHS.testimonials))?.items ?? defaultTestimonials.map((t, i) => ({ id: `q${i + 1}`, ...t }));
}

export const saveSettings = (s: SiteSettings) => putJson(PATHS.settings, s, { overwrite: true });
export const saveTeam = (items: TeamMember[]) => putJson(PATHS.team, { items }, { overwrite: true });
export const saveDeliveries = (items: Delivery[]) => putJson(PATHS.deliveries, { items }, { overwrite: true });
export const saveTestimonials = (items: Testimonial[]) => putJson(PATHS.testimonials, { items }, { overwrite: true });
