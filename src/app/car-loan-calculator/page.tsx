import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { CalendarClock, FileText, Percent, Sparkles } from "lucide-react";
import { scenes } from "@/data/vehicles";

import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProcessTimeline } from "@/components/ui/ProcessTimeline";
import { Reveal } from "@/components/ui/Reveal";
import { LoanCalculator } from "@/components/LoanCalculator";
import { FinanceForm, FormSkeleton } from "@/components/forms/LinkedForms";
import { whatsappLink } from "@/lib/contact";
import { getContact, getSettings } from "@/lib/content";

export const metadata: Metadata = {
  title: "Car Loan Calculator & Bank Asset Finance",
  description:
    "Estimate monthly car loan repayments and review bank asset finance requirements for salaried, self-employed and company applicants.",
};

const requirements = [
  {
    title: "Salaried customers",
    items: [
      "Copy of ID",
      "Copy of KRA PIN certificate",
      "6 months bank statements",
      "6 months M-Pesa statements",
      "3 latest payslips",
      "A letter from employer (contract letter)",
    ],
  },
  {
    title: "Business customers / self-employed",
    items: [
      "Copy of ID",
      "Copy of KRA PIN certificate",
      "6 months bank statements",
      "6 months M-Pesa statements",
      "Business certificate if registered (optional)",
    ],
  },
  {
    title: "Limited companies",
    items: [
      "Copy of ID and PIN",
      "6 months bank statements (company)",
      "6 months M-Pesa statements",
      "Latest CR12",
      "Registration certificate",
      "Company KRA PIN",
      "IDs and KRA PIN copies for directors",
      "Company MEMARTS, or CR1, CR2, CR3 and CR8",
    ],
  },
];

const highlights = [
  { icon: Percent, title: "10–30% deposit", body: "Drive away with a deposit of 10–30% of the vehicle price." },
  { icon: CalendarClock, title: "Up to 60 months", body: "Repay the balance in monthly instalments." },
  { icon: FileText, title: "Up to 100% finance", body: "For employed applicants, depending on net salary; up to 80% for business people." },
];

export default async function LoanPage({ searchParams }: PageProps<"/car-loan-calculator">) {
  const contact = await getContact();
  return (
    <>
      <PageHero
        eyebrow="Bank asset finance"
        title={
          <>
            Car loan <em className="text-silver">calculator</em>
          </>
        }
        intro="Get up to 100% finance for employed people, depending on net salary, and up to 80% for business people—processed by the bank in conjunction with Maridady Motors."
        image={scenes.dashboard}
        imageAlt="A financed car handed over to a Maridady Motors client"
        crumbs={[{ label: "Home", href: "/" }, { label: "Finance" }]}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#apply">Apply for finance</ButtonLink>
          <ButtonLink href="#calculator" variant="outline">
            Estimate repayments
          </ButtonLink>
        </div>
      </PageHero>

      <section aria-label="Finance at a glance" className="border-b hairline">
        <ul className="container-luxe grid divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {highlights.map((h) => (
            <li key={h.title} className="flex items-start gap-4 py-8 sm:px-8 sm:first:pl-0">
              <h.icon aria-hidden className="mt-1 size-5 shrink-0 text-brand-orange-light" strokeWidth={1.5} />
              <div>
                <p className="font-display text-3xl">{h.title}</p>
                <p className="mt-1 text-sm text-mist">{h.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="calculator" className="scroll-mt-24 py-20 sm:py-28">
        <div className="container-luxe">
          <LoanCalculator start={(await getSettings()).estimate} />
        </div>
      </section>

      <section className="container-luxe pb-20 sm:pb-28">
        <Reveal className="overflow-hidden rounded-[1.5rem]">
          <Image
            src="/images/site/asset-finance.jpg"
            alt="Asset finance approved banner from the Maridady Motors bank asset finance page"
            width={1200}
            height={378}
            sizes="(min-width: 1536px) 85rem, 100vw"
            className="h-auto w-full"
          />
        </Reveal>
      </section>

      <section id="apply" className="scroll-mt-24 border-t hairline bg-charcoal py-24 sm:py-32">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div>
            <SectionHeading
              eyebrow="Apply for finance"
              title="Get a finance quote"
              intro="We arrange financing for salaried individuals, businesses and the self-employed through a network of financiers. Tell us about the car and your plan, and the team will come back with options."
            />
            <div className="mt-10 rounded-[1.25rem] border border-white/10 bg-ink p-7">
              <Sparkles aria-hidden className="size-5 text-brand-orange-light" strokeWidth={1.5} />
              <h3 className="mt-5 font-display text-2xl">Flexi-Pay</h3>
              <p className="mt-3 text-sm leading-relaxed text-mist">
                When none of the formal financing models suits you, Flexi-Pay is a tailor-made plan built around your
                needs, for example a bonus or lump sum you expect in six months.
              </p>
            </div>
          </div>
          <Suspense fallback={<FormSkeleton rows={10} />}>
            <FinanceForm searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <section className="border-y hairline bg-charcoal py-24 sm:py-32">
        <div className="container-luxe">
          <SectionHeading eyebrow="Requirements" title="Documents the bank will ask for" />
          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {requirements.map((r, i) => (
              <Reveal key={r.title} delay={i * 0.08} className="rounded-[1.25rem] border border-white/10 bg-ink p-8">
                <FileText aria-hidden className="size-6 text-silver" strokeWidth={1.5} />
                <h3 className="mt-6 font-display text-3xl">{r.title}</h3>
                <ul className="mt-6 space-y-3 text-sm text-silver">
                  {r.items.map((it) => (
                    <li key={it} className="flex gap-3 border-b border-white/5 pb-3 last:border-0">
                      <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-mist" />
                      {it}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 sm:py-32">
        <div className="container-luxe grid gap-16 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <SectionHeading
            eyebrow="Procedure"
            title="How bank asset finance works"
            intro={
              <>
                Send all documents to WhatsApp{" "}
                <a href={whatsappLink(contact, "Hello Maridady Motors, I'd like to send my documents for bank asset finance.")} target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4">
                  {contact.whatsapp}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${contact.email}`} className="text-white underline underline-offset-4">
                  {contact.email}
                </a>
                .
              </>
            }
          />
          <ProcessTimeline
            steps={[
              { title: "Bank statement", body: <p>Get your bank statement by visiting your bank, or online if you have access.</p> },
              { title: "M-Pesa statement", body: <p>Dial *234#, choose M-Pesa information and follow the prompts to have the statement sent to your email.</p> },
              { title: "Send documents", body: <p>Send all the documents to Maridady Motors on WhatsApp or by email.</p> },
              { title: "Processing", body: <p>Processing is done by the bank in conjunction with Maridady Motors Limited.</p> },
              { title: "Pay deposit", body: <p>Sign the offer letter at the bank, then pay a deposit of either 20% or 30%, depending on the type of car and the bank.</p> },
              { title: "Processing complete", body: <p>Insurance, tracker, bank processing fee and NTSA ownership transfer are processed.</p> },
              { title: "Get your car", body: <p>The bank issues a release letter and you pick up your car.</p> },
            ]}
          />
        </div>
      </section>
    </>
  );
}
