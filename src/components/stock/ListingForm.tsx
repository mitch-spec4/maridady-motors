"use client";

import { Fragment, useActionState, useRef, useState } from "react";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { allMakes } from "@/data/makes";
import {
  bodyOptions,
  conditionOptions,
  driveOptions,
  dutyOptions,
  featureOptions,
  fuelOptions,
  interiorOptions,
  locationOptions,
  transmissionOptions,
  type Vehicle,
} from "@/lib/stock/types";
import { cn } from "@/lib/format";
import { resizeImage, uploadPhoto } from "@/lib/resizeImage";
import { ErrorToast } from "@/components/ui/ErrorToast";

export type ListingState = { message?: string; errors?: Record<string, string>; values?: Record<string, string | string[]>; nonce?: number };

type Props = {
  mode: "account" | "admin";
  action: (prev: ListingState, fd: FormData) => Promise<ListingState>;
  initial?: Vehicle;
  submitLabel: string;
};

const input =
  "h-12 w-full rounded-md border border-white/10 bg-ink px-4 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none aria-[invalid=true]:border-red-400";

/** The model photo or "photos coming soon" image a listing shows until its own photos are added. */
const standIn = (src: string) => src.startsWith("/images/representative/") || src === "/images/site/photo-soon.jpg";

export function ListingForm({ mode, action, initial, submitLabel }: Props) {
  const admin = mode === "admin";
  const max = admin ? 20 : 12;
  const min = admin ? 1 : 3;
  const [state, formAction, pending] = useActionState(action, {} as ListingState);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const errors = state.errors ?? {};
  const v = (name: string, fallback: string | number | null | undefined = "") => {
    const s = state.values?.[name];
    if (typeof s === "string") return s;
    return fallback === null || fallback === undefined ? "" : String(fallback);
  };
  const checkedFeatures = (state.values?.features as string[] | undefined) ?? initial?.features ?? [];

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploadError("");
    const room = max - images.length;
    const picked = Array.from(files).slice(0, Math.max(room, 0));
    if (files.length > picked.length) setUploadError(`You can add up to ${max} photos.`);
    setUploading((n) => n + picked.length);
    for (const file of picked) {
      try {
        const url = await uploadPhoto(await resizeImage(file));
        setImages((cur) => [...cur, url]);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Upload failed.");
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  const label = (text: string, name: string, required = false) => (
    <label htmlFor={`f-${name}`} className="mb-2 block text-xs font-semibold text-silver">
      {text}
      {required ? <span aria-hidden className="text-mist"> *</span> : <span className="font-normal text-mist"> (optional)</span>}
    </label>
  );
  const err = (name: string) =>
    errors[name] ? (
      <p id={`e-${name}`} className="mt-1.5 text-xs text-red-300">
        {errors[name]}
      </p>
    ) : null;
  const aria = (name: string) => ({ "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `e-${name}` : undefined });

  const select = (name: string, text: string, options: readonly string[], required: boolean, fallback?: string | null) => (
    <div>
      {label(text, name, required)}
      <select id={`f-${name}`} name={name} defaultValue={v(name, fallback)} className={cn(input, "appearance-none")} {...aria(name)}>
        <option value="">{required ? "Select…" : "Not stated"}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {err(name)}
    </div>
  );
  const field = (name: string, text: string, required: boolean, opts: { type?: string; placeholder?: string; list?: string; inputMode?: "numeric" } = {}, fallback?: string | number | null) => (
    <div>
      {label(text, name, required)}
      <input
        id={`f-${name}`}
        name={name}
        type={opts.type ?? "text"}
        inputMode={opts.inputMode}
        list={opts.list}
        placeholder={opts.placeholder}
        defaultValue={v(name, fallback)}
        className={input}
        {...aria(name)}
      />
      {err(name)}
    </div>
  );

  return (
    <form action={formAction} noValidate className="space-y-12">
      {(state.message || Object.keys(errors).length > 0) && (
        <ErrorToast message={state.message ?? "Please check the highlighted fields."} />
      )}

      <section aria-labelledby="sec-photos">
        <h2 id="sec-photos" className="font-display text-3xl">
          Photos
        </h2>
        <p className="mt-2 text-sm text-mist">
          {min === 1 ? "At least one photo" : `At least ${min} photos`}, up to {max}. The first photo is the cover. Photos are resized in your browser before upload.
        </p>
        <input type="hidden" name="images" value={JSON.stringify(images)} />
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((src, i) => (
            <li key={src} className="group relative aspect-[4/3] overflow-hidden rounded-md border border-white/10 bg-carbon">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Photo ${i + 1}${i === 0 ? " (cover)" : ""}`} className="size-full object-cover" />
              {i === 0 && <span className="absolute left-2 top-2 rounded-md bg-white px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-ink">Cover</span>}
              {standIn(src) && <span className="on-photo absolute right-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-white">Stand-in</span>}
              <div className="absolute inset-x-2 bottom-2 flex justify-between gap-2">
                {i !== 0 ? (
                  <button
                    type="button"
                    onClick={() => setImages((c) => [c[i], ...c.filter((_, j) => j !== i)])}
                    className="on-photo inline-flex items-center gap-1 rounded-md bg-black/70 px-2.5 py-1.5 text-[0.6875rem] font-semibold text-white backdrop-blur hover:bg-black"
                  >
                    <Star aria-hidden className="size-3" /> Make cover
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  aria-label={`Remove photo ${i + 1}`}
                  onClick={() => setImages((c) => c.filter((_, j) => j !== i))}
                  className="on-photo grid size-8 place-items-center rounded-full bg-black/70 text-white backdrop-blur hover:bg-red-600"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </div>
            </li>
          ))}
          {images.length < max && (
            <li>
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-white/25 text-sm text-silver transition-colors hover:border-white hover:text-white">
                {uploading > 0 ? <Loader2 aria-hidden className="size-6 animate-spin" /> : <ImagePlus aria-hidden className="size-6" />}
                {uploading > 0 ? `Uploading ${uploading}…` : "Add photos"}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} />
              </label>
            </li>
          )}
        </ul>
        {images.some(standIn) && (
          <p className="mt-3 text-sm text-mist">
            &ldquo;Stand-in&rdquo; is a labelled photo of the same model, not this car. It is removed automatically when you add this car&rsquo;s own photos.
          </p>
        )}
        {(uploadError || errors.images) && (
          <p role="alert" className="mt-3 text-sm text-red-300">
            {uploadError || errors.images}
          </p>
        )}
      </section>

      {/* Rebuilt after every failed attempt so dropdowns and checkboxes show what was chosen (React resets them otherwise). */}
      <Fragment key={state.nonce ?? 0}>
      <section aria-labelledby="sec-details">
        <h2 id="sec-details" className="font-display text-3xl">
          Vehicle details
        </h2>
        <datalist id="locations">
          {locationOptions.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
        <datalist id="makes">
          {allMakes.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {field("make", "Make", true, { list: "makes", placeholder: "e.g. Toyota" }, initial?.make)}
          {field("model", "Model", true, { placeholder: "e.g. Land Cruiser Prado" }, initial?.model)}
          {field("year", "Year of manufacture", true, { type: "number", inputMode: "numeric" }, initial?.year)}
          {field("price", admin ? "Price (KES)" : "Asking price (KES)", !admin, { inputMode: "numeric", placeholder: "e.g. 3500000" }, initial?.price)}
          {field("mileage", "Mileage (km)", false, { inputMode: "numeric" }, initial?.mileage)}
          {field("engineCc", "Engine size (cc)", false, { inputMode: "numeric" }, initial?.engineCc)}
          {select("transmission", "Transmission", transmissionOptions, true, initial?.transmission)}
          {select("fuel", "Fuel type", fuelOptions, true, initial?.fuel)}
          {select("body", "Body style", bodyOptions, true, initial?.body)}
          {select("condition", "Condition", conditionOptions, true, initial?.condition)}
          {select("duty", "Duty", dutyOptions, false, initial?.duty)}
          {select("interior", "Interior", interiorOptions, false, initial?.interior)}
          {select("drive", "Drive type", driveOptions, false, initial?.drive ?? undefined)}
          {field("colour", "Colour", false, {}, initial?.colour)}
          {field("seats", "Seats", false, { inputMode: "numeric" }, initial?.seats)}
          {field("location", "Location", false, { placeholder: "e.g. Nairobi, On Ship", list: "locations" }, initial?.location)}
        </div>
        <label className="mt-5 flex items-center gap-3 text-sm text-silver">
          <input type="checkbox" name="negotiable" defaultChecked={state.values ? state.values.negotiable === "on" : (initial?.negotiable ?? false)} className="size-4 accent-white" /> The price is negotiable
        </label>
        <div className="mt-5">
          {label("Description", "description")}
          <textarea
            id="f-description"
            name="description"
            rows={6}
            maxLength={4000}
            defaultValue={v("description", initial?.description)}
            placeholder="Service history, ownership, condition, what is included…"
            className="w-full rounded-md border border-white/10 bg-ink px-4 py-3 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none"
            {...aria("description")}
          />
          {err("description")}
        </div>
      </section>

      <section aria-labelledby="sec-features">
        <h2 id="sec-features" className="font-display text-3xl">
          Features
        </h2>
        <fieldset className="mt-6">
          <legend className="sr-only">Features</legend>
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {featureOptions.map((f) => (
              <label key={f} className="flex cursor-pointer items-center gap-3 text-sm text-silver">
                <input type="checkbox" name="features" value={f} defaultChecked={checkedFeatures.includes(f)} className="size-4 rounded border-white/30 bg-ink accent-white" />
                {f}
              </label>
            ))}
          </div>
          {err("features")}
        </fieldset>
      </section>

      {admin && (
        <section aria-labelledby="sec-admin" className="rounded-lg border border-white/10 bg-charcoal p-6">
          <h2 id="sec-admin" className="font-display text-3xl">
            Owner controls
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              {label("Status", "status", true)}
              <select id="f-status" name="status" defaultValue={v("status", initial?.status ?? "published")} className={cn(input, "appearance-none")}>
                <option value="published">Published (live)</option>
                <option value="reserved">Reserved</option>
                <option value="pending">Pending review</option>
                <option value="rejected">Rejected</option>
                <option value="sold">Sold</option>
              </select>
            </div>
            <div>
              {label("Reason shown to the seller if rejected", "rejectionReason")}
              <input id="f-rejectionReason" name="rejectionReason" defaultValue={v("rejectionReason", initial?.rejectionReason)} maxLength={300} className={input} />
            </div>
            <label className="flex items-center gap-3 text-sm text-silver">
              <input type="checkbox" name="featured" defaultChecked={initial?.featured ?? false} className="size-4 accent-white" /> Feature on the homepage
            </label>
            <div>
              {label("Featured until", "featuredUntil")}
              <input id="f-featuredUntil" name="featuredUntil" type="date" defaultValue={v("featuredUntil", initial?.featuredUntil?.slice(0, 10))} className={input} />
            </div>
            <label className="flex items-center gap-3 text-sm text-silver">
              <input type="checkbox" name="importOffer" defaultChecked={initial?.importOffer ?? false} className="size-4 accent-white" /> Import on behalf offer (price is a total landing cost)
            </label>
          </div>
        </section>
      )}

      </Fragment>

      <button
        type="submit"
        disabled={pending || uploading > 0}
        className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-orange px-8 py-4 text-sm font-semibold text-[#fff] transition-colors hover:bg-brand-orange-light disabled:cursor-wait disabled:opacity-70"
      >
        {(pending || uploading > 0) && <Loader2 aria-hidden className="size-4 animate-spin" />}
        {uploading > 0 ? "Waiting for photos…" : pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
