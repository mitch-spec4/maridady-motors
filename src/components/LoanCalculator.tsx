"use client";

import { useId, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";
import { formatKES, formatNumber } from "@/lib/format";
import { useContact } from "@/components/site/ContactProvider";
import { whatsappLink } from "@/lib/contact";
import { monthlyRepayment } from "@/lib/finance";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

type Field = {
  key: "amount" | "rate" | "months";
  label: string;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  prefix?: string;
};

const fields: Field[] = [
  { key: "amount", label: "Loan amount", min: 100_000, max: 20_000_000, step: 50_000, prefix: "KES" },
  { key: "rate", label: "Annual interest rate", min: 1, max: 30, step: 0.1, suffix: "%" },
  { key: "months", label: "Loan duration", min: 6, max: 84, step: 6, suffix: "months" },
];


function AnimatedKES({ value }: { value: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => formatKES(v));
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.6, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span>{text}</motion.span>;
}

/** `start` sets the rate and term the calculator opens with (Admin → Site content → Finance estimate). */
export function LoanCalculator({ start = { rate: 14, months: 48 } }: { start?: { rate: number; months: number } }) {
  const uid = useId();
  const contact = useContact();
  const [values, setValues] = useState({ amount: 3_000_000, rate: start.rate, months: start.months });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const monthly = monthlyRepayment(values.amount, values.rate, values.months);
  const total = monthly * values.months;
  const interest = total - values.amount;
  const principalShare = total > 0 ? (values.amount / total) * 100 : 100;

  function commit(f: Field, raw: string) {
    const n = Number(raw.replace(/[^\d.]/g, ""));
    if (raw.trim() === "" || Number.isNaN(n)) {
      setErrors((e) => ({ ...e, [f.key]: `Enter a number between ${formatNumber(f.min)} and ${formatNumber(f.max)}.` }));
      return;
    }
    if (n < f.min || n > f.max) {
      setErrors((e) => ({ ...e, [f.key]: `Enter a value between ${formatNumber(f.min)} and ${formatNumber(f.max)}.` }));
      return;
    }
    setErrors((e) => ({ ...e, [f.key]: "" }));
    setValues((v) => ({ ...v, [f.key]: n }));
    setDrafts((d) => {
      const next = { ...d };
      delete next[f.key];
      return next;
    });
  }

  const enquiry = `Hello Maridady Motors, I'd like to discuss bank asset finance. My illustrative figures: loan amount ${formatKES(
    values.amount,
  )}, ${values.rate}% p.a., ${values.months} months (about ${formatKES(monthly)} per month).`;

  return (
    <div className="grid overflow-hidden rounded-[1.5rem] border border-white/10 lg:grid-cols-[1.15fr_1fr]">
      <div className="bg-charcoal p-6 sm:p-10">
        <h2 className="font-display text-3xl sm:text-4xl">Estimate your repayments</h2>
        <p className="mt-2 text-sm text-mist">Adjust the sliders or type exact figures.</p>
        <div className="mt-10 space-y-10">
          {fields.map((f) => {
            const value = values[f.key];
            const id = `${uid}-${f.key}`;
            const fill = ((value - f.min) / (f.max - f.min)) * 100;
            return (
              <div key={f.key}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <label htmlFor={id} className="text-sm font-semibold text-silver">
                    {f.label}
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink px-3 focus-within:border-white/40">
                    {f.prefix && <span className="text-xs text-mist">{f.prefix}</span>}
                    <input
                      id={id}
                      inputMode="decimal"
                      value={drafts[f.key] ?? (f.key === "amount" ? formatNumber(value) : String(value))}
                      onChange={(e) => setDrafts((d) => ({ ...d, [f.key]: e.target.value }))}
                      onBlur={(e) => commit(f, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && commit(f, (e.target as HTMLInputElement).value)}
                      aria-invalid={errors[f.key] ? true : undefined}
                      aria-describedby={errors[f.key] ? `${id}-err` : undefined}
                      className="h-11 w-32 bg-transparent text-right text-base font-semibold text-white focus:outline-none"
                    />
                    {f.suffix && <span className="text-xs text-mist">{f.suffix}</span>}
                  </div>
                </div>
                <input
                  type="range"
                  aria-label={`${f.label} slider`}
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={value}
                  onChange={(e) => {
                    setErrors((er) => ({ ...er, [f.key]: "" }));
                    setDrafts((d) => {
                      const next = { ...d };
                      delete next[f.key];
                      return next;
                    });
                    setValues((v) => ({ ...v, [f.key]: Number(e.target.value) }));
                  }}
                  className="range-luxe mt-5"
                  style={{ "--fill": `${fill}%` } as React.CSSProperties}
                />
                <div className="mt-2 flex justify-between text-[0.6875rem] text-mist">
                  <span>
                    {f.prefix} {formatNumber(f.min)} {f.suffix}
                  </span>
                  <span>
                    {f.prefix} {formatNumber(f.max)} {f.suffix}
                  </span>
                </div>
                {errors[f.key] && (
                  <p id={`${id}-err`} role="alert" className="mt-2 text-xs text-red-300">
                    {errors[f.key]}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col bg-white p-6 text-ink sm:p-10" aria-live="polite">
        <p className="eyebrow text-graphite">Estimated monthly repayment</p>
        <p className="mt-4 font-display text-5xl leading-none sm:text-6xl">
          <AnimatedKES value={monthly} />
        </p>
        <p className="mt-3 text-sm text-graphite">per month over {values.months} months</p>

        <div className="mt-10" aria-hidden>
          <div className="flex h-2 overflow-hidden rounded-full bg-ink/10">
            <motion.div className="bg-ink" animate={{ width: `${principalShare}%` }} transition={{ duration: 0.6 }} />
          </div>
          <div className="mt-3 flex justify-between text-xs text-graphite">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-ink" /> Principal
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-ink/15" /> Interest
            </span>
          </div>
        </div>

        <dl className="mt-8 divide-y divide-ink/10 border-y border-ink/10 text-sm">
          <Row label="Loan amount" value={formatKES(values.amount)} />
          <Row label="Total interest" value={formatKES(interest)} />
          <Row label="Total repayment" value={formatKES(total)} strong />
        </dl>

        <p className="mt-6 text-xs leading-relaxed text-graphite">
          <strong className="text-ink">Illustrative estimate only.</strong> This is not a bank financing offer or a
          quote. It assumes a fixed rate and equal monthly instalments, and excludes insurance, tracking, valuation,
          bank processing fees and other charges. Actual rates and terms are set by the lending bank.
        </p>

        <a
          href={whatsappLink(contact, enquiry)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-4 text-sm font-semibold text-white transition-colors hover:bg-charcoal"
        >
          <WhatsAppIcon className="size-4" /> Discuss finance on WhatsApp
        </a>
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between py-3.5">
      <dt className="text-graphite">{label}</dt>
      <dd className={strong ? "text-base font-semibold" : "font-medium"}>{value}</dd>
    </div>
  );
}
