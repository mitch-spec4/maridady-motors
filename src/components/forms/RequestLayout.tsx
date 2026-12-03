import { Check } from "lucide-react";

import { PageHero } from "@/components/ui/PageHero";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { telHref, whatsappLink } from "@/lib/contact";
import { getContact } from "@/lib/content";

type Props = {
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  image: string;
  imageAlt: string;
  crumb: string;
  /** Short reassurance points shown beside the form. */
  points: string[];
  heading: string;
  whatsapp: string;
  children: React.ReactNode;
  extra?: React.ReactNode;
};

/** Page shell for the single-purpose request forms (appointments, offers, alerts, referrals…). */
export async function RequestLayout({ eyebrow, title, intro, image, imageAlt, crumb, points, heading, whatsapp, children, extra }: Props) {
  const contact = await getContact();
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} intro={intro} image={image} imageAlt={imageAlt} crumbs={[{ label: "Home", href: "/" }, { label: crumb }]} />
      <section id="form" className="scroll-mt-24 bg-white py-20 text-ink sm:py-28">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div>
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">{heading}</h2>
            <ul className="mt-8 space-y-4 text-sm text-graphite">
              {points.map((p) => (
                <li key={p} className="flex gap-3">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-orange" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap gap-3 text-sm">
              <a
                href={whatsappLink(contact, whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-3 font-semibold hover:border-ink"
              >
                <WhatsAppIcon className="size-4" /> WhatsApp instead
              </a>
              <a href={telHref(contact.phone)} className="inline-flex items-center rounded-full border border-ink/15 px-5 py-3 font-semibold hover:border-ink">
                Call {contact.phone}
              </a>
            </div>
            {extra}
          </div>
          <div>{children}</div>
        </div>
      </section>
    </>
  );
}
