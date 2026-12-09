"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { loaderFor } from "@/lib/photoLoader";

type Props = { src: string; src2?: string; alt: string; sizes: string; priority?: boolean };

/**
 * Card photo that cross-fades to the vehicle's second photo while the card is hovered. The card's stretched link sits
 * over the photo, so the hover is detected on the whole card, and the second image is only fetched on first hover.
 */
export function CardMedia({ src, src2, alt, sizes, priority }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!src2) return;
    const card = ref.current?.closest("article");
    if (!card) return;
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") setArmed(true);
    };
    card.addEventListener("pointerenter", onEnter, { once: true });
    return () => card.removeEventListener("pointerenter", onEnter);
  }, [src2]);

  return (
    <div ref={ref} className="absolute inset-0">
      <Image
        src={src}
        loader={loaderFor(src)}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
      {src2 && armed && (
        <Image
          src={src2}
          loader={loaderFor(src2)}
          alt=""
          aria-hidden
          fill
          sizes={sizes}
          className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      )}
    </div>
  );
}
