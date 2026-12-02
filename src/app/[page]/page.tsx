import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contentPages } from "@/data/pages";
import { whatsappUrl } from "@/lib/site";
import { contactFields } from "@/lib/forms/definitions";
import { PageHero } from "@/components/ui/PageHero";
import { EnquiryForm } from "@/components/forms/EnquiryForm";

const find = (slug: string) => contentPages.find((p) => p.slug === slug);

export async function generateStaticParams() {
  return contentPages.map((p) => ({ page: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[page]">): Promise<Metadata> {
  const p = find((await params).page);
  return p ? { title: p.title, description: p.intro } : {};
}

export default async function ServicePage({ params }: PageProps<"/[page]">) {
  const p = find((await params).page);
  if (!p) notFound();
  return (
    <>
      <PageHero eyebrow={p.eyebrow} title={p.title} intro={p.intro} image={p.image} imageAlt="" crumbs={[{ label: "Home", href: "/" }, { label: p.title }]} />
      <section className="py-20 sm:py-28">
        <div className="container-luxe grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          {/* Content copied from the existing Maridady website (trusted, not user input) */}
          <div className="rich-html" dangerouslySetInnerHTML={{ __html: p.html }} />
          <aside className="h-fit rounded-[1.5rem] border border-white/10 bg-charcoal p-8 lg:sticky lg:top-28">
            <h2 className="font-display text-3xl">Ask about {p.title}</h2>
            <EnquiryForm kind="contact" subject={`${p.title} enquiry`} fields={contactFields} submitLabel="Send enquiry" className="mt-6" />
            <a href={whatsappUrl(`Hi, I'd like to know more about ${p.title}.`)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-sm font-semibold underline underline-offset-4">
              Or chat with us on WhatsApp
            </a>
          </aside>
        </div>
      </section>
    </>
  );
}
