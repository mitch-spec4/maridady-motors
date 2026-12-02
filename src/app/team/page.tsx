import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { team } from "@/data/team";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Our Team",
  description: "Meet the Maridady Motors team: sales, imports, finance, investment and marketing, led by founder Eric Mwangi.",
};

const initials = (name: string) =>
  name
    .replace(/^Sir\s+/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

export default function TeamPage() {
  const [founder, ...rest] = team;
  return (
    <>
      <PageHero
        eyebrow="Our team"
        title={
          <>
            The people behind <em className="text-silver">Maridady</em>
          </>
        }
        intro="Sales, imports, finance, investment and marketing: the team that takes every client from first enquiry to the keys."
        image={scenes.heroAlt}
        imageAlt="Maridady Motors team handing over a car to a client"
        crumbs={[{ label: "Home", href: "/" }, { label: "About", href: "/about" }, { label: "Our team" }]}
      />

      <section className="py-20 sm:py-28">
        <div className="container-luxe">
          <Reveal className="grid gap-10 rounded-[1.5rem] border border-white/10 bg-charcoal p-8 sm:p-12 lg:grid-cols-[auto_1fr] lg:items-center">
            <span aria-hidden className="grid size-28 place-items-center rounded-full bg-brand-orange font-display text-5xl text-white">
              {initials(founder.name)}
            </span>
            <div>
              <p className="eyebrow text-mist">{founder.role}</p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl">{founder.name}</h2>
              <p className="mt-5 max-w-3xl leading-relaxed text-silver">{founder.bio}</p>
            </div>
          </Reveal>

          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((m, i) => (
              <Reveal as="li" key={m.name} delay={(i % 3) * 0.06} className="flex flex-col rounded-[1.25rem] border border-white/10 p-7">
                <span aria-hidden className="grid size-14 place-items-center rounded-full border border-white/15 font-display text-2xl text-brand-orange-light">
                  {initials(m.name)}
                </span>
                <h3 className="mt-6 font-display text-3xl">{m.name}</h3>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-mist">{m.role}</p>
                <p className="mt-4 text-sm leading-relaxed text-silver">{m.bio}</p>
              </Reveal>
            ))}
          </ul>

          <div className="mt-14 flex flex-wrap gap-3">
            <ButtonLink href="/book-appointment">Book an appointment</ButtonLink>
            <ButtonLink href="/about" variant="outline">
              Our story
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
