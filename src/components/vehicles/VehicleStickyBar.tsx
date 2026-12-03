"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquareText, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { useContact } from "@/components/site/ContactProvider";
import { telHref } from "@/lib/contact";

type Props = { slug: string; title: string; priceLabel: string; whatsappHref: string };

/** Phone-only bar that keeps "Enquire", WhatsApp and call within reach once the visitor has scrolled past the header. */
export function VehicleStickyBar({ slug, title, priceLabel, whatsappHref }: Props) {
  const contact = useContact();
  const { openEnquiry } = useEnquiry();
  const [scrolled, setScrolled] = useState(false);
  const [formVisible, setFormVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const target = document.getElementById("enquire");
    const io = target ? new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { threshold: 0.1 }) : null;
    if (target && io) io.observe(target);
    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
    };
  }, []);

  return (
    <AnimatePresence>
      {scrolled && !formVisible && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/90 px-4 pt-3 backdrop-blur-xl md:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-mist">{title}</p>
              <p className="truncate text-base font-semibold">{priceLabel}</p>
            </div>
            <a href={telHref(contact.phone)} aria-label="Call Maridady Motors" className="grid size-12 shrink-0 place-items-center rounded-full border border-white/20">
              <Phone aria-hidden className="size-5" />
            </a>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" aria-label="Enquire on WhatsApp" className="grid size-12 shrink-0 place-items-center rounded-full border border-white/20">
              <WhatsAppIcon className="size-5" />
            </a>
            <button
              type="button"
              onClick={() => openEnquiry({ vehicle: { slug, title } })}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-ink"
            >
              <MessageSquareText aria-hidden className="size-4" /> Enquire
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
