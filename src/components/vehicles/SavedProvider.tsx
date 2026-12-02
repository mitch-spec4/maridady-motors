"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

const KEY = "vz-saved";
const MAX = 40;

type SavedContext = {
  saved: string[];
  /** False until the browser's saved list is available, so server and client markup agree on first paint. */
  ready: boolean;
  isSaved: (slug: string) => boolean;
  toggle: (slug: string) => void;
  clear: () => void;
};

const Ctx = createContext<SavedContext>({ saved: [], ready: false, isSaved: () => false, toggle: () => {}, clear: () => {} });

/**
 * False while this component is hydrating, true afterwards. Decided per component (not shared), so a part of the page
 * that hydrates late still starts from the same markup the server sent.
 */
function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function useSaved(): SavedContext {
  const ctx = useContext(Ctx);
  const hydrated = useHydrated();
  return { ...ctx, ready: hydrated };
}

// The list lives in localStorage; this tiny store lets React subscribe to it (including changes from other tabs).
const listeners = new Set<() => void>();
let memoryRaw = "[]";
let useMemoryOnly = false; // localStorage unavailable (e.g. private mode): the list then lasts for this visit

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getRaw() {
  if (useMemoryOnly) return memoryRaw;
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    useMemoryOnly = true;
    return memoryRaw;
  }
}

function write(next: string[]) {
  const raw = JSON.stringify(next);
  memoryRaw = raw;
  if (!useMemoryOnly) {
    try {
      localStorage.setItem(KEY, raw);
    } catch {
      useMemoryOnly = true;
    }
  }
  listeners.forEach((l) => l());
}

const parse = (raw: string): string[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
};

/** Remembers the visitor's shortlist in their own browser (no account needed). */
export function SavedProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(subscribe, getRaw, () => "[]");
  const saved = useMemo(() => parse(raw), [raw]);

  const toggle = useCallback((slug: string) => {
    const cur = parse(getRaw());
    write(cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur].slice(0, MAX));
  }, []);
  const clear = useCallback(() => write([]), []);

  const value = useMemo<SavedContext>(() => ({ saved, ready: true, isSaved: (s) => saved.includes(s), toggle, clear }), [saved, toggle, clear]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
