"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useSaved } from "@/components/vehicles/SavedProvider";

/** Heart in the header with a count; only appears once something has been saved. */
export function SavedLink() {
  const { saved, ready } = useSaved();
  if (!ready || saved.length === 0) return null;
  return (
    <Link
      href="/saved"
      aria-label={`Saved vehicles (${saved.length})`}
      className="relative grid size-11 place-items-center rounded-full border border-white/15 text-silver transition-colors hover:border-white/40 hover:text-white"
    >
      <Heart aria-hidden className="size-4" />
      <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-white px-1 text-[0.625rem] font-bold leading-5 text-ink">{saved.length}</span>
    </Link>
  );
}
