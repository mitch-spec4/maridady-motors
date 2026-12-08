import Link from "next/link";
import { ArrowUpRight, Fuel, Gauge, Settings2 } from "lucide-react";
import { knownColour, vehicleTitle, type VehicleCardData } from "@/lib/stock/types";
import { formatKES, formatKm, cn } from "@/lib/format";
import { CardMedia } from "./CardMedia";
import { SaveButton } from "./SaveButton";

type Props = {
  vehicle: VehicleCardData;
  priority?: boolean;
  tone?: "dark" | "light";
  sizes?: string;
};

export function VehicleCard({
  vehicle: v,
  priority,
  tone = "dark",
  sizes = "(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw",
}: Props) {
  const light = tone === "light";
  const name = vehicleTitle(v);
  return (
    <article
      className={cn(
        "group @container relative flex h-full flex-col overflow-hidden rounded-lg border transition-colors duration-200",
        light ? "border-ink/10 bg-white hover:border-ink/25" : "border-white/10 bg-charcoal hover:border-white/25",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-carbon">
        <CardMedia src={v.image} src2={v.image2} alt={v.representative ? `Representative photo of a ${v.make} ${v.model}` : knownColour(v) ? `${name} in ${knownColour(v)!.toLowerCase()}` : name} priority={priority} sizes={sizes} />
        <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
          <SaveButton slug={v.slug} title={name} />
        </div>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        <div className="absolute left-4 top-4 flex max-w-[calc(100%-4.5rem)] flex-wrap gap-2">
          {v.status === "sold" && (
            <span className="rounded-md bg-white px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-ink">Sold</span>
          )}
          {v.status === "reserved" && (
            <span className="rounded-md bg-amber-300 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-ink">Reserved</span>
          )}
          {v.featured && (
            <span className="rounded-md bg-white px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-ink">Featured</span>
          )}
          <span className="on-photo rounded-md bg-black/60 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
            {v.condition}
          </span>
          {v.source !== "maridady" && (
            <span className="on-photo rounded-md bg-black/60 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
              {v.source === "dealer" ? "Dealer" : "Private seller"}
            </span>
          )}
          {v.importOffer && (
            <span className="rounded-md bg-white px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-ink">
              Import offer
            </span>
          )}
        </div>
        <span className="absolute bottom-4 left-4 text-xs font-medium text-white/90">{v.year}</span>
        {v.representative && (
          <span className="on-photo absolute bottom-3.5 right-3 rounded-md bg-black/65 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur">
            Representative photo
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className={cn("eyebrow", light ? "text-graphite" : "text-mist")}>
          {v.make}
          {v.stockId && <span className="ml-2 tracking-[0.12em] opacity-80">· {v.stockId}</span>}
        </p>
        <h3 className="mt-2 font-display text-[1.75rem] leading-tight">
          <Link href={`/vehicles/${v.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {v.model}
          </Link>
        </h3>

        <dl
          className={cn(
            "mt-5 grid grid-cols-3 gap-2 border-y py-4 text-xs",
            light ? "border-ink/10 text-graphite" : "border-white/10 text-silver",
          )}
        >
          <Spec icon={<Gauge aria-hidden className="size-3.5" />} label="Mileage" value={v.mileage !== null ? formatKm(v.mileage) : "Mileage n/a"} />
          <Spec icon={<Settings2 aria-hidden className="size-3.5" />} label="Transmission" value={v.transmission} />
          <Spec icon={<Fuel aria-hidden className="size-3.5" />} label="Fuel" value={v.fuel} />
        </dl>

        <div className="mt-auto flex items-end justify-between gap-4 pt-5">
          <div>
            <p className={cn("text-[0.6875rem]", light ? "text-graphite" : "text-mist")}>
              {v.importOffer ? "Total landing cost" : "Listed price"}
              {v.previousPrice && (
                <span className="ml-2 whitespace-nowrap line-through">{formatKES(v.previousPrice)}</span>
              )}
            </p>
            <p className="mt-1 whitespace-nowrap text-lg font-semibold tracking-tight">
              {v.price !== null ? formatKES(v.price) : "Price on request"}
            </p>
          </div>
          <span
            aria-hidden
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border p-2.5 text-xs font-semibold transition-all duration-200 @[19rem]:px-4 @[19rem]:py-2",
              light
                ? "border-ink/15 group-hover:bg-ink group-hover:text-white"
                : "border-white/20 group-hover:bg-white group-hover:text-ink",
            )}
          >
            <span className="hidden @[19rem]:inline">View details</span>
            <ArrowUpRight className="size-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
}

function Spec({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="sr-only">{label}</dt>
      <dd className="flex items-center gap-1.5 truncate">
        <span className="hidden shrink-0 @[19rem]:inline-flex">{icon}</span>
        <span className="truncate">{value}</span>
      </dd>
    </div>
  );
}
