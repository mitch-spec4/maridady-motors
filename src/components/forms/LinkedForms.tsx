import Link from "next/link";
import { CarFront } from "lucide-react";
import { getPublicVehicle } from "@/lib/stock/queries";
import { vehicleTitle, type Vehicle } from "@/lib/stock/types";
import { appointmentFields, appointmentTopics, financeFields, offerFields, reservationFields, tradeInFields } from "@/lib/forms/definitions";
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

export async function AppointmentForm({ searchParams }: { searchParams: Search }) {
  const v = await linkedVehicle(searchParams);
  const raw = (await searchParams).topic;
  const topic = typeof raw === "string" && appointmentTopics.includes(raw) ? raw : v ? "Viewing or test drive" : "";
  const fields = appointmentFields(topic).map((f) =>
    f.name === "notes" && v ? { ...f, defaultValue: `I'd like to see the ${vehicleTitle(v)}.` } : f,
  );
  return (
    <div>
      {v && <LinkedBadge v={v} light />}
      <EnquiryForm kind="appointment" tone="light" subject="Appointment booking" fields={fields} context={v ? { vehicle: v.slug } : undefined} submitLabel="Book appointment" />
    </div>
  );
}

function ChooseCar({ action }: { action: string }) {
  return (
    <div className="rounded-[1.25rem] border border-ink/10 bg-paper p-8">
      <CarFront aria-hidden className="size-6" />
      <p className="mt-4 font-display text-3xl">Choose a car first</p>
      <p className="mt-2 text-sm text-graphite">Open the car you are interested in and use &ldquo;{action}&rdquo; on its page.</p>
      <Link href="/vehicles" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">
        Browse vehicles
      </Link>
    </div>
  );
}

export async function OfferForm({ searchParams }: { searchParams: Search }) {
  const v = await linkedVehicle(searchParams);
  if (!v) return <ChooseCar action="Make an offer" />;
  return (
    <div>
      <LinkedBadge v={v} light />
      <EnquiryForm kind="offer" tone="light" subject={`Offer: ${vehicleTitle(v)}`} fields={offerFields(vehicleTitle(v))} context={{ vehicle: v.slug }} submitLabel="Send my offer" />
    </div>
  );
}

export async function ReservationForm({ searchParams }: { searchParams: Search }) {
  const v = await linkedVehicle(searchParams);
  if (!v) return <ChooseCar action="Reserve this car" />;
  return (
    <div>
      <LinkedBadge v={v} light />
      <EnquiryForm kind="reservation" tone="light" subject={`Reservation: ${vehicleTitle(v)}`} fields={reservationFields} context={{ vehicle: v.slug }} submitLabel="Request reservation" />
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
