import "server-only";
import { backend, getJson, putJson, readAllJson, remove } from "@/lib/storage";
import { demoVehicles, seedVehicles } from "./seed";
import type { Vehicle } from "./types";

const PREFIX = "stock/";

/** Snapshot listings imported before locations were recorded take the original site's location. */
const snapshotLocation = new Map(seedVehicles.map((v) => [v.slug, v.location]));
const withLocation = (v: Vehicle): Vehicle => (v.location || !snapshotLocation.get(v.slug) ? v : { ...v, location: snapshotLocation.get(v.slug) });
const builtIn = new Map([...seedVehicles, ...demoVehicles].map((v) => [v.slug, v]));
/** Stored copies keep the photos they were imported with; while those are unchanged, show the built-in set, which may have grown since. */
const withPhotos = (v: Vehicle): Vehicle => {
  const b = builtIn.get(v.slug);
  return b && b.images.length > v.images.length && v.images.every((src, i) => src === b.images[i])
    ? { ...v, images: b.images, photoCredit: b.photoCredit, photoCredits: b.photoCredits }
    : v;
};
const fresh = (v: Vehicle) => withLocation(withPhotos(v));
const MARKER = "meta/stock-initialised.json";
/** Written by Admin → Demo content → Remove; a later snapshot import then leaves the demo cars out. */
export const DEMO_REMOVED = "meta/demo-removed.json";

export const slugPattern = /^[a-z0-9][a-z0-9-]{2,100}$/;

/** True when listings can be created and edited (a storage backend exists). */
export const stockEditable = () => backend() !== "none";

let initialised = false; // once imported, the snapshot stays imported: skip the storage read from then on

export async function isInitialised() {
  if (!initialised) initialised = backend() !== "none" && Boolean(await getJson(MARKER));
  return initialised;
}

/**
 * All listings, any status. Until the original snapshot has been imported from the admin, the built-in
 * snapshot is served read-only so the site is never empty.
 */
export async function readAllStock(opts?: { withDemo?: boolean }): Promise<Vehicle[]> {
  if (!(await isInitialised())) return seedVehicles;
  const all = (await readAllJson<Vehicle>(PREFIX, 2000)).map(fresh);
  return opts?.withDemo || !demoHidden() ? all : all.filter((v) => !v.demo);
}

export async function readStock(slug: string): Promise<Vehicle | null> {
  if (!slugPattern.test(slug)) return null;
  if (!(await isInitialised())) return seedVehicles.find((v) => v.slug === slug) ?? null;
  const v = await getJson<Vehicle>(`${PREFIX}${slug}.json`);
  return v && !(v.demo && demoHidden()) ? fresh(v) : null;
}

/** DEMO_INVENTORY=off hides demo cars everywhere, including ones already copied into storage. */
const demoHidden = () => process.env.DEMO_INVENTORY === "off";

/** Whether the demo dealers and their cars are part of the site (not switched off, not removed in Admin → Demo content). */
export async function demoActive() {
  return !demoHidden() && !(await getJson(DEMO_REMOVED).catch(() => null));
}

export async function writeStock(v: Vehicle) {
  if (!slugPattern.test(v.slug)) throw new Error("Invalid listing id.");
  await putJson(`${PREFIX}${v.slug}.json`, v, { overwrite: true });
}

export async function deleteStock(slug: string) {
  if (!slugPattern.test(slug)) throw new Error("Invalid listing id.");
  await remove(`${PREFIX}${slug}.json`);
}

/** Copies the built-in snapshot into live storage once. Never overwrites an existing listing. */
export async function importSnapshot() {
  let added = 0;
  const demoRemoved = Boolean(await getJson(DEMO_REMOVED));
  for (const v of seedVehicles.filter((x) => !(demoRemoved && x.demo))) {
    try {
      await putJson(`${PREFIX}${v.slug}.json`, v, { overwrite: false });
      added++;
    } catch (err) {
      if (!(err instanceof Error && err.name === "AlreadyExistsError")) throw err;
    }
  }
  await putJson(MARKER, { at: new Date().toISOString(), count: seedVehicles.length }, { overwrite: true });
  return { added, skipped: seedVehicles.length - added };
}
