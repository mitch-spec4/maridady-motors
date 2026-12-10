"use client";

import type { PhotoCredit } from "@/lib/stock/types";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { cn } from "@/lib/format";
import { loaderFor } from "@/lib/photoLoader";

export function VehicleGallery({ images, name, credits, demo }: { images: string[]; name: string; credits?: PhotoCredit[]; demo?: boolean }) {
  const [index, setIndex] = useState(0);
  const credit = credits?.[index] ?? credits?.[0];
  const [open, setOpen] = useState(false);
  const count = images.length;

  const go = useCallback((dir: 1 | -1) => setIndex((i) => (i + dir + count) % count), [count]);
  // Swipe (touch or mouse drag) moves to the next/previous photo.
  const onSwipe = useCallback(
    (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
      if (count < 2) return;
      if (info.offset.x < -60 || info.velocity.x < -500) go(1);
      else if (info.offset.x > 60 || info.velocity.x > 500) go(-1);
    },
    [count, go],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, go]);

  return (
    <div>
      <div
        className="group relative aspect-[16/10] overflow-hidden rounded-lg bg-carbon focus-visible:outline-offset-4"
        role="group"
        aria-roledescription="carousel"
        aria-label={`${name} photographs`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={images[index]}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            drag={count > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={onSwipe}
            className={cn("absolute inset-0", count > 1 && "cursor-grab active:cursor-grabbing")}
          >
            <Image
              src={images[index]}
              loader={loaderFor(images[index])}
              alt={`${name} — photograph ${index + 1} of ${count}`}
              fill
              priority={index === 0}
              sizes="(min-width: 1024px) 60vw, 100vw"
              draggable={false}
              className="select-none object-cover"
            />
          </motion.div>
        </AnimatePresence>
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="on-photo absolute right-4 top-4 inline-flex items-center gap-2 rounded-md bg-black/60 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-black/80"
        >
          <Expand aria-hidden className="size-3.5" /> View full screen
        </button>

        {count > 1 && (
          <>
            <GalleryArrow dir="prev" onClick={() => go(-1)} />
            <GalleryArrow dir="next" onClick={() => go(1)} />
          </>
        )}
        <p className="on-photo absolute bottom-4 left-4 rounded-md bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur" aria-live="polite">
          {index + 1} / {count}
        </p>
      </div>

      {count > 1 && (
        <ul className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5" aria-label="Gallery thumbnails">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photograph ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "relative block aspect-[4/3] w-full overflow-hidden rounded-md border transition-all duration-300",
                  i === index ? "border-white opacity-100" : "border-transparent opacity-50 hover:opacity-90",
                )}
              >
                <Image src={src} loader={loaderFor(src)} alt="" fill sizes="160px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {credit ? (
        <p className="mt-3 text-xs leading-relaxed text-mist">
          {demo ? (
            <>
              <span className="font-semibold text-amber-200">Demo listing</span> for presentation; the photos show this model. Photo:{" "}
            </>
          ) : (
            <>
              <span className="font-semibold text-amber-200">Representative photos</span> of this model, not the actual vehicle. Ask the team for
              photos of this car. Photo:{" "}
            </>
          )}
          <a href={credit.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
            {credit.author || "Wikimedia Commons"}
          </a>
          ,{" "}
          <a href={credit.licenseUrl || credit.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
            {credit.license}
          </a>
          , via Wikimedia Commons.
        </p>
      ) : (
        images.some((i) => i.startsWith("/images/stock/")) && (
          <p className="mt-3 text-xs text-mist">Photographs from the vehicle&apos;s listing on maridadymotors.com.</p>
        )
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${name} gallery`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="on-photo fixed inset-0 z-[80] flex flex-col bg-black/95 text-white"
          >
            <div className="flex items-center justify-between p-4 text-sm text-silver">
              <span>
                {name} · {index + 1} / {count}
              </span>
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                className="grid size-11 place-items-center rounded-md border border-white/20 text-white hover:border-white"
                aria-label="Close gallery"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <div className="relative flex-1">
              <motion.div
                key={images[index]}
                className="absolute inset-0"
                drag={count > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={onSwipe}
              >
                <Image
                  src={images[index]}
                  loader={loaderFor(images[index])}
                  alt={`${name} — photograph ${index + 1} of ${count}`}
                  fill
                  sizes="100vw"
                  draggable={false}
                  className="select-none object-contain"
                />
              </motion.div>
              {count > 1 && (
                <>
                  <GalleryArrow dir="prev" onClick={() => go(-1)} always />
                  <GalleryArrow dir="next" onClick={() => go(1)} always />
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GalleryArrow({ dir, onClick, always }: { dir: "prev" | "next"; onClick: () => void; always?: boolean }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous photograph" : "Next photograph"}
      className={cn(
        "on-photo absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-all hover:bg-white hover:text-ink",
        dir === "prev" ? "left-4" : "right-4",
        !always && "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100",
      )}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
