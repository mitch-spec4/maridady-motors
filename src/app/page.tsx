import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Banknote, Globe2, Handshake, MapPin, Search, ShieldCheck, Timer } from "lucide-react";
import { bodyTypes, priceRanges, scenes } from "@/data/vehicles";
import { getFeaturedCards, getPublishedCards, getRecentCards } from "@/lib/stock/queries";
import { getAllPosts } from "@/lib/blog";
import { JsonLd } from "@/components/seo/JsonLd";
import { dealerLd, websiteLd } from "@/lib/seo";
import { business, whatsappUrl } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { HeroMedia } from "@/components/ui/HeroMedia";
import { OpenEnquiry } from "@/components/enquiry/OpenEnquiry";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { PostCard } from "@/components/blog/PostCard";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export default async function HomePage() {
  const [featured, recent, all] = await Promise.all([getFeaturedCards(6), getRecentCards(4), getPublishedCards()]);
  const makes = [...new Set(all.map((v) => v.make))].sort();
  const makeCounts = makes.map((m) => ({ make: m, count: all.filter((v) => v.make === m).length })).sort((a, b) => b.count - a.count || a.make.localeCompare(b.make));
  const latest = (await getAllPosts()).slice(0, 3);

  const dealer = dealerLd();
  return (
    <>
      <JsonLd data={websiteLd()} />
      {dealer && <JsonLd data={dealer} />}
      {/* HERO */}
      <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden">
        <HeroMedia src={scenes.hero} alt="Maridady Motors clients at the showroom" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/20 to-ink/60" />

        <div className="container-luxe pb-14 pt-40 sm:pb-20">
          <p className="rise eyebrow flex items-center gap-3 text-silver">
            <span aria-hidden className="h-px w-8 bg-current" /> Ridgeways · Nairobi
          </p>
          <div className="slide" style={{ "--d": "0.1s" } as React.CSSProperties}>
            <h1 className="mt-7 max-w-4xl font-display text-[3.25rem] leading-[0.98] tracking-tight text-balance sm:text-7xl lg:text-[6.5rem]">
              You deserve <em className="text-silver">the best.</em>
            </h1>
          </div>
          <div className="rise" style={{ "--d": "0.2s" } as React.CSSProperties}>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-silver sm:text-lg">
              Quality vehicles for sale in Nairobi, importation on your behalf from Japan, flexible financing and a
              trusted way to sell your car.
            </p>
          </div>
          <div className="rise mt-10 flex flex-wrap gap-3" style={{ "--d": "0.3s" } as React.CSSProperties}>
            <ButtonLink href="/vehicles">Browse vehicles</ButtonLink>
            <ButtonLink href="/import-on-behalf" variant="outline">
              Import on behalf
            </ButtonLink>
          </div>

          {/* Quick search — a plain GET form so it works before JavaScript loads. */}
          <div className="rise" style={{ "--d": "0.4s" } as React.CSSProperties}>
            <form
              action="/vehicles"
              role="search"
              aria-label="Quick vehicle search"
              className="mt-14 grid gap-2 rounded-[1.25rem] border border-white/15 bg-ink/70 p-2 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]"
            >
              <QuickSelect name="make" label="Make" placeholder="Any make" options={makes.map((m) => [m, m])} />
              <QuickSelect
                name="body"
                label="Body style"
                placeholder="Any body style"
                options={bodyTypes.map((b) => [b.value, b.label])}
              />
              <QuickSelect
                name="price"
                label="Price"
                placeholder="Any price"
                options={priceRanges.map((p) => [p.value, p.label])}
              />
              <button
                type="submit"
                className="flex h-16 items-center justify-center gap-2 rounded-xl bg-brand-orange px-8 text-sm font-semibold text-ink transition-colors hover:bg-brand-orange-light"
              >
                <Search aria-hidden className="size-4" /> Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* FEATURED */}
      {featured.length > 0 && (
      <section className="py-24 sm:py-32 cv-auto" aria-labelledby="featured-heading">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Featured vehicles"
            title={<span id="featured-heading">Flagship four-by-fours and executive SUVs</span>}
            intro="A selection of the highest-value vehicles from Maridady Motors' current listings."
            action={
              <ButtonLink href="/vehicles?sort=price-desc" variant="outline">
                View all vehicles
              </ButtonLink>
            }
          />
          <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v, i) => (
              <Reveal as="li" key={v.slug} delay={(i % 3) * 0.08}>
                <VehicleCard vehicle={v} />
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
      )}

      {/* CATEGORIES */}
      <section className="border-y hairline bg-charcoal py-24 sm:py-32 cv-auto" aria-labelledby="categories-heading">
        <div className="container-luxe">
          <SectionHeading eyebrow="Browse by category" title={<span id="categories-heading">Find your body style</span>} />
          <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {bodyTypes.map((b, i) => {
              const count = all.filter((v) => v.body === b.value).length;
              return (
                <Reveal
                  as="li"
                  key={b.value}
                  delay={i * 0.06}
                  className={i < 2 ? "lg:col-span-3" : "lg:col-span-2"}
                >
                  <Link
                    href={`/vehicles?body=${encodeURIComponent(b.value)}`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-carbon sm:aspect-[16/11]"
                  >
                    <Image
                      src={b.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-[1.2s] ease-luxe group-hover:scale-105"
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
                      <div>
                        <h3 className="font-display text-3xl">{b.label}</h3>
                        <p className="mt-1 text-sm text-silver">
                          {count} {count === 1 ? "listing" : "listings"} · {b.blurb}
                        </p>
                      </div>
                      <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/30 transition-all duration-500 group-hover:bg-white group-hover:text-ink">
                        <ArrowUpRight aria-hidden className="size-4" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* BROWSE BY MAKE */}
      {makeCounts.length > 0 && (
      <section className="py-24 sm:py-32 cv-auto" aria-labelledby="makes-heading">
        <div className="container-luxe">
          <SectionHeading eyebrow="Browse by make" title={<span id="makes-heading">Shop by manufacturer</span>} />
          <ul className="mt-14 grid border-t border-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {makeCounts.slice(0, 12).map((m, i) => (
              <Reveal as="li" key={m.make} delay={(i % 3) * 0.05} className="border-b border-white/10 sm:odd:border-r lg:border-r lg:[&:nth-child(3n)]:border-r-0">
                <Link href={`/vehicles?make=${encodeURIComponent(m.make)}`} className="group flex items-baseline justify-between gap-4 px-2 py-7 transition-colors hover:bg-white/[0.03] sm:px-8">
                  <span className="font-display text-4xl leading-none transition-transform duration-500 ease-luxe group-hover:translate-x-1 sm:text-5xl">{m.make}</span>
                  <span className="text-sm text-mist">
                    {m.count} {m.count === 1 ? "vehicle" : "vehicles"}
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
      )}

      {/* RECENTLY ADDED */}
      {recent.length > 0 && (
      <section className="py-24 sm:py-32 cv-auto" aria-labelledby="recent-heading">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Recently added"
            title={<span id="recent-heading">New to the listings</span>}
            action={
              <Link href="/vehicles" className="group inline-flex items-center gap-2 text-sm font-semibold">
                See all recent arrivals
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            }
          />
          <ul className="mt-14 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {recent.map((v, i) => (
              <Reveal as="li" key={v.slug} delay={i * 0.06}>
                <VehicleCard vehicle={v} sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 100vw" />
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
      )}

      {/* IMPORT ON BEHALF */}
      <section className="bg-white py-24 text-ink sm:py-32 cv-auto" aria-labelledby="import-heading">
        <div className="container-luxe grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] sm:aspect-[4/3] lg:aspect-[4/5]">
            <Image
              src={scenes.heroAlt}
              alt="Toyota Land Cruiser ZX listed by Maridady Motors as an import on behalf offer"
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </Reveal>
          <div>
            <SectionHeading
              tone="light"
              eyebrow="Import on behalf"
              title={<span id="import-heading">Your dream car, imported and delivered to your door</span>}
              intro="Choose from ready-for-import vehicles from suppliers in Japan—or send us the specification and we will search, import, clear and deliver it for you."
            />
            <ol className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 sm:grid-cols-2">
              {["Identify your dream car", "Request a quotation", "Arrange payment", "Shipping and delivery"].map((s, i) => (
                <li key={s} className="flex items-center gap-4 bg-white p-5">
                  <span className="font-display text-2xl text-graphite">0{i + 1}</span>
                  <span className="text-sm font-semibold">{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/import-on-behalf" variant="dark">
                How importation works
              </ButtonLink>
              <ButtonLink
                href="/import-on-behalf#import-enquiry"
                variant="outlineLight"
              >
                Request a quotation
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* SALE ON BEHALF */}
      <section className="relative isolate overflow-hidden py-28 sm:py-40 cv-auto" aria-labelledby="sale-heading">
        <Image src={scenes.landCruiserBeige} alt="" fill sizes="100vw" className="-z-20 object-cover opacity-40" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-l from-ink via-ink/80 to-ink/40" />
        <div className="container-luxe flex justify-end">
          <div className="max-w-xl">
            <SectionHeading
              eyebrow="Sale on behalf"
              title={<span id="sale-heading">Selling your car? Let us present it to serious buyers.</span>}
              intro="List your vehicle with Maridady Motors and we will handle enquiries and viewings on your behalf. Standard postings on the current Maridady website are advertised as free."
            />
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/sale-on-behalf">Sell your car</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* WHY MARIDADY */}
      <section className="border-y hairline bg-charcoal py-24 sm:py-32 cv-auto" aria-labelledby="why-heading">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Why Maridady"
            title={<span id="why-heading">A dealership built around the buyer</span>}
            intro="Maridady Motors imports and sells quality vehicles, imports on behalf of clients and sells on behalf of owners—with bank asset finance processed by partner banks together with the Maridady team."
          />
          <ul className="mt-16 grid gap-px overflow-hidden rounded-[1.25rem] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map((r, i) => (
              <Reveal as="li" key={r.title} delay={(i % 3) * 0.08} className="bg-charcoal p-8 sm:p-10">
                <r.icon aria-hidden className="size-6 text-silver" strokeWidth={1.5} />
                <h3 className="mt-8 font-display text-3xl">{r.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mist">{r.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* REQUEST A VEHICLE */}
      <section className="border-y hairline bg-charcoal py-20 sm:py-24 cv-auto" aria-labelledby="request-heading">
        <div className="container-luxe flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-3 text-mist">
              <span aria-hidden className="h-px w-8 bg-current" /> Can&apos;t find it?
            </p>
            <h2 id="request-heading" className="mt-5 font-display text-4xl leading-tight sm:text-5xl">
              Tell us the car you want. We&apos;ll search overseas for it.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <OpenEnquiry
              options={{ heading: "Tell us what you're looking for", message: "I'm looking for: \nBudget: \nPreferred year: " }}
              className="inline-flex items-center gap-3 rounded-full bg-brand-orange px-7 py-4 text-[0.8125rem] font-semibold text-ink transition-colors hover:bg-brand-orange-light"
            >
              Make an enquiry
            </OpenEnquiry>
            <OpenEnquiry options={{ tab: "callback" }} className="inline-flex items-center gap-3 rounded-full border border-white/25 px-7 py-4 text-[0.8125rem] font-semibold transition-colors hover:border-white">
              Request a call back
            </OpenEnquiry>
          </div>
        </div>
      </section>

      {/* PARTNERS */}
      <section className="py-24 sm:py-32 cv-auto" aria-labelledby="partners-heading">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-20">
          <div>
            <SectionHeading
              eyebrow="Dealers' corner"
              title={<span id="partners-heading">Partner with Maridady Motors</span>}
              intro="Dealers can become partners to post vehicles, gain visibility and be listed as importers on behalf of customers."
            />
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/partners">Partner benefits</ButtonLink>
              <ButtonLink href="/partners#register" variant="outline">
                Register as a dealer
              </ButtonLink>
            </div>
          </div>
          <Reveal>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {partnerTeasers.map((p) => (
                <li key={p} className="flex items-start gap-5 py-5">
                  <Handshake aria-hidden className="mt-1 size-4 shrink-0 text-mist" />
                  <p className="text-silver">{p}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* JOURNAL */}
      <section className="bg-white py-24 text-ink sm:py-32 cv-auto" aria-labelledby="journal-heading">
        <div className="container-luxe">
          <SectionHeading
            tone="light"
            eyebrow="The journal"
            title={<span id="journal-heading">Latest automotive articles</span>}
            intro="Guides on importation, bank asset finance and car care from the Maridady Motors blog."
            action={
              <ButtonLink
                href="/blog"
                variant="outlineLight"
              >
                All articles
              </ButtonLink>
            }
          />
          <ul className="mt-14 grid gap-10 md:grid-cols-3 md:gap-6">
            {latest.map((p, i) => (
              <Reveal as="li" key={p.slug} delay={i * 0.08}>
                <PostCard post={p} tone="light" />
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* CONTACT */}
      <section className="py-24 sm:py-32 cv-auto" aria-labelledby="contact-heading">
        <div className="container-luxe">
          <div className="grid gap-12 rounded-[1.5rem] border border-white/10 bg-charcoal p-8 sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:p-16">
            <SectionHeading
              eyebrow="Visit or get in touch"
              title={<span id="contact-heading">Speak with our sales team</span>}
              intro={
                <>
                  Visit our head office on Kiambu Road, Ridgeways, Nairobi.
                </>
              }
            />
            <Reveal className="flex flex-col justify-end gap-3">
              <a
                href={business.phoneHref}
                className="flex items-center justify-between rounded-2xl border border-white/10 px-6 py-5 transition-colors hover:border-white/40"
              >
                <span>
                  <span className="block text-xs text-mist">Call or WhatsApp</span>
                  <span className="mt-1 block text-lg font-semibold">{business.phoneDisplay}</span>
                </span>
                <ArrowUpRight aria-hidden className="size-5" />
              </a>
              <a
                href={`mailto:${business.email}`}
                className="flex items-center justify-between rounded-2xl border border-white/10 px-6 py-5 transition-colors hover:border-white/40"
              >
                <span>
                  <span className="block text-xs text-mist">Email</span>
                  <span className="mt-1 block text-lg font-semibold">{business.email}</span>
                </span>
                <ArrowUpRight aria-hidden className="size-5" />
              </a>
              <div className="mt-3 flex flex-wrap gap-3">
                <a
                  href={whatsappUrl("Hello Maridady Motors, I would like to make an enquiry.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-3.5 text-sm font-semibold text-ink hover:bg-brand-orange-light"
                >
                  <WhatsAppIcon className="size-4" /> WhatsApp us
                </a>
                <a
                  href={business.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-semibold hover:border-white"
                >
                  <MapPin aria-hidden className="size-4" /> Get directions
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}

const reasons = [
  {
    icon: Globe2,
    title: "International sourcing",
    body: "Ready-for-import vehicles from suppliers in Japan, or a search to your exact specification.",
  },
  {
    icon: Banknote,
    title: "Bank asset finance",
    body: "Up to 100% finance for employed applicants depending on net salary, and up to 80% for business people—subject to bank approval.",
  },
  {
    icon: ShieldCheck,
    title: "Duty-paid listings",
    body: "Foreign-used and locally-used cars, inspected and ready to drive away.",
  },
  {
    icon: Timer,
    title: "Faster buying & selling",
    body: "A straightforward way to buy, or to sell on behalf, with a team focused on responsive customer service.",
  },
  {
    icon: Handshake,
    title: "Sale on behalf",
    body: "Owners can list their vehicle with Maridady and let the team present it to buyers.",
  },
  {
    icon: MapPin,
    title: "Central Nairobi location",
    body: "Head office on Kiambu Road, Ridgeways, Nairobi.",
  },
];

const partnerTeasers = [
  "Unlimited posting of cars on the website for 6 months",
  "Free banner advert, website link and company logo on postings for 3 months",
  "Free mentions in the weekly Friday newsletter for 3 months",
  "Listing as an importer on behalf of customers (Kenyan dealers)",
];

function QuickSelect({
  name,
  label,
  placeholder,
  options,
}: {
  name: string;
  label: string;
  placeholder: string;
  options: [string, string][];
}) {
  return (
    <label className="relative flex h-16 flex-col justify-center rounded-xl bg-white/[0.04] px-4 transition-colors focus-within:bg-white/[0.08] hover:bg-white/[0.07]">
      <span className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-mist">{label}</span>
      <select name={name} defaultValue="" className="w-full appearance-none bg-transparent text-sm font-semibold text-white focus:outline-none [&>option]:text-ink">
        <option value="">{placeholder}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

