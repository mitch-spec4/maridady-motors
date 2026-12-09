import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contentPages } from "@/data/pages";

import Link from "next/link";
import { contactFields, documentSlots, investmentFields, saccoFields, trainingFields } from "@/lib/forms/definitions";
import { Opportunities } from "@/components/invest/Opportunities";
import type { FieldConfig, FormKind } from "@/lib/forms/types";
import { PageHero } from "@/components/ui/PageHero";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { whatsappLink } from "@/lib/contact";
import { getContact } from "@/lib/content";

const find = (slug: string) => contentPages.find((p) => p.slug === slug);

/** Each service keeps the form it had on the original site. */
const forms: Record<string, { kind: FormKind; heading: string; fields: FieldConfig[]; submit: string; topic: string }> = {
  "importers-club": { kind: "investment", heading: "Register to invest", fields: investmentFields("Importers Club (import to sell)"), submit: "Register interest", topic: "Importers Club" },
  "smart-cab": { kind: "investment", heading: "Register to invest", fields: investmentFields("Smart Cab (import to lease)"), submit: "Register interest", topic: "Smart Cab / Import to Lease" },
  sacco: { kind: "sacco", heading: "Open a SACCO account", fields: saccoFields, submit: "Apply to join", topic: "SACCO" },
  "driving-school": { kind: "training", heading: "Book driving lessons", fields: trainingFields, submit: "Book lessons", topic: "Driving Academy" },
};

export async function generateStaticParams() {
  return contentPages.map((p) => ({ page: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[page]">): Promise<Metadata> {
  const p = find((await params).page);
  return p ? { title: p.title, description: p.intro } : {};
}

export default async function ServicePage({ params }: PageProps<"/[page]">) {
  const contact = await getContact();
  const p = find((await params).page);
  if (!p) notFound();
  const form = forms[p.slug];
  return (
    <>
      <PageHero eyebrow={p.eyebrow} title={p.title} intro={p.intro} image={p.image} imageAlt="" crumbs={[{ label: "Home", href: "/" }, { label: p.title }]} />
      <section className="py-20 sm:py-28">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          {/* Content copied from the existing Maridady website (trusted, not user input) */}
          <div className="rich-html" dangerouslySetInnerHTML={{ __html: p.html }} />
          <aside className="h-fit rounded-lg border border-white/10 bg-charcoal p-8 lg:sticky lg:top-28">
            <h2 className="font-display text-3xl">{form?.heading ?? `Ask about ${p.title}`}</h2>
            <EnquiryForm
              kind={form?.kind ?? "contact"}
              subject={`${p.title}: ${form?.heading ?? "enquiry"}`}
              fields={form?.fields ?? contactFields}
              submitLabel={form?.submit ?? "Send enquiry"}
              documents={form && documentSlots[form.kind]}
              className="mt-6"
            />
            {form && (
              <Link href={`/book-appointment?topic=${encodeURIComponent(form.topic)}`} className="mt-6 block text-sm font-semibold underline underline-offset-4">
                Or book an appointment with the team
              </Link>
            )}
            <a href={whatsappLink(contact, `Hi, I'd like to know more about ${p.title}.`)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-sm font-semibold underline underline-offset-4">
              Or chat with us on WhatsApp
            </a>
          </aside>
        </div>
      </section>
      {p.slug === "importers-club" && <Opportunities />}
    </>
  );
}
