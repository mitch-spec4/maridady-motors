import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ArrowLeftRight, ArrowUpRight, BookmarkCheck, CalendarCheck, Calculator, Check, ExternalLink, HandCoins, Phone, Ship } from "lucide-react";
import { SNAPSHOT_DATE } from "@/data/vehicles";
import { getPublicVehicle, getPublishedVehicles, getSimilarCards } from "@/lib/stock/queries";
import { isFeatured, isRepresentative, knownColour, stockIdOf, vehicleTitle } from "@/lib/stock/types";
import { siteUrl } from "@/lib/site";
import { formatKES, formatKm, formatNumber } from "@/lib/format";
import { VehicleGallery } from "@/components/vehicles/VehicleGallery";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ListedBy } from "@/components/vehicles/ListedBy";
import { getDealer } from "@/lib/dealers";
import { vehicleEnquiryFields } from "@/lib/forms/definitions";
import { Reveal } from "@/components/ui/Reveal";
import { Tag } from "@/components/ui/Notice";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { ShareButtons } from "@/components/vehicles/ShareButtons";
import { SaveButton } from "@/components/vehicles/SaveButton";
import { RecentTracker, RecentlyViewed } from "@/components/vehicles/RecentlyViewed";
import { VehicleStickyBar } from "@/components/vehicles/VehicleStickyBar";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbLd, vehicleLd } from "@/lib/seo";
import { Notice } from "@/components/ui/Notice";
import { formatDate } from "@/lib/format";
import { estimateMonthly } from "@/lib/finance";
import { telHref, whatsappLink } from "@/lib/contact";
import { getContact, getDeliveries, getSettings } from "@/lib/content";

export async function generateStaticParams() {
  // Do not read private, runtime-managed Blob storage during the build.
  // With Cache Components, this placeholder lets Next prepare the route while
  // connection() below defers vehicle lookup to the incoming request.
  return [{ slug: "__vehicle-runtime__" }];
}

export async function generateMetadata({ params }: PageProps<"/vehicles/[slug]">): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const v = await getPublicVehicle(slug);
  if (!v) return {};
  const title = vehicleTitle(v);
  return {
    title,
    description: `${title} — ${knownColour(v) ? `${knownColour(v)}, ` : ""}${v.transmission.toLowerCase()}, ${v.fuel.toLowerCase()}${
      v.price ? `, listed at ${formatKES(v.price)}` : ""
    }. Enquire with Maridady Motors, Ridgeways, Nairobi.`,
    ...(isRepresentative(v) ? {} : { openGraph: { images: [{ url: v.images[0] }] } }),
  };
}

export default async function VehiclePage({ params }: PageProps<"/vehicles/[slug]">) {
  await connection();
  const contact = await getContact();
  const { slug } = await params;
  const v = await getPublicVehicle(slug);
  if (!v) notFound();

  const title = vehicleTitle(v);
  const similar = await getSimilarCards(v.slug, 3);
  const dealer = v.source === "dealer" && v.ownerId ? await getDealer(v.ownerId) : null;
  const sold = v.status === "sold";
  const reserved = v.status === "reserved";
  const pageUrl = `${siteUrl}/vehicles/${v.slug}`;
  const specs: [string, string][] = [
    ["Year", String(v.year)],
    ["Mileage", v.mileage !== null ? formatKm(v.mileage) : "Not stated"],
    ["Transmission", v.transmission],
    ["Drive type", v.drive ?? "Not stated"],
    ["Fuel type", v.fuel],
    ["Body type", v.body],
    ["Engine size", v.engineCc ? `${formatNumber(v.engineCc)} cc` : "Not stated"],
    ["Colour", v.colour || "Not stated"],
    ["Seats", v.seats ? String(v.seats) : "Not stated"],
    ["Condition", v.condition],
    ["Duty", v.duty ?? "Not stated"],
    ["Interior", v.interior ?? "Not stated"],
    ...(v.location ? ([["Location", v.location]] as [string, string][]) : []),
    ["Listed by", v.source === "maridady" ? (v.sourceUrl ? "Maridady Motors (imported listing)" : "Maridady Motors") : v.source === "dealer" ? (dealer?.company ?? "Dealer") : "Private seller"],
  ];
  const stockId = stockIdOf(v);
  const waMessage = [
    `Hello Maridady Motors, I'm interested in the ${title}${knownColour(v) ? ` (${knownColour(v)})` : ""}`,
    v.price !== null ? ` listed at ${formatKES(v.price)}` : "",
    stockId ? `, stock ID ${stockId}` : "",
    `. ${pageUrl}\nIs it still available?`,
  ].join("");
  const estimate = (await getSettings()).estimate;
  const monthly = v.price ? estimateMonthly(v.price, estimate) : null;
  const financeHref = `/car-loan-calculator?vehicle=${encodeURIComponent(v.slug)}#apply`;
  const tradeInHref = `/trade-in?vehicle=${encodeURIComponent(v.slug)}#trade-in-form`;
  const q = `vehicle=${encodeURIComponent(v.slug)}`;
  const actions = [
    { label: "Make an offer", href: `/make-an-offer?${q}#form`, icon: HandCoins },
    { label: "Book a viewing", href: `/book-appointment?${q}#form`, icon: CalendarCheck },
    { label: "Apply for finance", href: financeHref, icon: Calculator },
    { label: "Trade in your car", href: tradeInHref, icon: ArrowLeftRight },
    ...(reserved ? [] : [{ label: "Reserve this car", href: `/reserve?${q}#form`, icon: BookmarkCheck }]),
    { label: "Import one like it", href: "/import-on-behalf#import-enquiry", icon: Ship },
  ];

  return (
    <>
      <JsonLd data={vehicleLd(v)} />
      <JsonLd data={breadcrumbLd([["Home", "/"], ["Vehicles", "/vehicles"], [title, `/vehicles/${v.slug}`]])} />
      <div className="container-luxe pt-32 sm:pt-36 lg:pt-40">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-4 text-xs text-silver">
          <Link href="/vehicles" className="inline-flex items-center gap-2 hover:text-white">
            <ArrowLeft aria-hidden className="size-3.5" /> All vehicles
          </Link>
          <span aria-hidden className="text-mist">/</span>
          <span aria-current="page" className="text-white">
            {title}
          </span>
        </nav>
      </div>

      <section className="container-luxe grid gap-12 py-10 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
        <div>
          <VehicleGallery images={v.images} name={title} credits={isRepresentative(v) || v.demo ? (v.photoCredits ?? (v.photoCredit && [v.photoCredit])) : undefined} demo={v.demo} />
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          {sold && (
            <Notice title="This vehicle has been sold" className="mb-6">
              It is no longer available. See similar vehicles below or ask the team to source a match.
            </Notice>
          )}
          {reserved && (
            <Notice title="This vehicle is reserved" className="mb-6">
              A buyer has reserved it. You can still enquire in case the sale does not go through, or ask the team about similar vehicles.
            </Notice>
          )}
          <div className="flex flex-wrap gap-2">
            {reserved && <Tag className="border-amber-300 text-amber-200">Reserved</Tag>}
            {isFeatured(v) && <Tag className="border-white text-white">Featured</Tag>}
            {v.source !== "maridady" && <Tag className="border-white text-white">{v.source === "dealer" ? "Dealer listing" : "Private seller"}</Tag>}
            <Tag>{v.condition}</Tag>
            {v.duty && <Tag>{v.duty}</Tag>}
            {v.importOffer && <Tag className="border-white text-white">Import on behalf offer</Tag>}
          </div>
          <p className="eyebrow mt-6 text-mist">
            {v.year} · {v.make}
            {stockId && <span className="ml-3 text-silver">· Stock {stockId}</span>}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">{v.model}</h1>

          <div className="mt-8 border-y border-white/10 py-6">
            <p className="text-xs text-mist">{v.importOffer ? "Total landing cost (as listed)" : "Listed price"}</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight">
              {v.price !== null ? formatKES(v.price) : "Price on request"}
              {v.negotiable && v.price !== null && <span className="ml-3 align-middle text-sm font-semibold text-brand-orange-light">Negotiable</span>}
            </p>
            {v.previousPrice && (
              <p className="mt-2 text-sm text-mist">
                Previously <span className="line-through">{formatKES(v.previousPrice)}</span>
              </p>
            )}
            {monthly && !sold && (
              <p className="mt-3 text-sm text-silver">
                Or about <span className="font-semibold text-white">{formatKES(Math.round(monthly / 100) * 100)}/month</span>{" "}
                <span className="text-mist">
                  with a {estimate.depositPercent}% deposit over {estimate.months} months at {estimate.rate}% p.a. (illustrative)
                </span>
              </p>
            )}
            <p className="mt-4 text-xs leading-relaxed text-mist">
              {v.source !== "maridady"
                ? "Price and details were supplied by the seller and checked before publishing. Confirm everything before you buy."
                : v.sourceUrl
                  ? `As listed on maridadymotors.com on ${formatDate(SNAPSHOT_DATE)}. Confirm the current price and availability with Maridady Motors.`
                  : "Confirm the current price and availability with Maridady Motors."}
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
            <QuickSpec label="Mileage" value={v.mileage !== null ? formatKm(v.mileage) : "—"} />
            <QuickSpec label="Gearbox" value={v.transmission} />
            <QuickSpec label="Fuel" value={v.fuel} />
          </dl>

          {!sold && (
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <a
                href={whatsappLink(contact, waMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-orange px-6 py-4 text-sm font-semibold text-[#fff] transition-colors hover:bg-brand-orange-light"
              >
                <WhatsAppIcon className="size-4" /> Enquire on WhatsApp
              </a>
              <a
                href={telHref(contact.phone)}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-white/20 px-6 py-4 text-sm font-semibold transition-colors hover:border-white"
              >
                <Phone aria-hidden className="size-4" /> {contact.phone}
              </a>
            </div>
          )}
          {!sold && (
            <ul className="mt-4 grid gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 text-sm sm:grid-cols-2">
              {actions.map((a) => (
                <li key={a.label} className="bg-ink">
                  <Link href={a.href} className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-white/[0.04]">
                    <a.icon aria-hidden className="size-4 text-brand-orange-light" />
                    <span className="font-semibold">{a.label}</span>
                    <ArrowUpRight aria-hidden className="ml-auto size-4 text-mist transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!sold && (
            <a
              href="#enquire"
              className="mt-4 inline-flex text-sm font-semibold text-silver underline-offset-4 hover:text-white hover:underline"
            >
              Or send a quick enquiry
            </a>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <ShareButtons url={pageUrl} title={title} />
            <div className="flex flex-wrap gap-2">
              <SaveButton slug={v.slug} title={title} variant="detail" />
            </div>
          </div>
        </div>
      </section>

      <section className="container-luxe grid gap-14 py-16 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
        <div className="space-y-16">
          <Reveal>
            <h2 className="font-display text-4xl">Overview</h2>
            <div className="mt-6 space-y-4 leading-relaxed text-silver">
              <p>
                {v.year} {v.make} {v.model}{knownColour(v) ? ` in ${knownColour(v)!.toLowerCase()}` : ""}, with a{" "}
                {v.engineCc ? `${formatNumber(v.engineCc)} cc ` : ""}
                {v.fuel.toLowerCase()} engine and {v.transmission.toLowerCase()} transmission.
                {v.seats ? ` It seats ${v.seats}.` : ""} The vehicle is listed as {v.condition.toLowerCase()}
                {v.duty ? ` and ${v.duty.toLowerCase()}` : ""}.
              </p>
            </div>
            {v.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-silver">{v.description}</p>}
            {v.notes.length > 0 && (
              <figure className="mt-8 rounded-lg border border-white/10 bg-charcoal p-6">
                <figcaption className="eyebrow text-mist">{v.source !== "maridady" ? "Seller notes" : v.sourceUrl ? "Listing notes from maridadymotors.com" : "Notes"}</figcaption>
                <div className="mt-4 space-y-1.5 text-sm leading-relaxed text-silver">
                  {v.notes.map((n, i) => (
                    <p key={i}>{n}</p>
                  ))}
                </div>
              </figure>
            )}
          </Reveal>

          <Reveal>
            <h2 className="font-display text-4xl">Specifications</h2>
            <dl className="mt-6 grid border-t border-white/10 sm:grid-cols-2 sm:gap-x-10">
              {specs.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-6 border-b border-white/10 py-4 text-sm">
                  <dt className="text-mist">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          {v.features.length > 0 && (
            <Reveal>
              <h2 className="font-display text-4xl">Features</h2>
              <ul className="mt-6 grid gap-x-8 gap-y-3 text-sm text-silver sm:grid-cols-2 lg:grid-cols-3">
                {v.features.map((f) => (
                  <li key={f}>
                    <Link href={`/vehicles?feature=${encodeURIComponent(f)}`} className="flex items-center gap-3 hover:text-white hover:underline" title={`Show all cars with ${f}`}>
                      <Check aria-hidden className="size-4 shrink-0 text-white" /> {f}
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          {v.sourceUrl && (
            <a
              href={v.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-mist hover:text-white"
            >
              View the original listing on maridadymotors.com <ExternalLink aria-hidden className="size-3.5" />
            </a>
          )}
        </div>

        {!sold && (
        <aside id="enquire" className="scroll-mt-28">
          <div className="rounded-lg border border-white/10 bg-charcoal p-6 sm:p-8 lg:sticky lg:top-28">
            <ListedBy dealer={dealer} source={v.source} title={title} />
            <h2 className="font-display text-3xl">Enquire about this vehicle</h2>
            <p className="mt-2 text-sm text-mist">{title}</p>
            <EnquiryForm
              kind="vehicle"
              context={{ vehicle: v.slug }}
              className="mt-6"
              subject={`Enquiry: ${title} (${pageUrl})`}
              fields={vehicleEnquiryFields(title)}
              submitLabel="Send enquiry"
            />
          </div>
        </aside>
        )}
      </section>

      <section className="border-t hairline bg-charcoal py-20 sm:py-28" aria-labelledby="similar-heading">
        <div className="container-luxe">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="similar-heading" className="font-display text-4xl sm:text-5xl">
              Similar vehicles
            </h2>
            <Link href={`/vehicles?body=${encodeURIComponent(v.body)}`} className="text-sm font-semibold text-silver hover:text-white">
              More {v.body === "SUV" ? "SUVs" : `${v.body.toLowerCase()}s`} →
            </Link>
          </div>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((s) => (
              <li key={s.slug}>
                <VehicleCard vehicle={s} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <LatestDeliveries />
      <RecentTracker slug={v.slug} />
      <div className="pt-20">
        <RecentlyViewed exclude={v.slug} />
      </div>
      {!sold && (
        <VehicleStickyBar slug={v.slug} title={title} priceLabel={v.price !== null ? formatKES(v.price) : "Price on request"} whatsappHref={whatsappLink(contact, waMessage)} />
      )}
    </>
  );
}

function QuickSpec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 p-3">
      <dt className="text-[0.6875rem] text-mist">{label}</dt>
      <dd className="mt-1 truncate font-semibold">{value}</dd>
    </div>
  );
}

/** The original car pages end with a carousel of recent handovers. */
async function LatestDeliveries() {
  const items = (await getDeliveries()).slice(0, 8);
  if (!items.length) return null;
  return (
    <section aria-labelledby="deliveries-heading" className="container-luxe pt-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 id="deliveries-heading" className="font-display text-4xl sm:text-5xl">Latest deliveries</h2>
        <Link href="/reviews" className="text-sm font-semibold text-silver hover:text-white">Client reviews →</Link>
      </div>
      <ul className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:thin]">
        {items.map((d) => (
          <li key={d.id} className="w-60 shrink-0 snap-start">
            <figure>
              <div className="relative aspect-square overflow-hidden rounded-lg bg-carbon">
                <Image src={d.image} alt={`${d.title}: a Maridady Motors client at the handover`} fill sizes="15rem" className="object-cover" />
              </div>
              <figcaption className="mt-3 text-sm font-semibold">{d.title}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
