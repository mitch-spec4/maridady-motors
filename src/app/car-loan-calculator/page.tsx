import type { Metadata } from "next";
import Image from "next/image";
import { FileText } from "lucide-react";
import { scenes } from "@/data/vehicles";
import { business } from "@/lib/site";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProcessTimeline } from "@/components/ui/ProcessTimeline";
import { Reveal } from "@/components/ui/Reveal";
import { LoanCalculator } from "@/components/LoanCalculator";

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

export default function LoanPage() {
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
        imageAlt="Toyota Land Cruiser Prado dashboard from a Maridady Motors listing"
        crumbs={[{ label: "Home", href: "/" }, { label: "Finance" }]}
      />

      <section className="py-20 sm:py-28">
        <div className="container-luxe">
          <LoanCalculator />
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
                <a href={business.phoneHref} className="text-white underline underline-offset-4">
                  0723 75 75 75
                </a>{" "}
                or email{" "}
                <a href={`mailto:${business.email}`} className="text-white underline underline-offset-4">
                  {business.email}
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
