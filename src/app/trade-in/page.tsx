import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowLeftRight, BadgeCheck, Banknote, ClipboardList } from "lucide-react";
import { scenes } from "@/data/vehicles";

import { PageHero } from "@/components/ui/PageHero";
import { ProcessTimeline } from "@/components/ui/ProcessTimeline";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Reveal } from "@/components/ui/Reveal";
import { FormSkeleton, TradeInForm } from "@/components/forms/LinkedForms";
import { telHref, whatsappLink } from "@/lib/contact";
import { getContact } from "@/lib/content";

export const metadata: Metadata = {
  title: "Trade In Your Car",
  description:
    "Trade in your current car towards a vehicle from Maridady Motors, Ridgeways, Nairobi. Get a valuation and put its value towards your next car.",
};

const benefits = [
  {
    icon: ArrowLeftRight,
    title: "One transaction",
    body: "Hand over your current car and drive away in the next one, without selling privately first.",
  },
  {
    icon: Banknote,
    title: "Value towards your deposit",
    body: "The agreed value of your car goes towards the price, or towards the deposit on a financed vehicle.",
  },
  {
    icon: ClipboardList,
    title: "A clear valuation",
    body: "Your car is inspected and valued, and you see the offer before you decide anything.",
  },
  {
    icon: BadgeCheck,
    title: "Paperwork handled",
    body: "Transfer of ownership is coordinated with you, including cars that still have a loan on them.",
  },
];

export default async function TradeInPage({ searchParams }: PageProps<"/trade-in">) {
  const contact = await getContact();
  const wa = whatsappLink(contact, "Hello Maridady Motors, I'd like to trade in my car. My car is a ");
  return (
    <>
      <PageHero
        eyebrow="Trade-in"
        title={
          <>
            Trade in, <em className="text-silver">trade up</em>
          </>
        }
        intro="Put the value of your current car towards your next one. Tell us about your car and the one you want, and the Maridady team will come back with a valuation."
        image={scenes.tailLight}
        imageAlt="A Maridady Motors client receiving the keys to a new car"
        crumbs={[{ label: "Home", href: "/" }, { label: "Trade-in" }]}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#trade-in-form">Get a valuation</ButtonLink>
          <ButtonLink href="/vehicles" variant="outline">
            Choose your next car
          </ButtonLink>
        </div>
      </PageHero>

      <section className="py-24 sm:py-32">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Why trade in"
            title="The simplest way to change cars"
            intro="Trading in saves you the time and uncertainty of advertising, meeting strangers and negotiating on your own."
          />
          <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b, i) => (
              <Reveal as="li" key={b.title} delay={i * 0.06} className="rounded-[1.25rem] border border-white/10 bg-charcoal p-7">
                <b.icon aria-hidden className="size-6 text-brand-orange-light" strokeWidth={1.5} />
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
            <SectionHeading eyebrow="How it works" title="From valuation to handover" />
            <Notice className="mt-10" title="Process to be confirmed">
              The live Maridady website links to a trade-in service but does not publish its terms. These steps are a
              proposed outline for Maridady Motors to confirm.
            </Notice>
          </div>
          <ProcessTimeline
            steps={[
              { title: "Tell us about both cars", body: <p>Share your car&apos;s details and photos, and the car you want from our stock or to import.</p> },
              { title: "Inspection and valuation", body: <p>Bring the car to Kiambu Road, Ridgeways for an inspection. You receive a written trade-in offer.</p> },
              { title: "Agree the balance", body: <p>The offer is deducted from the price of your next car. Pay the balance in cash or through bank asset finance.</p> },
              { title: "Handover", body: <p>Ownership of both cars is transferred and you drive away in your next car.</p> },
            ]}
          />
        </div>
      </section>

      <section id="trade-in-form" className="scroll-mt-24 bg-white py-24 text-ink sm:py-32">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div>
            <SectionHeading
              tone="light"
              eyebrow="Valuation request"
              title="Tell us about your car"
              intro="Accurate details and a few clear photos help the team give you a realistic offer quickly."
            />
            <p className="mt-8 text-sm text-graphite">
              Prefer to talk? Call{" "}
              <a href={telHref(contact.phone)} className="font-semibold text-ink underline underline-offset-4">
                {contact.phone}
              </a>{" "}
              or{" "}
              <a href={wa} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">
                send us a WhatsApp
              </a>
              .
            </p>
          </div>
          <Suspense fallback={<FormSkeleton light rows={9} />}>
            <TradeInForm searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
