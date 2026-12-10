import Image from "next/image";
import { PopularCars } from "@/components/vehicles/PopularCars";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, ArrowUpRight, Banknote, Globe2, Handshake, KeyRound, MapPin, Quote, Search, Star } from "lucide-react";
import { bodyTypes, priceRanges, scenes } from "@/data/vehicles";
import { getFeaturedCards, getPublishedCards, getRecentCards } from "@/lib/stock/queries";
import { getAllPosts } from "@/lib/blog";
import { JsonLd } from "@/components/seo/JsonLd";
import { dealerLd, websiteLd } from "@/lib/seo";

import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { HeroMedia } from "@/components/ui/HeroMedia";
import { OpenEnquiry } from "@/components/enquiry/OpenEnquiry";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { PostCard } from "@/components/blog/PostCard";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getApprovedReviews } from "@/lib/reviews";
import { PLACEHOLDER_IMAGE } from "@/lib/stock/validate";
import { formatDate } from "@/lib/format";
import { telHref, whatsappLink } from "@/lib/contact";
import { getContact, getDeliveries, getSettings, getTestimonials } from "@/lib/content";

export default async function HomePage() {
  const contact = await getContact();
  const [featured, recent, all] = await Promise.all([getFeaturedCards(6), getRecentCards(4), getPublishedCards()]);
  const makes = [...new Set(all.map((v) => v.make))].sort();
  const makeCounts = makes.map((m) => ({ make: m, count: all.filter((v) => v.make === m).length })).sort((a, b) => b.count - a.count || a.make.localeCompare(b.make));
  const models = [...all.reduce((m, v) => m.set(`${v.make} ${v.model}`, (m.get(`${v.make} ${v.model}`) ?? 0) + 1), new Map<string, number>())].sort((a, b) => a[0].localeCompare(b[0]));
  const latest = (await getAllPosts()).slice(0, 3);
  const reviews = (await getApprovedReviews().catch(() => [])).filter((r) => r.rating >= 4).slice(0, 3);
  // Each body style shows a photo from current stock when there is one, otherwise its fallback photo or a type-only tile.
  const categories = bodyTypes
    .map((b) => {
      const inBody = all.filter((v) => v.body === b.value);
      const photo = inBody.find((v) => v.image && v.image !== PLACEHOLDER_IMAGE)?.image ?? b.image;
      return { ...b, count: inBody.length, photo };
    })
    .filter((b) => b.count > 0);
  // Short testimonials in the customers' own words, from the current Maridady website.
  const [testimonials, deliveries] = await Promise.all([getTestimonials(), getDeliveries()]);
  const quotes = testimonials.filter((t) => t.client && t.text.length > 120 && t.text.length < 400).slice(0, 3);
  // Staff edit the other figures in Admin → Site content; the stock count is always live.
  const [first, second, ...rest] = (await getSettings()).figures;
  const stats = [
    first,
    second,
    { value: String(all.length), label: all.length === 1 ? "Vehicle in stock now" : "Vehicles in stock now" },
    ...rest,
  ].filter(Boolean);

  const dealer = dealerLd(contact);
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
              Quality vehicles for sale in Nairobi, importation on your behalf from Japan, flexible financing,
              trade-ins and a trusted way to sell your car.
            </p>
          </div>
          <div className="rise mt-10 flex flex-wrap gap-3" style={{ "--d": "0.3s" } as React.CSSProperties}>
            <ButtonLink href="/vehicles">Browse vehicles</ButtonLink>
            <ButtonLink href="/import-on-behalf" variant="outline">
              Import on behalf
            </ButtonLink>
          </div>
          {all.length > 0 && (
            <p className="rise mt-6 flex items-center gap-2 text-sm text-silver" style={{ "--d": "0.35s" } as React.CSSProperties}>
              <span aria-hidden className="relative flex size-2">
                <span className="relative inline-flex size-2 rounded-full bg-brand-green" />
              </span>
              {all.length} vehicles available · {makes.length} makes · duty-paid stock in Nairobi
            </p>
          )}

          {/* Quick search — a plain GET form so it works before JavaScript loads. */}
          <div className="rise" style={{ "--d": "0.4s" } as React.CSSProperties}>
            <form
              action="/vehicles"
              role="search"
              aria-label="Quick vehicle search"
              className="mt-14 grid gap-2 rounded-lg border border-white/15 bg-ink/70 p-2 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]"
            >
              <label className="relative flex h-16 flex-col justify-center rounded-md bg-white/[0.04] px-4 transition-colors focus-within:bg-white/[0.08] hover:bg-white/[0.07] sm:col-span-2 lg:col-span-1">
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-mist">Search {all.length} listed cars</span>
                <input name="q" list="listed-cars" placeholder="e.g. Toyota Harrier" autoComplete="off" className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-silver/70 focus:outline-none" />
                <datalist id="listed-cars">
                  {models.map(([name, n]) => (
                    <option key={name} value={name}>{`${n} listed`}</option>
                  ))}
                </datalist>
              </label>
              <QuickSelect name="make" label="Make" placeholder="Any make" options={makeCounts.map(({ make, count }) => [make, `${make} (${count})`])} />
              <QuickSelect
                name="body"
                label="Body style"
                placeholder="Any body style"
                options={bodyTypes.map((b) => [b, all.filter((v) => v.body === b.value).length] as const).filter(([, n]) => n > 0).map(([b, n]) => [b.value, `${b.label} (${n})`])}
              />
              <QuickSelect
                name="price"
                label="Price"
                placeholder="Any price"
                options={priceRanges.map((p) => [p.value, p.label])}
              />
              <button
                type="submit"
                className="flex h-16 items-center justify-center gap-2 rounded-md bg-brand-orange px-8 text-sm font-semibold text-[#fff] transition-colors hover:bg-brand-orange-light"
              >
                <Search aria-hidden className="size-4" /> Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="border-b hairline py-24 sm:py-32" aria-labelledby="intro-heading">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-24">
          <div>
            <p className="eyebrow flex items-center gap-3 text-mist">
              <span aria-hidden className="h-px w-8 bg-current" /> The home of great SUVs
            </p>
            <h2 id="intro-heading" className="mt-6 font-display text-4xl leading-[1.05] tracking-tight text-balance sm:text-6xl">
              A Nairobi dealership built on <em className="text-silver">trusting the process.</em>
            </h2>
          </div>
          <div className="space-y-5 leading-relaxed text-silver">
            <p>
              Maridady comes from the Swahili word for beautiful. What began with a student creating car adverts became a
              full-time dealership in 2012, and has since imported and delivered more than 5,000 cars to Kenyan drivers.
            </p>
            <p>
              From our head office on Kiambu Road, Ridgeways, we sell duty-paid cars, import to your specification,
              arrange bank finance and handle trade-ins and sales on behalf of owners.
            </p>
            <Link href="/about" className="group inline-flex items-center gap-2 pt-2 text-sm font-semibold text-white">
              Our story
              <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
        <div className="container-luxe">
          <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 lg:grid-cols-4">
            {stats.map((st, i) => (
              <Reveal key={st.label} delay={i * 0.05} className="bg-ink p-6 sm:p-8">
                <dt className="sr-only">{st.label}</dt>
                <dd>
                  <span className="block font-display text-4xl tracking-tight sm:text-5xl">{st.value}</span>
                  <span className="mt-2 block text-xs text-mist sm:text-sm">{st.label}</span>
                </dd>
              </Reveal>
            ))}
          </dl>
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

      {/* SERVICES */}
      <section className="py-24 sm:py-32 cv-auto" aria-labelledby="services-heading">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="What we do"
            title={<span id="services-heading">Every route to your next car</span>}
            intro="Buy from stock, import to order, finance it, trade in your current car, or let us sell it for you. One team handles it end to end."
          />
          <ul className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {services.map((sv, i) => (
              <Reveal as="li" key={sv.href} delay={i * 0.06}>
                <Link
                  href={sv.href}
                  className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-white/10 bg-charcoal p-7 transition-colors duration-200 hover:border-white/30 sm:p-8"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-full border border-white/15 text-brand-orange-light">
                      <sv.icon aria-hidden className="size-5" strokeWidth={1.5} />
                    </span>
                    <span className="font-display text-2xl text-mist">0{i + 1}</span>
                  </div>
                  <h3 className="mt-10 font-display text-3xl">{sv.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-mist">{sv.body}</p>
                  <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold">
                    {sv.cta}
                    <ArrowUpRight aria-hidden className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-mist">Also from Maridady:</span>
            {moreServices.map((m) => (
              <Link key={m.href} href={m.href} className="rounded-md border border-white/15 px-4 py-2 text-silver transition-colors hover:border-white hover:text-white">
                {m.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="border-y hairline bg-charcoal py-24 sm:py-32 cv-auto" aria-labelledby="categories-heading">
        <div className="container-luxe">
          <SectionHeading eyebrow="Browse by category" title={<span id="categories-heading">Find your body style</span>} />
          <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {categories.map((b, i) => {
              const count = b.count;
              return (
                <Reveal
                  as="li"
                  key={b.value}
                  delay={i * 0.06}
                  className={categories.length % 3 === 2 && i < 2 ? "lg:col-span-3" : "lg:col-span-2"}
                >
                  <Link
                    href={`/vehicles?body=${encodeURIComponent(b.value)}`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-lg bg-carbon sm:aspect-[16/11]"
                  >
                    {b.photo ? (
                      <Image
                        src={b.photo}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <div aria-hidden className="on-photo absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,rgb(178_29_59/0.45),transparent_60%),linear-gradient(160deg,#2a2a2a,#141414)]">
                        <span className="absolute -right-2 top-2 font-display text-[7rem] leading-none text-white/[0.06] sm:text-[9rem]">{count}</span>
                      </div>
                    )}
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="on-photo absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white">
                      <div>
                        <h3 className="font-display text-3xl">{b.label}</h3>
                        <p className="mt-1 text-sm text-silver">
                          {count} {count === 1 ? "listing" : "listings"} · {b.blurb}
                        </p>
                      </div>
                      <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/30 transition-all duration-200 group-hover:bg-white group-hover:text-ink">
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
                  <span className="font-display text-4xl leading-none transition-transform duration-300 group-hover:translate-x-1 sm:text-5xl">{m.make}</span>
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

      <PopularCars />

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
          <Reveal className="relative aspect-[4/5] overflow-hidden rounded-lg sm:aspect-[4/3] lg:aspect-[4/5]">
            <Image
              src={scenes.heroAlt}
              alt="A Maridady Motors client receiving the keys to an imported Honda"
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
            <ol className="mt-10 grid gap-px overflow-hidden rounded-lg border border-ink/10 bg-ink/10 sm:grid-cols-2">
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
              eyebrow="Sell or trade in"
              title={<span id="sale-heading">Ready to move on from your current car?</span>}
              intro="Trade it in and put its value towards your next car, or list it with Maridady Motors and we will handle enquiries and viewings on your behalf."
            />
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/trade-in">Get a trade-in valuation</ButtonLink>
              <ButtonLink href="/sale-on-behalf" variant="outline">
                Sell on behalf
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* CLIENT DELIVERIES & REVIEWS */}
      <section className="overflow-hidden border-y hairline bg-charcoal py-24 sm:py-32 cv-auto" aria-labelledby="clients-heading">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="#NewestOwners"
            title={<span id="clients-heading">Another journey begins</span>}
            intro="Recent handovers shared by the Maridady Motors team. Every car delivered carries a story."
            action={
              <ButtonLink href="/reviews" variant="outline">
                Read and write reviews
              </ButtonLink>
            }
          />
        </div>
        <ul
          aria-label="Recent client deliveries"
          className="mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-4 [scrollbar-width:thin] md:scroll-px-10 md:px-10 xl:scroll-px-14 xl:px-[max(3.5rem,calc((100vw-88rem)/2+3.5rem))]"
        >
          {deliveries.map((d) => (
            <li key={d.id} className="w-[82vw] max-w-[24rem] shrink-0 snap-start">
              <figure className="flex h-full flex-col overflow-hidden rounded-lg border border-white/10 bg-ink">
                <div className="relative aspect-square">
                  <Image src={d.image} alt={`${d.title}: a Maridady Motors client at the handover`} fill sizes="(min-width: 640px) 24rem, 82vw" className="object-cover" />
                </div>
                <figcaption className="flex flex-1 flex-col p-6">
                  <Quote aria-hidden className="size-5 text-brand-orange-light" />
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-silver">{d.text}</p>
                  <p className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
                    <span className="font-semibold text-white">{d.title}</span>
                    <time dateTime={d.date} className="shrink-0 text-mist">{formatDate(d.date)}</time>
                  </p>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <div className="container-luxe mt-14">
          <ul className="grid gap-4 md:grid-cols-3">
            {quotes.map((t) => (
              <li key={t.id} className="flex flex-col rounded-lg border border-white/10 bg-ink p-6">
                <Quote aria-hidden className="size-5 text-brand-orange-light" />
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-silver">&ldquo;{t.text}&rdquo;</blockquote>
                <p className="mt-4 text-xs text-mist">
                  <span className="font-semibold text-white">{t.name}</span> · {formatDate(t.date)}
                </p>
              </li>
            ))}
          </ul>
        </div>
        {reviews.length > 0 && (
          <div className="container-luxe mt-4">
            <ul className="grid gap-4 md:grid-cols-3">
              {reviews.map((rv) => (
                <li key={rv.id} className="rounded-lg border border-white/10 bg-ink p-6">
                  <p className="flex gap-0.5 text-amber-300" aria-label={`${rv.rating} out of 5 stars`}>
                    {Array.from({ length: rv.rating }, (_, k) => (
                      <Star key={k} aria-hidden className="size-4 fill-current" />
                    ))}
                  </p>
                  <blockquote className="mt-4 text-sm leading-relaxed text-silver">&ldquo;{rv.text}&rdquo;</blockquote>
                  <p className="mt-4 text-xs text-mist">
                    <span className="font-semibold text-white">{rv.name}</span> · {rv.about}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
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
              className="inline-flex items-center gap-3 rounded-md bg-brand-orange px-7 py-4 text-[0.8125rem] font-semibold text-[#fff] transition-colors hover:bg-brand-orange-light"
            >
              Make an enquiry
            </OpenEnquiry>
            <OpenEnquiry options={{ tab: "callback" }} className="inline-flex items-center gap-3 rounded-md border border-white/25 px-7 py-4 text-[0.8125rem] font-semibold transition-colors hover:border-white">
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
          <div className="grid gap-12 rounded-lg border border-white/10 bg-charcoal p-8 sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:p-16">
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
                href={telHref(contact.phone)}
                className="flex items-center justify-between rounded-lg border border-white/10 px-6 py-5 transition-colors hover:border-white/40"
              >
                <span>
                  <span className="block text-xs text-mist">{contact.whatsapp === contact.phone ? "Call or WhatsApp" : "Call"}</span>
                  <span className="mt-1 block text-lg font-semibold">{contact.phone}</span>
                </span>
                <ArrowUpRight aria-hidden className="size-5" />
              </a>
              <a
                href={`mailto:${contact.email}`}
                className="flex items-center justify-between rounded-lg border border-white/10 px-6 py-5 transition-colors hover:border-white/40"
              >
                <span>
                  <span className="block text-xs text-mist">Email</span>
                  <span className="mt-1 block text-lg font-semibold">{contact.email}</span>
                </span>
                <ArrowUpRight aria-hidden className="size-5" />
              </a>
              <div className="mt-3 flex flex-wrap gap-3">
                <a
                  href={whatsappLink(contact, "Hello Maridady Motors, I would like to make an enquiry.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-brand-orange px-6 py-3.5 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light"
                >
                  <WhatsAppIcon className="size-4" /> WhatsApp us
                </a>
                <a
                  href={contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-white/20 px-6 py-3.5 text-sm font-semibold hover:border-white"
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

const services = [
  {
    icon: Globe2,
    title: "Vehicle imports",
    body: "Choose a ready-for-import car or send us your specification. We source, ship, clear and deliver it to your door.",
    href: "/import-on-behalf",
    cta: "Import a car",
  },
  {
    icon: Banknote,
    title: "Car financing",
    body: "Bank asset finance with a 10–30% deposit and up to 60 months to pay, or a tailor-made Flexi-Pay plan.",
    href: "/car-loan-calculator#apply",
    cta: "Apply for finance",
  },
  {
    icon: ArrowLeftRight,
    title: "Trade-ins",
    body: "Put the value of your current car towards your next one, in a single transaction at our Ridgeways yard.",
    href: "/trade-in",
    cta: "Value my car",
  },
  {
    icon: KeyRound,
    title: "Sell your car",
    body: "List your car with Maridady and let our team handle buyer enquiries, viewings and the handover.",
    href: "/sale-on-behalf",
    cta: "Sell on behalf",
  },
];

const moreServices = [
  { label: "Importers Club", href: "/importers-club" },
  { label: "Smart Cab", href: "/smart-cab" },
  { label: "SACCO", href: "/sacco" },
  { label: "Driving Academy", href: "/driving-school" },
  { label: "Car Carrier", href: "/car-carrier" },
  { label: "Car alerts", href: "/car-alerts" },
  { label: "Book an appointment", href: "/book-appointment" },
  { label: "Give us a referral", href: "/referral" },
  { label: "Loan calculator", href: "/car-loan-calculator#calculator" },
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
    <label className="relative flex h-16 flex-col justify-center rounded-md bg-white/[0.04] px-4 transition-colors focus-within:bg-white/[0.08] hover:bg-white/[0.07]">
      <span className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-mist">{label}</span>
      <select name={name} defaultValue="" className="w-full appearance-none bg-transparent text-sm font-semibold text-white focus:outline-none [color-scheme:dark] [&>option]:bg-charcoal [&>option]:text-white">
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

