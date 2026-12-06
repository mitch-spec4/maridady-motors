"use client";

import { useEffect } from "react";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";

/** Shown instead of a blank page when something fails while loading a page. No error details reach the visitor. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const ref = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <section className="container-luxe flex min-h-[70svh] flex-col justify-center pt-32 pb-20">
      <p className="eyebrow text-mist">Something went wrong</p>
      <h1 className="mt-6 max-w-2xl font-display text-5xl leading-none sm:text-6xl">This page could not be loaded.</h1>
      <p className="mt-6 max-w-md text-silver">
        Please try again. If it keeps happening, contact Maridady Motors on WhatsApp or by phone.
        {ref && <span className="mt-2 block text-xs text-mist">Reference: {ref}</span>}
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={buttonClasses("primary")}>
          Try again
        </button>
        <ButtonLink href="/" variant="outline">
          Back to home
        </ButtonLink>
      </div>
    </section>
  );
}
