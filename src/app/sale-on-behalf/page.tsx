import type { Metadata } from "next";
import { Camera, ClipboardCheck, MessagesSquare, ShieldCheck } from "lucide-react";
import { scenes } from "@/data/vehicles";

import { PageHero } from "@/components/ui/PageHero";
import { ProcessTimeline } from "@/components/ui/ProcessTimeline";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Reveal } from "@/components/ui/Reveal";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { documentSlots, saleFields } from "@/lib/forms/definitions";
import { telHref, whatsappLink } from "@/lib/contact";
import { getContact } from "@/lib/content";

export const metadata: Metadata = {
  title: "Sale on Behalf",
  description:
    "Sell your car through Maridady Motors in Ridgeways, Nairobi. Submit your vehicle details and let the team present it to buyers.",
};

const benefits = [
  {
    icon: MessagesSquare,
    title: "Enquiries handled for you",
    body: "Buyers contact the dealership rather than calling your personal number at all hours.",
  },
  {
    icon: Camera,
    title: "Presented to buyers",
    body: "Your vehicle is listed alongside the dealership's stock where buyers are already searching.",
  },
  {
    icon: ClipboardCheck,
    title: "Option to feature",
    body: "Boost a listing to featured so it stays at the top of its category for 15 or 30 days.",
  },
  {
    icon: ShieldCheck,
    title: "A central location",
    body: "Viewings can be arranged through an established dealership in Ridgeways.",
  },
];

export default async function SalePage() {
  const contact = await getContact();
  return (
    <>
      <PageHero
        eyebrow="Sale on behalf"
        title={
          <>
            Sell your car <em className="text-silver">with Maridady</em>
          </>
        }
        intro="Maridady Motors sells vehicles on behalf of their owners. Share your car's details and the team will be in touch to discuss listing it."
        image={scenes.landCruiserBeige}
        imageAlt="A Maridady Motors client handing over keys at the showroom"
        crumbs={[{ label: "Home", href: "/" }, { label: "Sale on behalf" }]}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#submit-vehicle">Submit your vehicle</ButtonLink>
          <ButtonLink href={whatsappLink(contact, "Hello Maridady Motors, I'd like to sell my car through you.")} variant="outline">
            Ask on WhatsApp
          </ButtonLink>
        </div>
      </PageHero>

      <section className="py-24 sm:py-32">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Why sell through a dealer"
            title="Less hassle, better presentation"
            intro="Hand the car to the team and they present it to buyers for you, or post it yourself from your account."
          />
          <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b, i) => (
              <Reveal as="li" key={b.title} delay={i * 0.06} className="rounded-lg border border-white/10 bg-charcoal p-7">
                <b.icon aria-hidden className="size-6 text-silver" strokeWidth={1.5} />
                <h3 className="mt-8 font-display text-2xl">{b.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mist">{b.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y hairline bg-charcoal py-24 sm:py-32">
        <div className="container-luxe grid gap-16 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div>
            <SectionHeading eyebrow="How it works" title="From submission to sale" />
            <Notice className="mt-10" title="Process to be confirmed">
              The live website does not publish a detailed sale-on-behalf process, commission or terms. The steps here
              are a proposed outline for Maridady Motors to confirm.
            </Notice>
          </div>
          <ProcessTimeline
            steps={[
              { title: "Submit your vehicle", body: <p>Share the make, model, year, mileage, condition and your asking price using the form below, by WhatsApp or by email.</p> },
              { title: "We get in touch", body: <p>The sales team contacts you to discuss the vehicle, pricing guidance and how it will be listed.</p> },
              { title: "Listing and enquiries", body: <p>Your car is listed and buyer enquiries are handled by the dealership. Optionally boost the listing to featured.</p> },
              { title: "Viewing and handover", body: <p>Viewings and the sale are coordinated with you, followed by the NTSA transfer of ownership.</p> },
            ]}
          />
        </div>
      </section>

      <section id="submit-vehicle" className="scroll-mt-24 bg-white py-24 text-ink sm:py-32">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div>
            <SectionHeading
              tone="light"
              eyebrow="Vehicle submission"
              title="Tell us about your car"
              intro="Clear, honest details help the team give accurate guidance."
            />
            <p className="mt-8 text-sm text-graphite">
              Prefer to talk? Call{" "}
              <a href={telHref(contact.phone)} className="font-semibold text-ink underline underline-offset-4">
                {contact.phone}
              </a>
              .
            </p>
          </div>
          <EnquiryForm kind="sale" tone="light" subject="Sale on behalf — vehicle submission" fields={saleFields} submitLabel="Submit vehicle details" photos documents={documentSlots.sale} />
        </div>
      </section>

      <section className="py-24 text-center sm:py-28">
        <div className="container-luxe">
          <SectionHeading align="center" eyebrow="Ready when you are" title="Talk to the sales team today" />
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <ButtonLink href={whatsappLink(contact, "Hello Maridady Motors, I'd like to sell my car through you.")}>WhatsApp us</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Contact details
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
