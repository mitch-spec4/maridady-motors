"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/**
 * Small lists of vehicle slugs kept in the visitor's own browser (compare list, recently viewed).
 * Works without an account; falls back to memory when localStorage is blocked. Other tabs stay in sync.
 */
type Store = { listeners: Set<() => void>; memory: string; memoryOnly: boolean };
const stores = new Map<string, Store>();

function store(key: string) {
  let s = stores.get(key);
  if (!s) stores.set(key, (s = { listeners: new Set(), memory: "[]", memoryOnly: false }));
  return s;
}

function read(key: string) {
  const s = store(key);
  if (s.memoryOnly) return s.memory;
  try {
    return localStorage.getItem(key) ?? "[]";
  } catch {
    s.memoryOnly = true;
    return s.memory;
  }
}

function write(key: string, list: string[]) {
  const s = store(key);
  s.memory = JSON.stringify(list);
  if (!s.memoryOnly) {
    try {
      localStorage.setItem(key, s.memory);
    } catch {
      s.memoryOnly = true;
    }
  }
  s.listeners.forEach((l) => l());
}

const parse = (raw: string, max: number): string[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, max) : [];
  } catch {
    return [];
  }
};

export function useSlugList(key: string, max: number) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const s = store(key);
      s.listeners.add(cb);
      const onStorage = (e: StorageEvent) => e.key === key && cb();
      window.addEventListener("storage", onStorage);
      return () => {
        s.listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(subscribe, () => read(key), () => "[]");
  // False while hydrating, so the server's markup and the first client render agree.
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  const list = useMemo(() => (ready ? parse(raw, max) : []), [raw, max, ready]);

  return {
    list,
    ready,
    full: list.length >= max,
    toggle: (slug: string) => {
      const cur = parse(read(key), max);
      if (cur.includes(slug)) write(key, cur.filter((x) => x !== slug));
      else if (cur.length < max) write(key, [...cur, slug]);
    },
    push: (slug: string) => write(key, [slug, ...parse(read(key), max).filter((x) => x !== slug)].slice(0, max)),
    clear: () => write(key, []),
  };
}
