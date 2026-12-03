import type { Metadata } from "next";
import Link from "next/link";
import { business } from "@/lib/site";
import { scenes } from "@/data/vehicles";
import { PageHero } from "@/components/ui/PageHero";
import { Notice } from "@/components/ui/Notice";
import { isLaunched } from "@/lib/forms/config";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for using this website, its accounts and its vehicle listings.",
};

const sections = (live: boolean): { title: string; body: React.ReactNode }[] => [
  live
    ? {
        title: "About these terms",
        body: (
          <p>
            This website is run by {business.legalName} (&ldquo;Maridady Motors&rdquo;, &ldquo;we&rdquo;). These terms apply when you use the
            website, create an account or post a vehicle.
          </p>
        ),
      }
    : {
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
          {live ? "We review" : "The site owner reviews"} listings before they are published, may edit, refuse or remove any listing, and may close accounts that break
          these terms. Edited listings are reviewed again. You can delete your listings or your account at any time from your account page.
        </p>
        <p>
          Posting a vehicle may carry a one-off listing fee, and featured placement and dealer plans are optional paid extras. The price is always shown before you pay, and
          payments are made by M-Pesa. A listing fee covers that listing: if it needs changes, you can edit it and send it back without paying again. You can ask for a
          refund from the payment receipt.
        </p>
      </>
    ),
  },
  {
    title: "Enquiries",
    body: live ? (
      <p>
        Enquiries sent through the forms are emailed to our team. Listings posted by private sellers and other dealers are their own: we check them
        before publishing, but inspect any vehicle and its documents before you pay.
      </p>
    ) : (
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
        The site is provided as it is. To the extent the law allows, {live ? "we are" : "the site owner is"} not liable for losses arising from reliance on listings,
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
  const live = isLaunched();
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={
          <>
            Terms of <em className="text-silver">use</em>
          </>
        }
        intro={live ? "The ground rules for using this website, its accounts and its listings." : "The ground rules for using this concept website, its accounts and its listings."}
        image={scenes.dashboard}
        imageAlt="Maridady Motors clients at the showroom"
        crumbs={[{ label: "Home", href: "/" }, { label: "Terms" }]}
      />
      <section className="py-20 sm:py-28">
        <div className="container-luxe">
          <div className="mx-auto max-w-2xl">
            {!live && (
              <Notice title="Draft for review">
                These terms were written for this concept site, not by a lawyer. Have them reviewed before the site is used for real transactions.
              </Notice>
            )}
            <div className={live ? "space-y-12" : "mt-12 space-y-12"}>
              {sections(live).map((s) => (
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
