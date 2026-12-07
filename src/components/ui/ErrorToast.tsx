"use client";

import { useState } from "react";
import { TriangleAlert, X } from "lucide-react";

export const toastClass =
  "fixed inset-x-4 top-4 z-[60] mx-auto flex max-w-md gap-3 rounded-md bg-red-950 px-4 py-3 text-sm text-red-100 shadow-2xl ring-1 ring-red-400/40";

/** An error that pops up over the page, so nobody has to scroll to find it. Reappears when the message changes. */
export function ErrorToast({ message, children, onClose }: { message: string; children?: React.ReactNode; onClose?: () => void }) {
  const [shown, setShown] = useState(message);
  const [open, setOpen] = useState(true);
  if (shown !== message) {
    setShown(message);
    setOpen(true);
  }
  if (!open) return null;
  return (
    <div role="alert" className={toastClass}>
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1">{children ?? message}</div>
      <button type="button" aria-label="Dismiss" onClick={() => (onClose ? onClose() : setOpen(false))}>
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
