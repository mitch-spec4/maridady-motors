"use client";

import { Fragment, useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { SiteSettings } from "@/lib/contact";
import { saveSettingsAction, type SettingsState } from "./actions";

const field = "h-11 w-full rounded-xl border border-white/10 bg-ink px-3 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none aria-[invalid=true]:border-red-400";
const card = "rounded-[1.25rem] border border-white/10 bg-charcoal p-6 sm:p-8";

/** Pads a list with empty rows so staff can add entries without any extra buttons. */
const rows = <T,>(list: T[], blank: T, extra: number, max: number) => [...list, ...Array.from({ length: extra }, () => blank)].slice(0, Math.max(max, list.length));

export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettingsAction, {});
  const v = state.values ?? initial;
  const c = v.contact;
  const e = state.errors ?? {};
  const err = (k: string) => (e[k] ? <p className="mt-1.5 text-xs text-red-300">{e[k]}</p> : null);
  const input = (name: keyof typeof c, label: string, hint?: string, type = "text") => (
    <label className="block text-xs font-semibold text-silver">
      {label}
      <input name={name} type={type} defaultValue={String(c[name] ?? "")} aria-invalid={Boolean(e[name])} className={`${field} mt-2`} />
      {hint && <span className="mt-1.5 block font-normal text-mist">{hint}</span>}
      {err(name)}
    </label>
  );

  return (
    <form action={action} className="max-w-4xl space-y-6" noValidate>
      {Object.keys(e).length > 0 && (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          Nothing was saved yet. Please correct the highlighted fields.
        </p>
      )}
      <Fragment key={state.nonce ?? 0}>
        <section className={card}>
          <h2 className="font-display text-3xl">Phone, WhatsApp and email</h2>
          <p className="mt-2 text-sm text-mist">Shown in the header, footer, contact page, car pages and every &ldquo;Call&rdquo; and &ldquo;WhatsApp&rdquo; button.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {input("phone", "Main phone", "e.g. 0709 888 777")}
            {input("whatsapp", "WhatsApp number", "Customers' WhatsApp messages go here")}
            {input("email", "Main email", undefined, "email")}
            {input("dealersPhone", "Dealers & partners phone (optional)", "Empty = main phone")}
            {input("dealersEmail", "Dealers & partners email (optional)", "Empty = main email", "email")}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-3xl">Address</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-silver">Full address (one line per box)</p>
              {rows(c.addressLines, "", 1, 4).map((line, i) => (
                <input key={i} name="address" defaultValue={line} aria-label={`Address line ${i + 1}`} aria-invalid={Boolean(e.address)} className={field} />
              ))}
              {err("address")}
            </div>
            <div className="space-y-5">
              {input("addressShort", "Short address", "Used where space is short, e.g. Kiambu Road, Ridgeways, Nairobi")}
              {input("postalAddress", "Postal address (optional)")}
              {input("mapsUrl", "Google Maps link", "In Google Maps: Share → Copy link", "url")}
            </div>
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-3xl">Departments</h2>
          <p className="mt-2 text-sm text-mist">Listed on the contact page. Fill an empty row to add one; clear a row to remove it.</p>
          <div className="mt-6 space-y-3">
            {rows(c.departments, { label: "", phone: "", email: "" }, 2, 12).map((d, i) => (
              <div key={i} className="grid gap-3 sm:grid-cols-3">
                <input name="deptLabel" defaultValue={d.label} placeholder="Department, e.g. SACCO" aria-label={`Department ${i + 1} name`} className={field} />
                <input name="deptPhone" defaultValue={d.phone} placeholder="Phone (optional)" aria-label={`Department ${i + 1} phone`} className={field} />
                <input name="deptEmail" defaultValue={d.email} placeholder="Email (optional)" aria-label={`Department ${i + 1} email`} className={field} />
              </div>
            ))}
            {err("departments")}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-3xl">Social media</h2>
          <div className="mt-6 space-y-3">
            {rows(c.social, { label: "", href: "" }, 2, 8).map((s, i) => (
              <div key={i} className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                <input name="socialLabel" defaultValue={s.label} placeholder="Name, e.g. TikTok" aria-label={`Social link ${i + 1} name`} className={field} />
                <input name="socialHref" defaultValue={s.href} placeholder="https://…" aria-label={`Social link ${i + 1} address`} className={field} />
              </div>
            ))}
            {err("social")}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-3xl">Homepage figures</h2>
          <p className="mt-2 text-sm text-mist">The highlights under the homepage introduction. The number of cars in stock is added automatically.</p>
          <div className="mt-6 space-y-3">
            {rows(v.figures, { value: "", label: "" }, 1, 4).map((f, i) => (
              <div key={i} className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                <input name="figValue" defaultValue={f.value} placeholder="e.g. 5,000+" aria-label={`Figure ${i + 1}`} className={field} />
                <input name="figLabel" defaultValue={f.label} placeholder="e.g. Cars imported and delivered" aria-label={`Figure ${i + 1} description`} className={field} />
              </div>
            ))}
            {err("figures")}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-3xl">Finance estimate</h2>
          <p className="mt-2 text-sm text-mist">Used for the &ldquo;or about KES … per month&rdquo; figure on every car page and as the loan calculator&rsquo;s starting values.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {(
              [
                ["depositPercent", "Deposit (%)", v.estimate.depositPercent],
                ["rate", "Interest rate (% a year)", v.estimate.rate],
                ["months", "Loan term (months)", v.estimate.months],
              ] as const
            ).map(([name, label, value]) => (
              <label key={name} className="block text-xs font-semibold text-silver">
                {label}
                <input name={name} inputMode="decimal" defaultValue={String(value)} aria-invalid={Boolean(e[name])} className={`${field} mt-2`} />
                {err(name)}
              </label>
            ))}
          </div>
        </section>
      </Fragment>

      <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-7 py-3.5 text-sm font-semibold text-ink hover:bg-brand-orange-light disabled:opacity-60">
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />} Save changes
      </button>
    </form>
  );
}
