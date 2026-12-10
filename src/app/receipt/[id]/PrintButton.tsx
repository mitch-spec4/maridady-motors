"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md bg-brand-orange px-5 py-2.5 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light">
      <Printer aria-hidden className="size-4" /> Print or save as PDF
    </button>
  );
}
