import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { business, dealerNav, primaryNav } from "@/lib/site";
import { Logo } from "./Logo";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { NewsletterForm } from "./NewsletterForm";
import { telHref, whatsappLink } from "@/lib/contact";
import { getContact } from "@/lib/content";
import { isLaunched } from "@/lib/forms/config";
import { mission, values, vision } from "@/data/ethos";

const services = [
  { label: "All Vehicles", href: "/vehicles" },
  { label: "New cars", href: "/vehicles?condition=New" },
  { label: "Used cars", href: "/vehicles?condition=Foreign%20used" },
  { label: "Import on Behalf", href: "/import-on-behalf" },
  { label: "Sale on Behalf", href: "/sale-on-behalf" },
  { label: "Trade-in", href: "/trade-in" },
  { label: "Sell your car", href: "/sell" },
  { label: "Car Loan Calculator", href: "/car-loan-calculator" },
  { label: "Shop", href: "/shop" },
  { label: "Comments & Complaints", href: "/contact#message" },
  { label: "Saved vehicles", href: "/saved" },
  { label: "Track a request", href: "/track" },
  { label: "Customer reviews", href: "/reviews" },
  { label: "Book an appointment", href: "/book-appointment" },
  { label: "Car alerts", href: "/car-alerts" },
  { label: "Car Carrier", href: "/car-carrier" },
  { label: "Give us a referral", href: "/referral" },
  { label: "Review your car", href: "/review-your-car" },
  { label: "Our team", href: "/team" },
];

export async function Footer() {
  const contact = await getContact();
  const launched = isLaunched();
  return (
    <footer className="border-t hairline bg-ink">
      <div className="container-luxe">
        <div className="grid gap-14 py-20 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-3">
            <Logo />
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-mist">
              Vehicles for sale, importation on behalf and sale on behalf, from Ridgeways, Nairobi.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={whatsappLink(contact, "Hello Maridady Motors, I would like to make an enquiry.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-brand-orange px-5 py-3 text-[0.8125rem] font-semibold text-ink transition-colors hover:bg-brand-orange-light"
              >
                <WhatsAppIcon className="size-4" /> WhatsApp
              </a>
              {contact.social.map((sn) => (
                <a
                  key={sn.href}
                  href={sn.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-4 py-3 text-[0.8125rem] font-semibold transition-colors hover:border-white"
                >
                  {sn.label} <ArrowUpRight aria-hidden className="size-3.5" />
                </a>
              ))}
            </div>
          </div>

          <FooterColumn title="Explore" links={[{ label: "Home", href: "/" }, ...primaryNav]} />
          <FooterColumn title="Services" links={services} />
          <FooterColumn title="Dealers" links={dealerNav} />

          <div className="lg:col-span-3">
            <h2 className="eyebrow text-mist">Visit &amp; contact</h2>
            <ul className="mt-6 space-y-4 text-sm text-silver">
              <li className="flex gap-3">
                <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-mist" />
                <a href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  {contact.addressLines.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </a>
              </li>
              <li className="flex gap-3">
                <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-mist" />
                <a href={telHref(contact.phone)} className="hover:text-white">
                  {contact.phone}
                </a>
              </li>
              <li className="flex gap-3">
                <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-mist" />
                <a href={`mailto:${contact.email}`} className="hover:text-white">
                  {contact.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="grid gap-10 border-t hairline py-12 md:grid-cols-2">
          <NewsletterForm />
          <p className="text-sm leading-relaxed text-mist md:max-w-md md:justify-self-end">
            Dealers and private sellers can{" "}
            <Link href="/account" className="text-silver underline underline-offset-4 hover:text-white">
              create a free account
            </Link>{" "}
            to post vehicles{launched ? " for the Maridady Motors team to check and publish." : " for the owner of this concept site to review."}
          </p>
        </div>

        <div className="grid gap-8 border-t hairline py-10 text-sm md:grid-cols-3">
          <p><span className="eyebrow block text-mist">Our vision</span><span className="mt-2 block text-silver">{vision}</span></p>
          <p><span className="eyebrow block text-mist">Our mission</span><span className="mt-2 block text-silver">{mission}</span></p>
          <div>
            <Link href="/about#values" className="eyebrow block text-mist hover:text-white">Our values</Link>
            <ol className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-silver">
              {values.map((v, i) => <li key={v.title}>{i + 1}. {v.title}</li>)}
            </ol>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t hairline py-8 text-xs leading-relaxed text-mist md:flex-row md:items-start md:justify-between">
          {launched ? (
            <p className="max-w-3xl">
              <strong className="font-semibold text-silver">{business.legalName}.</strong> Prices and availability can change; please confirm with
              our team before you buy.
            </p>
          ) : (
            <p className="max-w-3xl">
              <strong className="font-semibold text-silver">Concept redesign for {business.legalName}.</strong> A preview of the new website,
              not yet the official site. Prices and availability must be confirmed with Maridady Motors. Official website:{" "}
              <a href={business.liveSite} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
                maridadymotors.com
              </a>
              .
            </p>
          )}
          <p className="shrink-0">
            <Link href="/terms" className="underline hover:text-white">
              Terms
            </Link>{" "}
            ·{" "}
            <Link href="/privacy" className="underline hover:text-white">
              Privacy
            </Link>{" "}
            · {launched ? `© 2026 ${business.legalName}` : "Concept design · 2026"}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div className="lg:col-span-2">
      <h2 className="eyebrow text-mist">{title}</h2>
      <ul className="mt-6 space-y-3 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-silver transition-colors hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
