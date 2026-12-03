import type { Metadata } from "next";
import Image from "next/image";
import { Mail, Phone } from "lucide-react";
import { scenes } from "@/data/vehicles";
import { getPublishedCards } from "@/lib/stock/queries";

import { PageHero } from "@/components/ui/PageHero";
import { ProcessTimeline } from "@/components/ui/ProcessTimeline";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { importFields } from "@/lib/forms/definitions";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { telHref } from "@/lib/contact";
import { getContact } from "@/lib/content";

export const metadata: Metadata = {
  title: "Import on Behalf",
  description:
    "Maridady Motors imports cars on behalf of clients from Japan—quotation, payment, shipping, clearing and delivery to your door.",
};

const markets = ["Japan"];

export default async function ImportPage() {
  const contact = await getContact();
  const offers = (await getPublishedCards()).filter((v) => v.importOffer).slice(0, 3);
  return (
    <>
      <PageHero
        eyebrow="Import on behalf"
        title={
          <>
            Importation on <em className="text-silver">your behalf</em>
          </>
        }
        intro="We import cars on behalf of clients, helping you get quality while saving on cost. Choose from ready-for-import cars, or give us the specification and we will search, import, clear and deliver it to your doorstep."
        image={scenes.headlight}
        imageAlt="Maridady Motors clients collecting their newly delivered car"
        crumbs={[{ label: "Home", href: "/" }, { label: "Import on behalf" }]}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#import-enquiry">Request a quotation</ButtonLink>
          <ButtonLink href="/vehicles" variant="outline">
            View cars to import
          </ButtonLink>
        </div>
      </PageHero>

      <section className="border-b hairline">
        <div className="container-luxe grid grid-cols-2 divide-x divide-white/10 lg:grid-cols-4">
          {markets.map((m) => (
            <div key={m} className="px-4 py-8 text-center first:pl-0 sm:py-10">
              <p className="eyebrow text-mist">Source market</p>
              <p className="mt-2 font-display text-2xl sm:text-3xl">{m}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-luxe pt-16 sm:pt-24">
        <Reveal className="overflow-hidden rounded-[1.5rem]">
          <Image
            src="/images/site/import-behalf.jpg"
            alt="Container ship carrying vehicles, from the Maridady Motors import on behalf page"
            width={1200}
            height={378}
            sizes="(min-width: 1536px) 85rem, 100vw"
            className="h-auto w-full"
          />
        </Reveal>
      </section>

      <section className="py-24 sm:py-32">
        <div className="container-luxe grid gap-16 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionHeading
              eyebrow="The process"
              title="Four steps from shortlist to your doorstep"
              intro="With over 15 years of importing experience, Maridady Motors handles each stage of the importation, from sourcing to clearing at the port of Mombasa."
            />
          </div>
          <ProcessTimeline
            steps={[
              {
                title: "Identify your dream car",
                body: (
                  <p>
                    Choose from a wide collection of ready-for-import cars carefully selected from our suppliers
                    in Japan. You can also give us the specifications of the
                    car you need and we will search for it, import it, clear it and deliver it to your doorstep.
                  </p>
                ),
              },
              {
                title: "Request a quotation",
                body: (
                  <>
                    <p>
                      We give you a quotation of the total price to Kenya, including clearing and forwarding to your
                      doorstep.
                    </p>
                    <p>
                      To get an invoice, contact the sales team on{" "}
                      <a className="text-white underline underline-offset-4" href={telHref(contact.phone)}>
                        {contact.phone}
                      </a>
                      , write to{" "}
                      <a className="text-white underline underline-offset-4" href={`mailto:${contact.email}`}>
                        {contact.email}
                      </a>{" "}
                      or visit the Maridady Motors Limited head office on Kiambu Road, Ridgeways.
                    </p>
                  </>
                ),
              },
              {
                title: "Arrange payment",
                body: (
                  <p>
                    Place your order through us and pay the CnF (Cost &amp; Freight) amount by bank transfer, either
                    directly to the overseas supplier or to our company account.
                  </p>
                ),
              },
              {
                title: "Shipping and delivery",
                body: (
                  <p>
                    Sit back and relax while we ship your vehicle to Kenya. Once the car arrives at the port of Mombasa
                    we notify you to pay the balance, which covers clearing and forwarding to your doorstep.
                  </p>
                ),
              },
            ]}
          />
        </div>
      </section>

      {offers.length > 0 && (
        <section className="border-y hairline bg-charcoal py-24 sm:py-28">
          <div className="container-luxe">
            <SectionHeading
              eyebrow="Import offers"
              title="Recent import on behalf listings"
              intro="These listings quoted a total landing cost including Kenyan taxes and delivery to Nairobi."
              action={<ButtonLink href="/vehicles" variant="outline">View all vehicles</ButtonLink>}
            />
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {offers.map((v) => (
                <li key={v.slug}>
                  <VehicleCard vehicle={v} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section id="import-enquiry" className="scroll-mt-24 bg-white py-24 text-ink sm:py-32">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div>
            <SectionHeading
              tone="light"
              eyebrow="Import enquiry"
              title="Tell us about the car you want"
              intro="Share the make, model and budget. A quotation always comes from the Maridady sales team directly."
            />
            <ul className="mt-10 space-y-4 text-sm">
              <li>
                <a href={telHref(contact.phone)} className="inline-flex items-center gap-3 font-semibold hover:underline">
                  <Phone aria-hidden className="size-4" /> {contact.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-3 font-semibold hover:underline">
                  <Mail aria-hidden className="size-4" /> {contact.email}
                </a>
              </li>
            </ul>
          </div>
          <EnquiryForm kind="import" tone="light" subject="Import on behalf enquiry" fields={importFields} submitLabel="Request a quotation" />
        </div>
      </section>
    </>
  );
}
