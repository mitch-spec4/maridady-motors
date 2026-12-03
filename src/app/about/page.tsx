import type { Metadata } from "next";
import Image from "next/image";
import { scenes } from "@/data/vehicles";

import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { getContact } from "@/lib/content";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Maridady Motors sells and imports quality cars from Japan, with financing, a SACCO and a driving academy. Over 5,000 cars imported and delivered. Head office on Kiambu Road, Ridgeways, Nairobi.",
};

const services = ["Car sales", "Imports from Japan", "Financing", "SACCO", "Smart Cab", "Driving Academy"];

const values = [
  { title: "Honesty & integrity", body: "Being truthful and doing the right thing even when it's hard." },
  { title: "Excellence in service", body: "Good is not enough where better is possible." },
  { title: "Continuous learning", body: "Improving every day and learning from our past mistakes." },
  { title: "Team work", body: "Developing and harnessing everyone's potential." },
  { title: "Innovation", body: "We exist to solve problems and meet needs in the auto industry." },
  { title: "Hope & optimism", body: "A beacon of hope and positive energy to the world around us." },
  { title: "Love & empathy", body: "Treating people the way we would like to be treated." },
  { title: "Respect & dignity", body: "Upholding the dignity of every human being." },
];

const photos = [
  { src: "/images/site/award-1.jpg", alt: "Rafiki Microfinance Bank award: outstanding auto-dealer of the year 2014, first runners up" },
  { src: "/images/site/award-2.jpg", alt: "Top 100 award, 2019" },
  { src: "/images/site/award-3.jpg", alt: "Brand of the year award" },
  { src: "/images/site/award-6.jpg", alt: "Diaspora award for professional excellence in imports and car dealership" },
];

export default async function AboutPage() {
  const contact = await getContact();
  return (
    <>
      <PageHero
        eyebrow="About us"
        title={
          <>
            Welcome to <em className="text-silver">Maridady Motors</em>
          </>
        }
        intro="You deserve the best. Find your best car, at the best price – from a dealer that has imported and delivered over 5,000 cars."
        image={scenes.heroAlt}
        imageAlt="A Maridady Motors client receiving a Honda Vezel"
        crumbs={[{ label: "Home", href: "/" }, { label: "About us" }]}
      />

      <section className="py-24 sm:py-32">
        <div className="container-luxe grid items-center gap-16 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
          <div>
            <SectionHeading
              eyebrow="Who we are"
              title="Built on trusting the process"
              intro={
                <>
                  Our founder, Eric, got into the auto industry as a student, creating car ads and finding buyers. In
                  2012 he settled as a full-time car dealer and registered the first Maridady brand. More than fifteen
                  years after importing his first car to resell, over 5,000 cars have been safely imported and delivered.
                </>
              }
            />
            <p className="mt-8 max-w-2xl leading-relaxed text-silver">
              Maridady comes from the Swahili word for beautiful. Our logo is a butterfly: it starts as a tiny egg and
              becomes an ugly worm before it turns into a beautiful butterfly – a reminder to keep trusting the process.
            </p>
            <p className="mt-4 text-xs text-mist">From the About Us page of the Maridady Motors website. Right: some of our awards.</p>
          </div>
          <Reveal>
            <ul className="mx-auto grid max-w-[28rem] grid-cols-2 gap-3 sm:gap-4">
              {photos.map((p, i) => (
                <li key={p.src} className={i % 2 === 1 ? "mt-8" : ""}>
                  <Image
                    src={p.src}
                    alt={p.alt}
                    width={228}
                    height={228}
                    sizes="(min-width: 640px) 228px, 45vw"
                    className="aspect-square w-full rounded-2xl object-cover"
                  />
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="border-y hairline bg-charcoal py-24 sm:py-32">
        <div className="container-luxe grid gap-6 lg:grid-cols-3">
          <Reveal className="rounded-[1.5rem] border border-white/10 bg-ink p-8 sm:p-10">
            <p className="eyebrow text-mist">What we do</p>
            <p className="mt-6 font-display text-3xl leading-snug">
              We sell and import quality cars, and help you finance, insure and drive them.
            </p>
            <ul className="mt-8 flex flex-wrap gap-2">
              {services.map((s) => (
                <li key={s} className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-silver">
                  {s}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08} className="rounded-[1.5rem] border border-white/10 bg-ink p-8 sm:p-10">
            <p className="eyebrow text-mist">Our mission</p>
            <p className="mt-6 font-display text-3xl leading-snug">
              To deliver high quality cars and auto solutions at the lowest prices possible, while creating a win-for-all
              business that improves people&apos;s lives.
            </p>
          </Reveal>
          <Reveal delay={0.16} className="rounded-[1.5rem] border border-white/10 bg-ink p-8 sm:p-10">
            <p className="eyebrow text-mist">Our vision</p>
            <p className="mt-6 font-display text-3xl leading-snug">
              To be the most trusted car dealer in Kenya.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="py-24 sm:py-32">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Our values"
            title="What we stand for"
          />
          <ul className="mt-14 grid gap-px overflow-hidden rounded-[1.25rem] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <Reveal as="li" key={v.title} delay={i * 0.06} className="bg-ink p-8">
                <p className="font-display text-5xl text-mist">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-8 font-display text-3xl">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mist">{v.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t hairline py-24 text-center sm:py-28">
        <div className="container-luxe">
          <SectionHeading align="center" eyebrow="Get in touch" title="Visit us in Ridgeways" intro={contact.addressShort} />
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/contact">Contact us</ButtonLink>
            <ButtonLink href="/vehicles" variant="outline">
              Browse vehicles
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
