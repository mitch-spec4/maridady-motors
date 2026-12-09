import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { opportunities, opportunityName } from "@/data/investments";
import { contentPages } from "@/data/pages";
import { documentSlots, investmentFields, quickEnquiryFields } from "@/lib/forms/definitions";
import { PageHero } from "@/components/ui/PageHero";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { opportunityFacts } from "@/components/invest/Opportunities";

const find = (slug: string) => opportunities.find((o) => o.slug === slug);

export function generateStaticParams() {
  return opportunities.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }: PageProps<"/importers-club/[slug]">): Promise<Metadata> {
  const o = find((await params).slug);
  return o ? { title: `Import to sell: ${opportunityName(o)}`, description: `Invest in importing a ${opportunityName(o)} with the Maridady Importers Club.` } : {};
}

export default async function OpportunityPage({ params }: PageProps<"/importers-club/[slug]">) {
  const o = find((await params).slug);
  if (!o) notFound();
  const name = opportunityName(o);
  const specs: [string, string | undefined][] = [["Make", o.make], ["Model", o.model], ["Year of manufacture", String(o.year)], ["Drive type", o.drive], ["Fuel type", o.fuel], ["Transmission", o.transmission]];
  return (
    <>
      <PageHero
        eyebrow="Importers Club · import to sell"
        title={name}
        intro="Fund the import of this car, Maridady sells it, and you earn a return on every cycle."
        image={contentPages.find((p) => p.slug === "importers-club")!.image}
        imageAlt=""
        crumbs={[{ label: "Home", href: "/" }, { label: "Importers Club", href: "/importers-club" }, { label: name }]}
      />
      <section className="py-20 sm:py-28">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div>
            <h2 className="font-display text-3xl">Car details</h2>
            <dl className="mt-6 divide-y divide-white/10 border-y border-white/10 text-sm">
              {[...specs.filter((s): s is [string, string] => Boolean(s[1])), ...opportunityFacts(o)].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="text-mist">{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-mist">Figures follow the programme terms and are confirmed in your investor contract.</p>
            <h2 className="mt-14 font-display text-3xl">Enquire</h2>
            <EnquiryForm kind="quick" subject={`Importers Club: ${name}`} fields={quickEnquiryFields(`I have a question about investing in the ${name}.`)} submitLabel="Send enquiry" className="mt-6" />
          </div>
          <div id="register" className="h-fit scroll-mt-28 rounded-lg border border-white/10 bg-charcoal p-8">
            <h2 className="font-display text-3xl">Register to invest</h2>
            <EnquiryForm
              kind="investment"
              subject={`Importers Club registration: ${name}`}
              fields={investmentFields("Importers Club (import to sell)", name)}
              documents={documentSlots.investment}
              submitLabel="Click to register"
              className="mt-6"
            />
            <Link href="/importers-club#opportunities" className="mt-6 inline-block text-sm font-semibold underline underline-offset-4">
              See all opportunities
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
