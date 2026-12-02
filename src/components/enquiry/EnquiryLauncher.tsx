"use client";

import { usePathname } from "next/navigation";
import { MessageSquareText } from "lucide-react";
import { useEnquiry } from "./EnquiryProvider";

const HIDDEN = ["/admin", "/account", "/newsletter"];

/** Discreet floating "Enquire" button. On vehicle pages phones get a sticky bar instead. */
export function EnquiryLauncher() {
  const pathname = usePathname();
  const { openEnquiry } = useEnquiry();
  if (HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  const onVehicle = /^\/vehicles\/[^/]+/.test(pathname);
  return (
    <button
      type="button"
      onClick={() => openEnquiry()}
      className={`fixed bottom-5 right-5 z-40 items-center gap-2.5 rounded-full bg-brand-orange px-5 py-4 text-sm font-semibold text-ink shadow-xl shadow-black/40 transition-all duration-500 hover:-translate-y-0.5 hover:bg-brand-orange-light ${onVehicle ? "hidden md:flex" : "flex"}`}
    >
      <MessageSquareText aria-hidden className="size-4" />
      <span className="hidden sm:inline">Enquire</span>
      <span className="sr-only sm:hidden">Enquire</span>
    </button>
  );
}
