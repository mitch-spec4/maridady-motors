import { CarFront } from "lucide-react";
import { getPublicVehicle } from "@/lib/stock/queries";
import { vehicleTitle, type Vehicle } from "@/lib/stock/types";
import { financeFields, tradeInFields } from "@/lib/forms/definitions";
import { formatKES } from "@/lib/format";
import { EnquiryForm } from "./EnquiryForm";

type Search = Promise<Record<string, string | string[] | undefined>>;

/** Reads `?vehicle=<slug>` and returns the listing when it is on sale. */
async function linkedVehicle(searchParams: Search): Promise<Vehicle | null> {
  const raw = (await searchParams).vehicle;
  const slug = typeof raw === "string" ? raw : undefined;
  if (!slug) return null;
  const v = await getPublicVehicle(slug);
  return v && (v.status === "published" || v.status === "reserved") ? v : null;
}

function LinkedBadge({ v, light }: { v: Vehicle; light?: boolean }) {
  return (
    <p
      className={
        light
          ? "mb-6 flex items-center gap-3 rounded-2xl border border-ink/10 bg-paper px-4 py-3 text-sm text-ink"
          : "mb-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm"
      }
    >
      <CarFront aria-hidden className="size-4 shrink-0" />
      <span>
        For the <strong>{vehicleTitle(v)}</strong>
        {v.price ? ` · ${formatKES(v.price)}` : ""}
      </span>
    </p>
  );
}

export async function TradeInForm({ searchParams }: { searchParams: Search }) {
  const v = await linkedVehicle(searchParams);
  return (
    <div>
      {v && <LinkedBadge v={v} light />}
      <EnquiryForm
        kind="tradein"
        tone="light"
        subject="Trade-in request"
        fields={tradeInFields(v ? `${vehicleTitle(v)}${v.price ? ` (${formatKES(v.price)})` : ""}` : "")}
        context={v ? { vehicle: v.slug } : undefined}
        submitLabel="Request a trade-in valuation"
        photos
      />
    </div>
  );
}

export async function FinanceForm({ searchParams }: { searchParams: Search }) {
  const v = await linkedVehicle(searchParams);
  return (
    <div>
      {v && <LinkedBadge v={v} />}
      <EnquiryForm
        kind="finance"
        subject="Finance application"
        fields={financeFields(v ? vehicleTitle(v) : "", v?.price ? String(v.price) : "")}
        context={v ? { vehicle: v.slug } : undefined}
        submitLabel="Request a finance quote"
      />
    </div>
  );
}

/** Shown while the query string is read; mirrors the form's height so the page does not jump. */
export function FormSkeleton({ light, rows = 6 }: { light?: boolean; rows?: number }) {
  const bar = light ? "bg-ink/[0.06]" : "bg-white/[0.06]";
  return (
    <div aria-hidden className="grid animate-pulse gap-5 sm:grid-cols-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={i % 3 === 2 ? "sm:col-span-2" : ""}>
          <div className={`h-3 w-24 rounded ${bar}`} />
          <div className={`mt-3 h-12 rounded-xl ${bar}`} />
        </div>
      ))}
      <div className={`h-12 w-48 rounded-full ${bar}`} />
    </div>
  );
}
