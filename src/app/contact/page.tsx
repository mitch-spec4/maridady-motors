import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { scenes } from "@/data/vehicles";
import { business } from "@/lib/site";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { contactFields } from "@/lib/forms/definitions";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { telHref, whatsappLink } from "@/lib/contact";
import { getContact } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContact();
  return {
    title: "Contact Us",
    description: `Contact Maridady Motors on ${c.phone} or ${c.email}, or visit our head office on ${c.addressShort}.`,
  };
}

export default async function ContactPage() {
  const contact = await getContact();
  const cards = [
    { icon: Phone, label: "Call", value: contact.phone, href: telHref(contact.phone) },
    {
      icon: WhatsAppIcon,
      label: "WhatsApp",
      value: contact.whatsapp,
      href: whatsappLink(contact, "Hello Maridady Motors, I would like to make an enquiry."),
      external: true,
    },
    { icon: Mail, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { icon: MapPin, label: "Directions", value: "Open in Google Maps", href: contact.mapsUrl, external: true },
  ];
  return (
    <>
      <PageHero
        eyebrow="Contact us"
        title={
          <>
            Visit us in <em className="text-silver">Ridgeways</em>
          </>
        }
        intro="Speak with the sales team about a vehicle, importation, sale on behalf or bank asset finance."
        image={scenes.pajeroWhite}
        imageAlt="Mitsubishi Outlander from the Maridady Motors Importers Club"
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />

      <section className="py-20 sm:py-28">
        <div className="container-luxe">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((c, i) => (
              <Reveal as="li" key={c.label} delay={i * 0.06}>
                <a
                  href={c.href}
                  {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group flex h-full flex-col justify-between gap-10 rounded-lg border border-white/10 bg-charcoal p-6 transition-colors hover:border-white/40"
                >
                  <div className="flex items-center justify-between">
                    <c.icon aria-hidden className="size-5 text-silver" />
                    <ArrowUpRight aria-hidden className="size-4 text-mist transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-mist">{c.label}</p>
                    <p className="mt-1 break-words font-semibold">{c.value}</p>
                  </div>
                </a>
              </Reveal>
            ))}
          </ul>

          <div className="mt-16 grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
            <div>
              <h2 className="font-display text-4xl sm:text-5xl">Our location</h2>
              <address className="mt-6 not-italic leading-relaxed text-silver">
                {business.legalName}
                {contact.addressLines.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
                <span className="mt-2 block text-sm text-mist">{contact.postalAddress}</span>
              </address>
              <h3 className="mt-10 eyebrow text-mist">Departments</h3>
              <dl className="mt-4 divide-y divide-white/10 border-y border-white/10 text-sm">
                {contact.departments.map((d) => (
                  <div key={d.label} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
                    <dt className="font-semibold">{d.label}</dt>
                    <dd className="flex flex-wrap gap-x-4 text-silver">
                      {"phone" in d && d.phone && (
                        <a href={`tel:+254${d.phone.replace(/\s/g, "").slice(1)}`} className="hover:text-white">
                          {d.phone}
                        </a>
                      )}
                      <a href={`mailto:${d.email}`} className="break-all hover:text-white">
                        {d.email}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 flex flex-wrap gap-2 text-sm">
                {contact.social.map((s) => (
                  <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="rounded-md border border-white/15 px-4 py-2 text-silver hover:border-white hover:text-white">
                    {s.label}
                  </a>
                ))}
                <Link href="/book-appointment" className="rounded-md border border-white/15 px-4 py-2 text-silver hover:border-white hover:text-white">
                  Book an appointment
                </Link>
              </p>
              <a
                href={contact.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative mt-8 block overflow-hidden rounded-lg border border-white/10"
              >
                {/* Stylised map placeholder: avoids loading third-party map embeds. */}
                <div
                  aria-hidden
                  className="aspect-[4/3] bg-charcoal"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(32deg, transparent 47%, rgba(255,255,255,.18) 47.5%, rgba(255,255,255,.18) 49%, transparent 49.5%), linear-gradient(-58deg, transparent 58%, rgba(255,255,255,.12) 58.5%, rgba(255,255,255,.12) 59.5%, transparent 60%)",
                    backgroundSize: "28px 28px, 28px 28px, 100% 100%, 100% 100%",
                  }}
                />
                <div className="absolute inset-0 grid place-items-center">
                  <span className="flex flex-col items-center gap-3">
                    <span className="grid size-14 place-items-center rounded-full bg-white text-ink">
                      <MapPin aria-hidden className="size-6" />
                    </span>
                    <span className="rounded-md bg-ink/80 px-4 py-2 text-xs font-semibold backdrop-blur">
                      Kiambu Road · Ridgeways — open in Google Maps
                    </span>
                  </span>
                </div>
              </a>
            </div>

            <div id="message" className="scroll-mt-28 rounded-lg border border-white/10 bg-charcoal p-6 sm:p-10">
              <h2 className="font-display text-4xl">Leave a message</h2>
              <p className="mt-2 text-sm text-mist">We will use your details only to respond to your enquiry. For comments and complaints, choose &ldquo;Comment or complaint&rdquo; as the subject.</p>
              <EnquiryForm kind="contact" className="mt-8" subject="Website enquiry" fields={contactFields} submitLabel="Send message" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
