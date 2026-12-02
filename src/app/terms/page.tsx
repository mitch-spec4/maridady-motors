import type { Metadata } from "next";
import Link from "next/link";
import { business } from "@/lib/site";
import { scenes } from "@/data/vehicles";
import { PageHero } from "@/components/ui/PageHero";
import { Notice } from "@/components/ui/Notice";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for using this independent concept website, its accounts and its vehicle listings.",
};

const sections: { title: string; body: React.ReactNode }[] = [
  {
    title: "This is a concept website",
    body: (
      <p>
        This site is an independent redesign concept. It is not operated by, endorsed by or affiliated with {business.legalName}, and nothing on
        it is an offer from Maridady Motors. {business.legalName} has not published its own terms on its website, and these terms do not replace
        any it may introduce.
      </p>
    ),
  },
  {
    title: "Vehicle information",
    body: (
      <p>
        Prices, mileage and availability of listed vehicles may change. Nothing here creates a contract of sale; confirm every detail and inspect any vehicle before you pay
        anyone.
      </p>
    ),
  },
  {
    title: "Accounts and listings",
    body: (
      <>
        <p>
          You can create an account to post vehicles. You agree that you own, or are authorised to sell, each vehicle you list; that your
          details and photos are accurate and are your own to share; and that you will not post anything unlawful, misleading, stolen or
          offensive.
        </p>
        <p>
          The site owner reviews listings before they are published, may edit, refuse or remove any listing, and may close accounts that break
          these terms. Edited listings are reviewed again. You can delete your listings or your account at any time from your account page.
        </p>
      </>
    ),
  },
  {
    title: "Enquiries",
    body: (
      <p>
        Enquiries sent through the forms go to the site owner&apos;s private inbox unless the privacy notice says otherwise. The site owner is not a
        dealer and does not guarantee any seller&apos;s response or any vehicle&apos;s condition.
      </p>
    ),
  },
  {
    title: "Finance estimates",
    body: <p>The loan calculator is an illustration only. It is not a bank financing offer, and real rates, fees and terms are set by the lender.</p>,
  },
  {
    title: "Liability",
    body: (
      <p>
        The site is provided as it is. To the extent the law allows, the site owner is not liable for losses arising from reliance on listings,
        estimates or articles, or from dealings between visitors and sellers. Nothing here limits any right you have under Kenyan consumer law.
      </p>
    ),
  },
  {
    title: "Your data",
    body: (
      <p>
        How personal data is handled is described in the{" "}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-white">
          privacy notice
        </Link>
        .
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={
          <>
            Terms of <em className="text-silver">use</em>
          </>
        }
        intro="The ground rules for using this concept website, its accounts and its listings."
        image={scenes.dashboard}
        imageAlt="Toyota Land Cruiser Prado dashboard from a Maridady Motors listing"
        crumbs={[{ label: "Home", href: "/" }, { label: "Terms" }]}
      />
      <section className="py-20 sm:py-28">
        <div className="container-luxe">
          <div className="mx-auto max-w-2xl">
            <Notice title="Draft for review">
              These terms were written for this concept site, not by a lawyer. Have them reviewed before the site is used for real transactions.
            </Notice>
            <div className="mt-12 space-y-12">
              {sections.map((s) => (
                <div key={s.title}>
                  <h2 className="font-display text-3xl">{s.title}</h2>
                  <div className="mt-4 space-y-4 leading-relaxed text-silver">{s.body}</div>
                </div>
              ))}
            </div>
            <p className="mt-14 text-xs text-mist">Last updated 30 November 2026.</p>
          </div>
        </div>
      </section>
    </>
  );
}
