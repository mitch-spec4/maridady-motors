import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Newspaper, Search } from "lucide-react";
import { searchSite } from "@/lib/search/site";
import { popularSearches } from "@/lib/search/pages";
import { formatDate } from "@/lib/format";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Search",
  description: "Search vehicles, articles and pages.",
  robots: { index: false, follow: false },
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<Shell q="" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

/** A plain GET form, so searching works before (or without) JavaScript. */
function Shell({ q, children }: { q: string; children?: React.ReactNode }) {
  return (
    <>
      <p className="eyebrow text-mist">Search</p>
      <h1 className="mt-3 font-display text-5xl sm:text-6xl">{q ? <>Results for <em className="text-silver">“{q}”</em></> : "Find your next vehicle"}</h1>
      <form action="/search" role="search" className="relative mt-10 max-w-2xl">
        <label htmlFor="search-page-q" className="sr-only">
          Search vehicles, articles and pages
        </label>
        <Search aria-hidden className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-mist" />
        <input
          id="search-page-q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Try “Prado diesel”, “SUV under 6m” or “2018 hybrid”"
          autoComplete="off"
          className="h-16 w-full rounded-full border border-white/15 bg-charcoal pl-14 pr-32 text-base text-white placeholder:text-mist focus:border-white/40 focus:outline-none"
        />
        <button className="absolute right-2 top-1/2 h-12 -translate-y-1/2 rounded-full bg-brand-orange px-6 text-sm font-semibold text-ink hover:bg-brand-orange-light">Search</button>
      </form>
      {children}
    </>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 100);
  const r = await searchSite(q, { vehicleLimit: 60 });
  const none = q && r.vehicles.length + r.posts.length + r.pages.length === 0;

  return (
    <Shell q={q}>
      {!q && (
        <div className="mt-12">
          <h2 className="eyebrow text-mist">Popular searches</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {popularSearches.map((s) => (
              <li key={s}>
                <Link href={`/search?q=${encodeURIComponent(s)}`} className="inline-block rounded-full border border-white/15 px-4 py-2.5 text-sm text-silver hover:border-white hover:text-white">
                  {s}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {q && r.chips.length > 0 && (
        <p className="mt-8 flex flex-wrap items-center gap-2 text-sm text-mist">
          Understood as
          {r.chips.map((c) => (
            <span key={c} className="rounded-full border border-white/15 px-3 py-1 text-silver">{c}</span>
          ))}
        </p>
      )}

      {none && (
        <div className="mt-14 rounded-[1.5rem] border border-dashed border-white/15 px-6 py-16 text-center">
          <p className="font-display text-4xl">Nothing found for “{q}”</p>
          <p className="mx-auto mt-3 max-w-md text-silver">
            Check the spelling, try fewer words, or tell us what you are looking for and we will search our overseas suppliers for it.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/import-on-behalf#import-enquiry">Request a vehicle</ButtonLink>
            <ButtonLink href="/vehicles" variant="outline">Browse all vehicles</ButtonLink>
          </div>
        </div>
      )}

      {r.vehicles.length > 0 && (
        <div className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-4xl">Vehicles <span className="text-mist">{r.totalVehicles}</span></h2>
            <Link href={`/vehicles?q=${encodeURIComponent(q)}`} className="group inline-flex items-center gap-2 text-sm font-semibold">
              Refine with filters <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {r.vehicles.map((v, i) => (
              <Reveal as="li" key={v.slug} delay={(i % 3) * 0.05}>
                <VehicleCard vehicle={v} />
              </Reveal>
            ))}
          </ul>
        </div>
      )}

      {r.posts.length > 0 && (
        <div className="mt-20">
          <h2 className="font-display text-4xl">Articles <span className="text-mist">{r.posts.length}</span></h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {r.posts.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="group flex gap-5 rounded-[1.25rem] border border-white/10 bg-charcoal p-4 transition-colors hover:border-white/30">
                  <span className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-carbon">
                    <Image src={p.image} alt="" fill sizes="112px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-[0.6875rem] uppercase tracking-[0.15em] text-mist">
                      <Newspaper aria-hidden className="size-3.5" /> {p.category} · {formatDate(p.date)}
                    </span>
                    <span className="mt-2 block font-display text-2xl leading-tight group-hover:underline">{p.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {r.pages.length > 0 && (
        <div className="mt-20">
          <h2 className="font-display text-4xl">Pages <span className="text-mist">{r.pages.length}</span></h2>
          <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {r.pages.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="group flex items-center justify-between gap-6 py-5">
                  <span>
                    <span className="block text-lg font-medium group-hover:underline">{p.title}</span>
                    <span className="block text-sm text-mist">{p.description}</span>
                  </span>
                  <ArrowRight aria-hidden className="size-5 shrink-0 text-mist transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Shell>
  );
}
