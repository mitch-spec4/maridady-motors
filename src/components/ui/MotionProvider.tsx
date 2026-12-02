"use client";

import { MotionConfig } from "framer-motion";

/** Respects the visitor's reduced-motion preference for every animation on the site. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </MotionConfig>
  );
}
