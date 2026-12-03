import type { Metadata } from "next";
import { Check, Mail, Phone } from "lucide-react";
import { scenes } from "@/data/vehicles";
import { business, needsConfirmation } from "@/lib/site";
import { formatNumber } from "@/lib/format";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Reveal } from "@/components/ui/Reveal";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { dealerFields } from "@/lib/forms/definitions";
import { telHref, dealersPhone, dealersEmail } from "@/lib/contact";
import { getContact } from "@/lib/content";

export const metadata: Metadata = {
  title: "Partners — Dealers' Corner",
  description:
    "Partner benefits for dealers: unlimited postings, banner adverts, newsletter mentions and listing as an importer on behalf of customers.",
};

const partnerBenefits = [
  "Unlimited posting of cars on the website for 6 months.",
  "Free banner advert and website link on the website for 3 months.",
  "Free company logo featured on all your postings for 3 months.",
  "Free mentions in the weekly newsletter every Friday for 3 months.",
  "Free signboard designed together by the dealer and Maridady (optional, for Kenyan dealers).",
  "Listing as a Maridady partner for the full year, with a link to your website and car stock.",
];

const importerBenefits = [
  "Be listed as an importer in Kenya for customers who want cars from overseas dealers directly (Kenyan dealers).",
  "Be chosen by local customers to import on their behalf once they identify a car overseas.",
];

export default async function PartnersPage() {
  const contact = await getContact();
  return (
    <>
      <PageHero
        eyebrow="Dealers' corner"
        title={
          <>
            Partner with <em className="text-silver">Maridady Motors</em>
          </>
        }
        intro="As a partner you enjoy a range of benefits, from unlimited postings to being listed as an importer on behalf of customers."
        image={scenes.wheel}
        imageAlt="A Maridady Motors handover at the showroom"
        crumbs={[{ label: "Home", href: "/" }, { label: "Dealers" }, { label: "Partners" }]}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#register">Register as a dealer</ButtonLink>
        </div>
      </PageHero>

      <section className="py-24 sm:py-32">
        <div className="container-luxe grid gap-6 lg:grid-cols-2">
          <BenefitCard index="01" title="Full benefits of a partner" items={partnerBenefits} />
          <BenefitCard index="02" title="Listing as importer on behalf of customers" items={importerBenefits} />
        </div>
      </section>

      <section className="border-y hairline bg-charcoal py-24 sm:py-32">
        <div className="container-luxe grid gap-14 lg:grid-cols-2 lg:gap-24">
          <SectionHeading
            eyebrow="Posting information"
            title="Get your stock seen first"
            intro="Featured cars stay in front, at the top of their category, where buyers see them first. That increases engagement and puts your car in front of buyers searching for that model."
          />
          <Reveal>
            <dl className="divide-y divide-white/10 border-y border-white/10">
              <div className="flex items-baseline justify-between gap-6 py-6">
                <dt className="text-silver">Featured boost · 30 days</dt>
                <dd className="font-display text-3xl">KES {formatNumber(business.payment.featured30Days)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-6 py-6">
                <dt className="text-silver">Featured boost · 15 days</dt>
                <dd className="font-display text-3xl">KES {formatNumber(business.payment.featured15Days)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-6 py-6">
                <dt className="text-silver">Partner package (6 months)</dt>
                <dd className="text-right text-sm text-mist">Price not published — confirm with Maridady</dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>

      <section id="register" className="scroll-mt-24 bg-white py-24 text-ink sm:py-32">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div>
            <SectionHeading
              tone="light"
              eyebrow="How to join"
              title="Dealer registration"
              intro="Fill in the dealer form and choose “Premium dealer” as the dealer type to become a partner."
            />
            <ul className="mt-10 space-y-4 text-sm">
              <li>
                <a href={telHref(dealersPhone(contact))} className="inline-flex items-center gap-3 font-semibold hover:underline">
                  <Phone aria-hidden className="size-4" /> {dealersPhone(contact)}
                </a>
              </li>
              <li>
                <a href={`mailto:${dealersEmail(contact)}`} className="inline-flex items-center gap-3 font-semibold hover:underline">
                  <Mail aria-hidden className="size-4" /> {dealersEmail(contact)}
                </a>
              </li>
            </ul>
            <Notice tone="light" title="Needs confirmation" className="mt-8">
              {needsConfirmation.featuredListingPrices}
            </Notice>
          </div>
          <EnquiryForm kind="dealer" tone="light" subject="Dealer registration" fields={dealerFields} submitLabel="Register as a dealer" />
        </div>
      </section>
    </>
  );
}

function BenefitCard({ index, title, items }: { index: string; title: string; items: string[] }) {
  return (
    <Reveal className="rounded-[1.5rem] border border-white/10 bg-charcoal p-8 sm:p-12">
      <p className="font-display text-5xl text-mist">{index}</p>
      <h2 className="mt-6 font-display text-4xl leading-tight">{title}</h2>
      <ul className="mt-8 space-y-4">
        {items.map((i) => (
          <li key={i} className="flex gap-4 text-silver">
            <Check aria-hidden className="mt-1 size-4 shrink-0 text-white" />
            <span className="leading-relaxed">{i}</span>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
