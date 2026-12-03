"use client";

import Link from "next/link";
import { Heart, MessageSquareText, Trash2 } from "lucide-react";
import { siteUrl } from "@/lib/site";
import { vehicleTitle, type VehicleCardData } from "@/lib/stock/types";
import { ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { VehicleCard } from "./VehicleCard";
import { useSaved } from "./SavedProvider";
import { useContact } from "@/components/site/ContactProvider";
import { whatsappLink } from "@/lib/contact";

/** The visitor's shortlist, with a one-step way to enquire about everything on it. */
export function SavedList({ cards }: { cards: VehicleCardData[] }) {
  const contact = useContact();
  const { saved, ready, clear } = useSaved();
  const { openEnquiry } = useEnquiry();
  const bySlug = new Map(cards.map((c) => [c.slug, c]));
  const mine = saved.map((s) => bySlug.get(s)).filter((c): c is VehicleCardData => Boolean(c));
  const gone = saved.length - mine.length;

  if (!ready) return <p className="mt-12 text-sm text-mist">Loading your saved vehicles…</p>;

  if (mine.length === 0) {
    return (
      <div className="mt-14 rounded-[1.5rem] border border-dashed border-white/15 px-6 py-20 text-center">
        <Heart aria-hidden className="mx-auto size-8 text-mist" strokeWidth={1.5} />
        <p className="mt-6 font-display text-4xl">Nothing saved yet</p>
        <p className="mx-auto mt-3 max-w-md text-silver">
          Tap the heart on any vehicle to build a shortlist. It stays in this browser, so you can come back and enquire about them together.
          {gone > 0 ? ` ${gone} saved ${gone === 1 ? "vehicle is" : "vehicles are"} no longer listed.` : ""}
        </p>
        <ButtonLink href="/vehicles" className="mt-8">Browse vehicles</ButtonLink>
      </div>
    );
  }

  const lines = mine.map((v) => `• ${vehicleTitle(v)} — ${siteUrl}/vehicles/${v.slug}`);
  const message = `I'm interested in these vehicles:\n${lines.join("\n")}\n\nPlease let me know availability and best prices.`;

  return (
    <div className="mt-12">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => openEnquiry({ message, heading: `Enquire about ${mine.length} saved ${mine.length === 1 ? "vehicle" : "vehicles"}` })}
          className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-3.5 text-sm font-semibold text-ink hover:bg-brand-orange-light"
        >
          <MessageSquareText aria-hidden className="size-4" /> Enquire about {mine.length === 1 ? "this vehicle" : `these ${mine.length}`}
        </button>
        <a
          href={whatsappLink(contact, `Hello Maridady Motors,\n${message}`)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-semibold hover:border-white"
        >
          <WhatsAppIcon className="size-4" /> Send list on WhatsApp
        </a>
        <button type="button" onClick={clear} className="inline-flex items-center gap-2 px-3 py-3.5 text-sm text-mist underline-offset-4 hover:text-white hover:underline">
          <Trash2 aria-hidden className="size-4" /> Clear all
        </button>
      </div>
      {gone > 0 && <p className="mt-4 text-sm text-mist">{gone} saved {gone === 1 ? "vehicle is" : "vehicles are"} no longer listed and {gone === 1 ? "is" : "are"} not shown.</p>}
      <ul className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {mine.map((v) => (
          <li key={v.slug}>
            <VehicleCard vehicle={v} />
          </li>
        ))}
      </ul>
      <p className="mt-10 text-sm text-mist">
        Not sure yet? <Link href="/car-loan-calculator" className="text-silver underline underline-offset-4 hover:text-white">Estimate the monthly repayments</Link>.
      </p>
    </div>
  );
}
