import { sanitize } from "@/lib/forms/validate";
import {
  bodyOptions,
  conditionOptions,
  driveOptions,
  dutyOptions,
  featureOptions,
  fuelOptions,
  interiorOptions,
  transmissionOptions,
  type BodyType,
  type FuelType,
  type Transmission,
  type Vehicle,
} from "./types";

export type ListingFields = Pick<
  Vehicle,
  | "make"
  | "model"
  | "year"
  | "price"
  | "mileage"
  | "transmission"
  | "fuel"
  | "body"
  | "colour"
  | "engineCc"
  | "seats"
  | "condition"
  | "duty"
  | "interior"
  | "drive"
  | "negotiable"
  | "features"
  | "description"
  | "location"
  | "images"
>;

export const USER_PHOTO_MIN = 3;
export const USER_PHOTO_MAX = 12;
export const ADMIN_PHOTO_MAX = 20;
export const CURRENT_MAX_YEAR = 2027;

const UPLOAD = /^\/media\/uploads\/([a-z0-9]{5,32})\/[a-f0-9]{32}\.(?:jpg|png|webp)$/;
const SEED_IMAGE = /^\/images\/stock\/[a-z0-9-]+\/\d+\.jpg$/;
/** A labelled photo of the same model (see src/data/representative-photos.json), kept until the car's own photos are added. */
const MODEL_PHOTO = /^\/images\/representative\/[a-z0-9-]+\.jpg$/;
/** Stand-in shown for bulk-imported vehicles until real photographs are added. */
export const PLACEHOLDER_IMAGE = "/images/site/photo-soon.jpg";

/**
 * Parses and validates a listing form. Members may only reference photos they uploaded themselves; the owner
 * (admin) may also keep the imported snapshot's photographs.
 */
export function parseListing(fd: FormData, opts: { admin: boolean; ownerKey: string }) {
  const errors: Record<string, string> = {};
  const get = (k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

  const text = (name: string, label: string, max: number, required = false, multiline = false) => {
    const v = sanitize(get(name), multiline);
    if (!v) {
      if (required) errors[name] = `Please enter ${label}.`;
      return "";
    }
    if (v.length > max) errors[name] = `Keep ${label} under ${max} characters.`;
    return v;
  };

  const whole = (name: string, label: string, min: number, max: number, required: boolean) => {
    const raw = sanitize(get(name), false).replace(/[,\s]/g, "");
    if (!raw) {
      if (required) errors[name] = `Please enter ${label}.`;
      return null;
    }
    const n = Number(raw);
    if (!Number.isInteger(n)) {
      errors[name] = `${label[0].toUpperCase()}${label.slice(1)} must be a whole number.`;
      return null;
    }
    if (n < min || n > max) {
      errors[name] = `${label[0].toUpperCase()}${label.slice(1)} must be between ${min.toLocaleString("en-KE")} and ${max.toLocaleString("en-KE")}.`;
      return null;
    }
    return n;
  };

  const choice = <T extends string>(name: string, label: string, options: readonly T[], required: boolean): T | null => {
    const v = sanitize(get(name), false);
    if (!v) {
      if (required) errors[name] = `Please choose ${label}.`;
      return null;
    }
    if (!options.includes(v as T)) {
      errors[name] = "Please choose one of the listed options.";
      return null;
    }
    return v as T;
  };

  const make = text("make", "the make", 60, true);
  const model = text("model", "the model", 60, true);
  const year = whole("year", "year", 1980, CURRENT_MAX_YEAR, true);
  const price = whole("price", "price", 10_000, 1_000_000_000, !opts.admin);
  const mileage = whole("mileage", "mileage", 0, 2_000_000, false);
  const transmission = choice<Transmission>("transmission", "a transmission", transmissionOptions, true);
  const fuel = choice<FuelType>("fuel", "a fuel type", fuelOptions, true);
  const body = choice<BodyType>("body", "a body style", bodyOptions, true);
  const colour = text("colour", "the colour", 40);
  const engineCc = whole("engineCc", "engine size", 50, 10_000, false);
  const seats = whole("seats", "seat count", 1, 60, false);
  const condition = choice("condition", "a condition", conditionOptions, true);
  const duty = choice("duty", "the duty status", dutyOptions, false);
  const interior = choice("interior", "an interior type", interiorOptions, false);
  const drive = choice("drive", "a drive type", driveOptions, false);
  const description = text("description", "the description", 4000, false, true);
  const location = text("location", "the location", 80);

  const features = [...new Set(fd.getAll("features").filter((x): x is string => typeof x === "string"))];
  if (features.some((f) => !(featureOptions as readonly string[]).includes(f))) errors.features = "Unknown feature selected.";

  let images: string[] = [];
  try {
    const parsed = JSON.parse(get("images") || "[]");
    images = Array.isArray(parsed) ? [...new Set(parsed.filter((x): x is string => typeof x === "string"))] : [];
  } catch {
    errors.images = "The photo list could not be read. Please re-add your photos.";
  }
  const max = opts.admin ? ADMIN_PHOTO_MAX : USER_PHOTO_MAX;
  const min = opts.admin ? 1 : USER_PHOTO_MIN;
  if (!errors.images) {
    if (images.length < min) errors.images = `Add at least ${min} photo${min === 1 ? "" : "s"}.`;
    else if (images.length > max) errors.images = `Add no more than ${max} photos.`;
    else {
      for (const img of images) {
        const m = UPLOAD.exec(img);
        const ok = m ? opts.admin || m[1] === opts.ownerKey : opts.admin && (SEED_IMAGE.test(img) || MODEL_PHOTO.test(img) || img === PLACEHOLDER_IMAGE);
        if (!ok) {
          errors.images = "One of the photos is not valid. Remove it and upload it again.";
          break;
        }
      }
    }
  }
  // The car's own photos replace the stand-in (model photo or "photos coming soon") as soon as one is added.
  const own = images.filter((i) => !MODEL_PHOTO.test(i) && i !== PLACEHOLDER_IMAGE);
  if (own.length) images = own;

  if (Object.keys(errors).length || !make || !model || !year || !transmission || !fuel || !body || !condition) {
    return { errors, fields: undefined };
  }
  const fields: ListingFields = {
    make,
    model,
    year,
    price,
    mileage,
    transmission,
    fuel,
    body,
    colour,
    engineCc,
    seats,
    condition,
    duty,
    interior,
    drive,
    negotiable: fd.get("negotiable") === "on" || undefined,
    features,
    description: description || undefined,
    location: location || undefined,
    images,
  };
  return { errors, fields };
}

/** Text values from a submitted form (photos excluded), so an invalid form can be shown again as it was typed. */
export function echoValues(fd: FormData): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && k !== "images" && k !== "features") out[k] = v;
  out.features = fd.getAll("features").filter((x): x is string => typeof x === "string");
  return out;
}
