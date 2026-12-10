"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, Mail, RotateCcw, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/format";
import { sanitize, validateField } from "@/lib/forms/validate";
import { resizeImage, uploadPhoto } from "@/lib/resizeImage";
import type { EnquiryResponse, FieldConfig, FormKind } from "@/lib/forms/types";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useFormsMode } from "./FormsConfig";
import { useContact } from "@/components/site/ContactProvider";
import { telHref, whatsappLink } from "@/lib/contact";
import { modelsByMake } from "@/data/makes";
import { toastClass } from "@/components/ui/ErrorToast";
import { DocumentField } from "./DocumentField";

type Props = {
  kind: FormKind;
  /** Used for headings in the WhatsApp/email hand-off. */
  subject: string;
  fields: FieldConfig[];
  submitLabel?: string;
  tone?: "dark" | "light";
  className?: string;
  /** Extra context sent with the enquiry, e.g. which vehicle it is about. */
  context?: { vehicle?: string };
  /** Lets the visitor attach up to six photographs (used by the sale-on-behalf form). */
  photos?: boolean;
  /** Private documents (ID, logbook, bill of lading) that only staff can open. */
  documents?: { name: string; label: string }[];
};

type Values = Record<string, string>;
type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "done"; id: string; retentionDays: number }
  | { state: "error"; message: string };

/**
 * Accessible form that validates in the browser, then posts to /api/enquiries, where the same rules run again
 * on the server. The wording always reflects how enquiries are really handled (demo inbox or live delivery).
 */
/** YYYY-MM-DD for today plus n days: the calendar's limits. */
const dayOffset = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
/** Limits the calendar to today through the next year (set on use, as prerendering cannot read the clock) and opens it. */
function datePicker(el: HTMLInputElement, open: boolean) {
  el.min = dayOffset(0);
  el.max = dayOffset(366);
  if (open) el.showPicker?.();
}

export function EnquiryForm({ kind, subject, fields, submitLabel = "Submit enquiry", tone = "dark", className, context, photos = false, documents }: Props) {
  const contact = useContact();
  const uid = useId();
  const mode = useFormsMode();
  const initial = Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? ""]));
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [showSummary, setShowSummary] = useState(false);
  // Read the clock in an effect, not during render, so prerendering stays deterministic.
  const startedAt = useRef<number | undefined>(undefined);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const [honeypot, setHoneypot] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(0);
  const [photoError, setPhotoError] = useState("");
  const [docIds, setDocIds] = useState<Record<string, string>>({});

  async function onPhotos(files: FileList | null) {
    if (!files?.length) return;
    setPhotoError("");
    const picked = Array.from(files).slice(0, Math.max(6 - photoUrls.length, 0));
    if (files.length > picked.length) setPhotoError("You can add up to 6 photos.");
    setUploading((n) => n + picked.length);
    for (const file of picked) {
      try {
        const url = await uploadPhoto(await resizeImage(file), "request");
        setPhotoUrls((cur) => [...cur, url]);
      } catch (err) {
        setPhotoError(err instanceof Error ? err.message : "Upload failed.");
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }
  const light = tone === "light";
  const live = mode === "live";
  const isReview = kind === "review" || kind === "carreview";

  function setValue(name: string, value: string) {
    setValues((v) => ({ ...v, [name]: value }));
    if (touched[name]) {
      const field = fields.find((f) => f.name === name)!;
      setErrors((e) => ({ ...e, [name]: validateField(field, value) }));
    }
  }

  function onBlur(field: FieldConfig) {
    setTouched((t) => ({ ...t, [field.name]: true }));
    setErrors((e) => ({ ...e, [field.name]: validateField(field, values[field.name]) }));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.state === "sending" || uploading > 0) return;
    const nextErrors = Object.fromEntries(fields.map((f) => [f.name, validateField(f, values[f.name])]));
    setErrors(nextErrors);
    setTouched(Object.fromEntries(fields.map((f) => [f.name, true])));
    const firstInvalid = fields.find((f) => nextErrors[f.name]);
    if (firstInvalid) {
      setShowSummary(true);
      document.getElementById(`${uid}-${firstInvalid.name}`)?.focus();
      return;
    }
    setShowSummary(false);
    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          fields: Object.fromEntries(fields.map((f) => [f.name, sanitize(values[f.name], f.type === "textarea")])),
          context,
          photos: photos ? photoUrls : undefined,
          documents: documents && Object.entries(docIds).filter(([, id]) => id).map(([name, id]) => ({ name, id })),
          website: honeypot,
          startedAt: startedAt.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as EnquiryResponse | null;
      if (data?.ok) {
        setStatus({ state: "done", id: data.id, retentionDays: data.retentionDays });
        return;
      }
      if (data && !data.ok && data.errors) {
        setErrors(data.errors);
        setShowSummary(true);
        const bad = fields.find((f) => data.errors?.[f.name]);
        if (bad) document.getElementById(`${uid}-${bad.name}`)?.focus();
        setStatus({ state: "idle" });
        return;
      }
      setStatus({ state: "error", message: data && !data.ok ? data.message : "Something went wrong. Please try again." });
    } catch {
      setStatus({ state: "error", message: "We could not reach the server. Check your connection and try again." });
    }
  }

  function reset() {
    setValues(initial);
    setPhotoUrls([]);
    setDocIds({});
    setErrors({});
    setTouched({});
    setStatus({ state: "idle" });
  }

  const summary = fields
    .filter((f) => values[f.name]?.trim())
    .map((f) => `${f.label}: ${values[f.name].trim()}`)
    .join("\n");
  const handoff = `${subject}\n\n${summary}`;
  const errorCount = Object.values(errors).filter(Boolean).length;
  const sending = status.state === "sending";

  const inputBase = cn(
    "w-full rounded-md border px-4 text-sm transition-colors focus:outline-none",
    light
      ? "border-ink/15 bg-white text-ink placeholder:text-graphite/70 focus:border-ink"
      : "border-white/10 bg-ink text-white placeholder:text-mist focus:border-white/50 [color-scheme:dark]",
  );
  const secondaryBtn = cn(
    "inline-flex items-center justify-center gap-2 rounded-md border px-5 py-3 text-sm font-semibold transition-colors",
    light ? "border-ink/20 hover:border-ink" : "border-white/20 hover:border-white",
  );
  const primaryBtn = cn(
    "inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold transition-colors",
    light ? "bg-ink text-white hover:bg-charcoal" : "bg-brand-orange text-[#fff] hover:bg-brand-orange-light",
  );

  return (
    <div className={className}>
      <AnimatePresence mode="wait" initial={false}>
        {status.state === "done" ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            className={cn("rounded-lg border p-6 sm:p-8", light ? "border-ink/10 bg-paper text-ink" : "border-white/10 bg-ink")}
          >
            <CheckCircle2 aria-hidden className="size-8" />
            <h3 className="mt-5 font-display text-3xl">
              {isReview ? "Thank you — your review is waiting for approval" : kind === "alert" ? "Your car alert is set" : live ? "Your enquiry has been sent to Maridady Motors" : "Received — but not sent to Maridady Motors"}
            </h3>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-mist">Reference {status.id}</p>
            <p className={cn("mt-4 text-sm leading-relaxed", light ? "text-graphite" : "text-silver")}>
              {isReview ? (
                <>Your review will appear on this site once it has been approved.{live ? "" : " It is not sent to Maridady Motors."}</>
              ) : kind === "alert" ? (
                <>
                  We will email you when a matching car is listed{live ? "" : " on this concept site"}. Cars that match already
                  are in your inbox now. Every alert email has a link to stop it.
                </>
              ) : live ? (
                <>
                  The team will respond using the details you gave. For anything urgent you can also reach them on
                  WhatsApp or by phone.
                </>
              ) : (
                <>
                  This is an independent concept website. Your details were validated and saved to this site&apos;s
                  private demo inbox, read only by the site owner and deleted automatically after{" "}
                  {status.retentionDays} days. They have <strong>not</strong> been sent to Maridady Motors. To make a real
                  enquiry, contact the dealership directly—your details are pre-filled below.
                </>
              )}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {!isReview && kind !== "alert" && <a href={whatsappLink(contact, handoff)} target="_blank" rel="noopener noreferrer" className={live ? secondaryBtn : primaryBtn}>
                <WhatsAppIcon className="size-4" /> {live ? "Also message on WhatsApp" : "Continue on WhatsApp"}
              </a>}
              {!isReview && kind !== "alert" && <a
                href={`mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary)}`}
                className={secondaryBtn}
              >
                <Mail aria-hidden className="size-4" /> {live ? "Email as well" : "Email instead"}
              </a>}
              {!isReview && kind !== "alert" && values.email?.trim() && (
                <Link href={`/track?ref=${status.id}`} className={secondaryBtn}>
                  Track this request
                </Link>
              )}
              <button type="button" onClick={reset} className={cn(secondaryBtn, "border-transparent", light ? "text-graphite hover:text-ink" : "text-silver hover:text-white")}>
                <RotateCcw aria-hidden className="size-4" /> {live ? "Send another" : "Start again"}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            noValidate
            onSubmit={onSubmit}
            aria-describedby={`${uid}-note`}
          >
            <p
              id={`${uid}-note`}
              className={cn(
                "mb-6 flex items-start gap-2 rounded-md border px-4 py-3 text-xs leading-relaxed",
                light ? "border-ink/10 bg-paper text-graphite" : "border-white/10 bg-white/[0.03] text-silver",
              )}
            >
              <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              {live ? (
                <span>
                  <strong className={light ? "text-ink" : "text-white"}>Sent to Maridady Motors.</strong> Your details are
                  emailed to the dealership. See the{" "}
                  <Link href="/privacy" className="underline underline-offset-2">
                    privacy notice
                  </Link>
                  .
                </span>
              ) : (
                <span>
                  <strong className={light ? "text-ink" : "text-white"}>Demo form.</strong> This independent concept site
                  keeps what you send in its own private inbox. It is <strong>not</strong> sent to Maridady Motors. See the{" "}
                  <Link href="/privacy" className="underline underline-offset-2">
                    privacy notice
                  </Link>
                  .
                </span>
              )}
            </p>

            {showSummary && errorCount > 0 && (
              <div role="alert" className={toastClass}>
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span className="flex-1">{errorCount === 1 ? "One field needs attention." : `${errorCount} fields need attention.`}</span>
                <button type="button" aria-label="Dismiss" onClick={() => setShowSummary(false)}><X aria-hidden className="size-4" /></button>
              </div>
            )}
            {status.state === "error" && (
              <div role="alert" className={toastClass}>
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span className="flex-1">
                  {status.message} You can also contact Maridady Motors on{" "}
                  <a className="underline" href={telHref(contact.phone)}>
                    {contact.phone}
                  </a>{" "}
                  or{" "}
                  <a className="underline" href={whatsappLink(contact, handoff)} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                  .
                </span>
                <a href={whatsappLink(contact, handoff)} target="_blank" rel="noopener noreferrer" className="shrink-0 self-center rounded-md bg-brand-green px-3 py-1.5 text-xs font-semibold text-white">
                  Send on WhatsApp
                </a>
                <button type="button" aria-label="Dismiss" onClick={() => setStatus({ state: "idle" })}><X aria-hidden className="size-4" /></button>
              </div>
            )}

            {/* Honeypot: hidden from people and assistive tech, tempting to bots. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Leave this field empty
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {fields.map((f) => {
                const id = `${uid}-${f.name}`;
                const err = errors[f.name];
                const describedBy = [err ? `${id}-error` : null, f.hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
                const common = {
                  id,
                  name: f.name,
                  value: values[f.name],
                  required: f.required,
                  disabled: sending,
                  "aria-invalid": err ? true : undefined,
                  "aria-describedby": describedBy,
                  onBlur: () => onBlur(f),
                };
                return (
                  <div key={f.name} className={cn(f.half ? "sm:col-span-1" : "sm:col-span-2")}>
                    <label htmlFor={id} className={cn("mb-2 block text-xs font-semibold", light ? "text-ink" : "text-silver")}>
                      {f.label}
                      {f.required ? (
                        <span aria-hidden className="text-mist"> *</span>
                      ) : (
                        <span className={cn("font-normal", light ? "text-graphite" : "text-mist")}> (optional)</span>
                      )}
                    </label>
                    {f.type === "select" ? (
                      <select {...common} onChange={(e) => setValue(f.name, e.target.value)} className={cn(inputBase, "h-12 appearance-none", err && "border-red-400")}>
                        <option value="">{f.placeholder ?? "Select an option"}</option>
                        {f.options?.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : f.type === "textarea" ? (
                      <textarea
                        {...common}
                        rows={5}
                        maxLength={4000}
                        placeholder={f.placeholder}
                        onChange={(e) => setValue(f.name, e.target.value)}
                        className={cn(inputBase, "resize-y py-3", err && "border-red-400")}
                      />
                    ) : (
                      <input
                        {...common}
                        type={f.type === "year" ? "number" : f.type ?? "text"}
                        inputMode={f.type === "number" || f.type === "year" ? "numeric" : f.type === "tel" ? "tel" : undefined}
                        min={f.min}
                        max={f.max}
                        onFocus={f.type === "date" ? (e) => datePicker(e.currentTarget, false) : undefined}
                        onClick={f.type === "date" ? (e) => datePicker(e.currentTarget, true) : undefined}
                        maxLength={f.type === "email" ? 254 : 200}
                        autoComplete={f.autoComplete}
                        placeholder={f.name === "model" && modelsByMake[values.make] ? `e.g. ${modelsByMake[values.make].slice(0, 2).join(", ")}` : f.placeholder}
                        list={f.name === "model" ? `${id}-list` : undefined}
                        onChange={(e) => setValue(f.name, e.target.value)}
                        className={cn(inputBase, "h-12", err && "border-red-400")}
                      />
                    )}
                    {f.name === "model" && (
                      <datalist id={`${id}-list`}>
                        {(modelsByMake[values.make] ?? []).map((m) => <option key={m} value={m} />)}
                      </datalist>
                    )}
                    {f.hint && !err && (
                      <p id={`${id}-hint`} className={cn("mt-1.5 text-xs", light ? "text-graphite" : "text-mist")}>
                        {f.hint}
                      </p>
                    )}
                    {err && (
                      <p id={`${id}-error`} className={cn("mt-1.5 text-xs", light ? "text-red-700" : "text-red-300")}>
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {photos && (
              <div className="mt-5">
                <p className={cn("mb-2 text-xs font-semibold", light ? "text-ink" : "text-silver")}>
                  Photographs <span className={cn("font-normal", light ? "text-graphite" : "text-mist")}>(optional, up to 6{kind === "sale" ? ": front, back, both sides, dashboard and interior" : ""})</span>
                </p>
                <div className="flex flex-wrap gap-3">
                  {photoUrls.map((u) => (
                    <div key={u} className="relative size-20 overflow-hidden rounded-lg bg-carbon">
                      <Image src={u} alt="" fill sizes="80px" className="object-cover" />
                      <button type="button" aria-label="Remove photo" onClick={() => setPhotoUrls((c) => c.filter((x) => x !== u))} className="absolute right-1 top-1 rounded-full bg-ink/80 p-1 text-white">
                        <X aria-hidden className="size-3" />
                      </button>
                    </div>
                  ))}
                  {photoUrls.length < 6 && (
                    <label className={cn("flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-[0.6875rem]", light ? "border-ink/30 text-graphite" : "border-white/25 text-silver")}>
                      {uploading > 0 ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ImagePlus aria-hidden className="size-4" />}
                      Add
                      <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { void onPhotos(e.target.files); e.target.value = ""; }} />
                    </label>
                  )}
                </div>
                {photoError && <p role="alert" className="mt-2 text-xs text-red-300">{photoError}</p>}
              </div>
            )}
            {documents && (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {documents.map((d) => (
                  <DocumentField key={d.name} name={d.name} label={d.label} light={light} onChange={(id) => setDocIds((c) => ({ ...c, [d.name]: id }))} onBusy={(b) => setUploading((n) => n + (b ? 1 : -1))} />
                ))}
                <p className={cn("text-xs sm:col-span-2", light ? "text-graphite" : "text-mist")}>Documents are stored privately: only Maridady staff can open them, and they are deleted automatically.</p>
              </div>
            )}
            <button
              type="submit"
              disabled={sending || uploading > 0}
              className={cn(
                "mt-8 inline-flex w-full items-center justify-center gap-2 rounded-md px-7 py-4 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-70 sm:w-auto",
                light ? "bg-ink text-white hover:bg-charcoal" : "bg-brand-orange text-[#fff] hover:bg-brand-orange-light",
              )}
            >
              {sending && <Loader2 aria-hidden className="size-4 animate-spin" />}
              {sending ? "Sending…" : submitLabel}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
