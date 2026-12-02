"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

/** Full-bleed hero photograph with a slow settle-in and a subtle parallax as the page scrolls. */
export function HeroMedia({ src, alt, position = "60% center" }: { src: string; alt: string; position?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "9%"]);
  return (
    <div ref={ref} aria-hidden={false} className="absolute inset-0 -z-20 overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-x-0 -inset-y-[10%]">
        <motion.div className="absolute inset-0" initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 2.6, ease: [0.22, 1, 0.36, 1] }}>
          <Image src={src} alt={alt} fill priority sizes="100vw" className="object-cover" style={{ objectPosition: position }} />
        </motion.div>
      </motion.div>
    </div>
  );
}
