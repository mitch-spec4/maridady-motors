"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Phone, X } from "lucide-react";
import { callbackFields, quickEnquiryFields, vehicleEnquiryFields } from "@/lib/forms/definitions";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { cn } from "@/lib/format";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import type { EnquiryOptions } from "./EnquiryProvider";
import { useContact } from "@/components/site/ContactProvider";
import { telHref, whatsappLink } from "@/lib/contact";

type Props = { open: boolean; opts: EnquiryOptions; onClose: () => void };

/** Slide-over panel with a quick enquiry form, a call-back request and one-tap WhatsApp / phone. */
export function EnquiryDrawer({ open, opts, onClose }: Props) {
  const contact = useContact();
  const panel = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"enquire" | "callback">(opts.tab ?? "enquire");
  useFocusTrap(open, panel, onClose);

  const title = opts.vehicle?.title;
  const heading = opts.heading ?? (title ? "Enquire about this vehicle" : "How can we help?");
  const waText = title ? `Hello Maridady Motors, I'm interested in the ${title}.` : "Hello Maridady Motors, I would like to make an enquiry.";

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[85]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <button type="button" tabIndex={-1} aria-label="Close enquiry panel" onClick={onClose} className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm" />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="enquiry-heading"
            tabIndex={-1}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-white/10 bg-charcoal shadow-2xl shadow-black/60"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 p-6">
              <div>
                <p className="eyebrow text-mist">Maridady Motors</p>
                <h2 id="enquiry-heading" className="mt-2 font-display text-3xl leading-tight">
                  {heading}
                </h2>
                {title && <p className="mt-2 text-sm text-silver">{title}</p>}
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 text-white hover:border-white">
                <X aria-hidden className="size-5" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain p-6">
              <div className="grid grid-cols-2 gap-3">
                <a href={whatsappLink(contact, waText)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-orange px-4 py-3.5 text-sm font-semibold text-ink hover:bg-brand-orange-light">
                  <WhatsAppIcon className="size-4" /> WhatsApp
                </a>
                <a href={telHref(contact.phone)} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-3.5 text-sm font-semibold hover:border-white">
                  <Phone aria-hidden className="size-4" /> Call now
                </a>
              </div>

              <div role="tablist" aria-label="Contact options" className="mt-8 grid grid-cols-2 rounded-full border border-white/15 p-1">
                {(
                  [
                    ["enquire", "Send a message"],
                    ["callback", "Call me back"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    role="tab"
                    type="button"
                    aria-selected={tab === key}
                    aria-controls={`enquiry-panel-${key}`}
                    onClick={() => setTab(key)}
                    className={cn("rounded-full py-2.5 text-sm font-semibold transition-colors", tab === key ? "bg-white text-ink" : "text-silver hover:text-white")}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div id="enquiry-panel-enquire" role="tabpanel" hidden={tab !== "enquire"} className="mt-6">
                {opts.vehicle ? (
                  <EnquiryForm
                    kind="vehicle"
                    context={{ vehicle: opts.vehicle.slug }}
                    subject={`Enquiry: ${opts.vehicle.title}`}
                    fields={vehicleEnquiryFields(opts.vehicle.title)}
                    submitLabel="Send enquiry"
                  />
                ) : (
                  <EnquiryForm kind="quick" subject="Quick enquiry" fields={quickEnquiryFields(opts.message)} submitLabel="Send enquiry" />
                )}
              </div>
              <div id="enquiry-panel-callback" role="tabpanel" hidden={tab !== "callback"} className="mt-6">
                <p className="mb-5 text-sm text-silver">Leave your number and a good time. The team will call you back.</p>
                <EnquiryForm kind="callback" subject="Call-back request" fields={callbackFields} submitLabel="Request a call back" />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
