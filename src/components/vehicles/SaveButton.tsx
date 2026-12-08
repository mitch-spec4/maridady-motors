"use client";

import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/format";
import { useSaved } from "./SavedProvider";

type Props = { slug: string; title: string; variant?: "card" | "detail" };

/** Heart toggle that adds a vehicle to the visitor's saved list. */
export function SaveButton({ slug, title, variant = "card" }: Props) {
  const { isSaved, toggle, ready } = useSaved();
  const on = ready && isSaved(slug);
  const label = on ? `Remove ${title} from saved vehicles` : `Save ${title}`;

  if (variant === "detail") {
    return (
      <button
        type="button"
        onClick={() => toggle(slug)}
        aria-pressed={on}
        aria-label={label}
        className={cn(
          "inline-flex items-center gap-2 rounded-md border px-4 py-2.5 text-xs font-semibold transition-colors",
          on ? "border-white bg-white text-ink" : "border-white/15 text-silver hover:border-white hover:text-white",
        )}
      >
        <Heart aria-hidden className={cn("size-3.5", on && "fill-current")} />
        {on ? "Saved" : "Save"}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={on}
      aria-label={label}
      className="on-photo relative z-20 grid size-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/80"
    >
      <motion.span key={String(on)} initial={{ scale: on ? 0.6 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className="grid place-items-center">
        <Heart aria-hidden className={cn("size-[1.125rem]", on && "fill-white")} />
      </motion.span>
    </button>
  );
}
