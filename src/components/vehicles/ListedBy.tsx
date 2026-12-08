import Link from "next/link";
import { MapPin, Phone, Store } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { telHref, phoneDigits } from "@/lib/contact";
import type { DealerProfile } from "@/lib/dealers";
import type { ListingSource } from "@/lib/stock/types";

/** Who is selling the car. Dealers show their business details; private sellers stay private behind Maridady. */
export function ListedBy({ dealer, source, title }: { dealer: DealerProfile | null; source: ListingSource; title: string }) {
  if (source === "maridady") return null;
  if (!dealer) {
    return (
      <p className="mb-6 rounded-md bg-white/[0.04] px-4 py-3 text-sm text-silver">
        <span className="font-semibold text-white">{source === "dealer" ? "Dealer listing" : "Private seller"}.</span> Enquiries are handled by Maridady Motors, who put you in touch.
      </p>
    );
  }
  const wa = `https://wa.me/${phoneDigits(dealer.phone)}?text=${encodeURIComponent(`Hello ${dealer.company}, I am interested in the ${title}.`)}`;
  return (
    <div className="mb-8 border-b border-white/10 pb-6">
      <p className="eyebrow text-mist">Listed by</p>
      <p className="mt-2 flex items-center gap-2 font-display text-2xl">
        <Store aria-hidden className="size-5 shrink-0 text-silver" />
        <Link href={`/dealers/${dealer.id}`} className="hover:underline">
          {dealer.company}
        </Link>
        {dealer.demo && <span className="rounded-md bg-amber-300/15 px-2 py-0.5 font-sans text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-amber-200">Demo dealer</span>}
      </p>
      {dealer.location && (
        <p className="mt-1 flex items-center gap-2 text-sm text-silver">
          <MapPin aria-hidden className="size-4 shrink-0" /> {dealer.location}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <a href={telHref(dealer.phone)} className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-2 font-semibold hover:bg-white/20">
          <Phone aria-hidden className="size-4" /> {dealer.phone}
        </a>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-2 font-semibold hover:bg-white/20">
          <WhatsAppIcon className="size-4" /> WhatsApp
        </a>
        <Link href={`/dealers/${dealer.id}`} className="inline-flex items-center rounded-md px-3 py-2 text-silver underline-offset-4 hover:text-white hover:underline">
          All their cars
        </Link>
      </div>
      {dealer.demo && <p className="mt-3 text-xs text-mist">Demo dealer: calls and WhatsApp go to the Maridady sales line.</p>}
    </div>
  );
}
