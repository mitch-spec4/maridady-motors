"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, CornerDownLeft, FileText, Loader2, Newspaper, Search, X } from "lucide-react";
import { formatKES, cn } from "@/lib/format";
import { vehicleTitle } from "@/lib/stock/types";
import { popularSearches, sitePages } from "@/lib/search/pages";
import { useFocusTrap } from "@/lib/useFocusTrap";
import type { SearchResults } from "@/lib/search/site";

const RECENT_KEY = "vz-recent-searches";

type Item = { id: string; href: string; kind: "vehicle" | "article" | "page" | "all"; title: string; meta?: string; image?: string };

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(q: string) {
  try {
    const next = [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* private mode: recent searches are a convenience only */
  }
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  // The panel only exists while open, so it starts fresh (empty box, current recent searches) every time.
  return <AnimatePresence>{open && <SearchPanel key="panel" onClose={onClose} />}</AnimatePresence>;
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const uid = useId();
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [data, setData] = useState<SearchResults | null>(null);
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [recent] = useState(readRecent);

  useFocusTrap(true, panel, onClose);

  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 30);
    return () => clearTimeout(t);
  }, []);

  const term = q.trim();

  // Debounced live search; stale responses are cancelled. State is only set in async callbacks.
  useEffect(() => {
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error();
        const json = (await res.json()) as SearchResults;
        setData(json);
        setFailedFor(null);
        setActive(-1);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setFailedFor(term);
      }
    }, 160);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [term]);

  const fresh = data !== null && data.query.toLowerCase() === term.toLowerCase().slice(0, 100);
  const failed = failedFor === term;
  const loading = term.length >= 2 && !fresh && !failed;
  // Previous results stay on screen (dimmed) while the next ones load.
  const showResults = term.length >= 2 && data !== null;

  const items: Item[] = useMemo(() => {
    if (!showResults || !data) return [];
    const list: Item[] = [
      ...data.vehicles.map<Item>((v) => ({
        id: `v-${v.slug}`,
        href: `/vehicles/${v.slug}`,
        kind: "vehicle",
        title: vehicleTitle(v),
        meta: `${v.price ? formatKES(v.price) : "Price on request"} · ${v.fuel} · ${v.transmission}`,
        image: v.image,
      })),
      ...data.posts.map<Item>((p) => ({ id: `a-${p.slug}`, href: `/blog/${p.slug}`, kind: "article", title: p.title, meta: p.category })),
      ...data.pages.map<Item>((p) => ({ id: `p-${p.href}`, href: p.href, kind: "page", title: p.title, meta: p.description })),
    ];
    list.push({
      id: "all",
      href: `/search?q=${encodeURIComponent(data.query)}`,
      kind: "all",
      title: `See all results for “${data.query}”`,
      meta: data.totalVehicles ? `${data.totalVehicles} ${data.totalVehicles === 1 ? "vehicle" : "vehicles"}` : undefined,
    });
    return list;
  }, [data, showResults]);

  // Results are grouped under headings (Vehicles / Articles / Pages); the "see all" row sits in its own group.
  const groups = useMemo(() => {
    const defs: { key: string; label: string; kind: Item["kind"] }[] = [
      { key: "vehicles", label: "Vehicles", kind: "vehicle" },
      { key: "articles", label: "Articles", kind: "article" },
      { key: "pages", label: "Pages", kind: "page" },
      { key: "all", label: "", kind: "all" },
    ];
    return defs
      .map((d) => ({ ...d, items: items.map((it, i) => ({ it, i })).filter((x) => x.it.kind === d.kind) }))
      .filter((g) => g.items.length > 0);
  }, [items]);

  function go(href: string) {
    if (term.length >= 2) saveRecent(term);
    onClose();
    router.push(href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (items.length === 0) return;
      e.preventDefault();
      setActive((i) => (e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && items[active]) go(items[active].href);
      else if (term.length >= 1) go(`/search?q=${encodeURIComponent(term)}`);
    }
  }

  useEffect(() => {
    if (active >= 0) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, uid]);

  const noResults = showResults && data && data.vehicles.length + data.posts.length + data.pages.length === 0;

  return (
        <motion.div
          className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[8vh] sm:pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <button type="button" tabIndex={-1} aria-label="Close search" onClick={onClose} className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm" />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Search the site"
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-[1.5rem] border border-white/15 bg-charcoal shadow-2xl shadow-black/60"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-5">
              {loading ? <Loader2 aria-hidden className="size-5 shrink-0 animate-spin text-silver" /> : <Search aria-hidden className="size-5 shrink-0 text-silver" />}
              <input
                ref={input}
                role="combobox"
                aria-expanded={items.length > 0}
                aria-controls={`${uid}-list`}
                aria-activedescendant={active >= 0 ? `${uid}-opt-${active}` : undefined}
                aria-autocomplete="list"
                aria-label="Search vehicles, articles and pages"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search e.g. “Prado diesel”"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="h-16 min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-mist focus:outline-none sm:text-lg"
              />
              {q && (
                <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear search" className="grid size-8 place-items-center rounded-full text-mist hover:text-white">
                  <X aria-hidden className="size-4" />
                </button>
              )}
              <kbd className="hidden rounded-md border border-white/15 px-2 py-1 text-[0.6875rem] text-mist sm:block">Esc</kbd>
            </div>

            <p className="sr-only" role="status" aria-live="polite">
              {showResults && data ? (noResults ? "No results" : `${data.totalVehicles} vehicles, ${data.posts.length} articles and ${data.pages.length} pages found`) : ""}
            </p>

            <div className={cn("overflow-y-auto overscroll-contain transition-opacity", loading && showResults && "opacity-60")}>
              {!showResults && !failed && (
                <div className="space-y-8 p-5">
                  {recent.length > 0 && (
                    <section aria-label="Recent searches">
                      <h2 className="eyebrow mb-3 text-mist">Recent</h2>
                      <ul className="flex flex-wrap gap-2">
                        {recent.map((r) => (
                          <li key={r}>
                            <button type="button" onClick={() => setQ(r)} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-2 text-sm text-silver hover:border-white hover:text-white">
                              <Clock aria-hidden className="size-3.5" /> {r}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                  <section aria-label="Popular searches">
                    <h2 className="eyebrow mb-3 text-mist">Popular searches</h2>
                    <ul className="flex flex-wrap gap-2">
                      {popularSearches.map((s) => (
                        <li key={s}>
                          <button type="button" onClick={() => setQ(s)} className="rounded-full border border-white/15 px-3.5 py-2 text-sm text-silver hover:border-white hover:text-white">
                            {s}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section aria-label="Quick links">
                    <h2 className="eyebrow mb-3 text-mist">Go to</h2>
                    <ul className="grid gap-1 sm:grid-cols-2">
                      {sitePages.slice(1, 5).map((p) => (
                        <li key={p.href}>
                          <button type="button" onClick={() => go(p.href)} className="group flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm text-silver hover:bg-white/5 hover:text-white">
                            {p.title}
                            <ArrowRight aria-hidden className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <p className="text-xs text-mist">Tip: press <kbd className="rounded border border-white/15 px-1.5 py-0.5">/</kbd> anywhere to search.</p>
                </div>
              )}

              {failed && <p role="alert" className="p-6 text-sm text-red-300">Search is unavailable right now. Please try again in a moment.</p>}

              {showResults && data && (
                <>
                  {data.chips.length > 0 && (
                    <p className="flex flex-wrap items-center gap-2 px-5 pt-4 text-xs text-mist">
                      Understood as
                      {data.chips.map((c) => (
                        <span key={c} className="rounded-full border border-white/15 px-2.5 py-1 text-silver">{c}</span>
                      ))}
                    </p>
                  )}
                  {noResults ? (
                    <div className="p-8 text-center">
                      <p className="font-display text-3xl">Nothing found for “{data.query}”</p>
                      <p className="mx-auto mt-3 max-w-sm text-sm text-mist">Try a make or model, or tell us what you want and we will search overseas for it.</p>
                      <button type="button" onClick={() => go("/import-on-behalf#import-enquiry")} className="mt-6 rounded-full bg-brand-orange px-6 py-3 text-sm font-semibold text-ink hover:bg-brand-orange-light">
                        Request a vehicle
                      </button>
                    </div>
                  ) : (
                    <div id={`${uid}-list`} role="listbox" aria-label="Results" className="p-2">
                      {groups.map((g) => (
                        <div key={g.key} role="group" aria-labelledby={g.label ? `${uid}-g-${g.key}` : undefined} aria-label={g.label ? undefined : "More results"}>
                          {g.label && (
                            <p id={`${uid}-g-${g.key}`} className="eyebrow px-3 pb-2 pt-4 text-mist">
                              {g.label}
                            </p>
                          )}
                          {g.items.map(({ it, i }) => (
                            <div
                              key={it.id}
                              id={`${uid}-opt-${i}`}
                              role="option"
                              aria-selected={active === i}
                              onMouseMove={() => setActive(i)}
                              onClick={() => go(it.href)}
                              className={cn(
                                "flex cursor-pointer items-center gap-4 rounded-xl px-3 py-2.5 text-left transition-colors",
                                active === i ? "bg-white/10" : "hover:bg-white/5",
                                it.kind === "all" && "mt-2 rounded-t-none border-t border-white/10 pt-4",
                              )}
                            >
                              {it.kind === "vehicle" && it.image ? (
                                <span className="relative aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-lg bg-carbon">
                                  <Image src={it.image} alt="" fill sizes="64px" className="object-cover" />
                                </span>
                              ) : (
                                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-white/10 text-silver">
                                  {it.kind === "article" ? <Newspaper aria-hidden className="size-4" /> : it.kind === "all" ? <ArrowRight aria-hidden className="size-4" /> : <FileText aria-hidden className="size-4" />}
                                </span>
                              )}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-white">{it.title}</span>
                                {it.meta && <span className={cn("block truncate text-xs", active === i ? "text-silver" : "text-mist")}>{it.meta}</span>}
                              </span>
                              {active === i && <CornerDownLeft aria-hidden className="size-4 shrink-0 text-silver" />}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
  );
}
