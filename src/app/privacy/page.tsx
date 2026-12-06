import Link from "next/link";
import type { Metadata } from "next";
import { getDeliveryMode, getRetentionDays } from "@/lib/forms/config";
import { business } from "@/lib/site";
import { scenes } from "@/data/vehicles";
import { PageHero } from "@/components/ui/PageHero";
import { Notice } from "@/components/ui/Notice";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "How this website handles the details you enter into its forms.",
};

export default function PrivacyPage() {
  const live = getDeliveryMode() === "live";
  const days = getRetentionDays();
  const operator = process.env.NEXT_PUBLIC_PRIVACY_CONTACT;
  const owner = live ? "our team" : "the site owner";

  const sections: { title: string; body: React.ReactNode }[] = [
    {
      title: "Who runs this website",
      body: live ? (
        <p>
          This website is run by {business.legalName}, which decides how the details you give are used and is responsible for them.
        </p>
      ) : (
        <p>
          This is an independent concept redesign. It is not operated by, endorsed by or affiliated with{" "}
          {business.legalName}. {business.legalName} has its own privacy practices for its own services, which this
          notice does not replace.
        </p>
      ),
    },
    {
      title: "What we collect",
      body: (
        <>
          <p>
            What you type into a form on this site: for example your name, phone number, email address, a message, and
            depending on the form, vehicle details, budget or dealer information.
          </p>
          <p>
            If you create an account: your name, email, phone number, account type (and dealer name), and a scrambled
            (hashed) password. If you post a vehicle: its details, description and the photos you upload. If you join the
            newsletter: your email address.
          </p>
          <p>
            We do not use analytics, advertising or tracking cookies. Two strictly necessary cookies are set only
            if you sign in to an account: the sign-in cookie itself, and a marker (with no personal information in it) that lets the
            page show &ldquo;Account&rdquo; instead of &ldquo;Log in&rdquo;.
          </p>
          <p>
            If you make a request (import, sale or vehicle enquiry) we also keep a record of how it is progressing: its status, the team&apos;s notes and the messages
            exchanged with you, so you can follow it on the Track page. If you pay for a featured listing or plan, we keep the payment record: amount, product, your M-Pesa number,
            the M-Pesa receipt and any refund. Reviews you write are kept with your email (never shown) until you ask for them to be removed.
          </p>
          <p>We also use your IP address briefly in memory to limit repeated submissions. It is not stored with your enquiry.</p>
        </>
      ),
    },
    {
      title: "What happens to your enquiry",
      body: live ? (
        <p>
          Your enquiry is emailed to {business.legalName} so the team can respond, and a copy is kept in a private
          inbox for the period below. We tell you on screen when sending succeeded or failed.
        </p>
      ) : (
        <p>
          <strong>Your enquiry is not sent to {business.legalName}.</strong> This site is a demonstration, so what you
          submit is saved to a private inbox read only by the site owner, who may email themselves a notification. If you
          want the dealership to respond, contact them directly using the phone, WhatsApp or email links on the page.
        </p>
      ),
    },
    {
      title: "Listings, accounts and the newsletter",
      body: (
        <>
          <p>
            A vehicle you post is reviewed by {owner}. Once approved, its details and photos are public. Your name,
            email and phone number are never shown on it. Enquiries about it reach {owner}, not you directly.
          </p>
          <p>
            Newsletter sign-ups are used only to send car news and offers, and every email includes an unsubscribe link.
            Unsubscribed addresses are kept on a suppression list so they are not added again by mistake, until you ask for
            them to be erased.
          </p>
        </>
      ),
    },
    {
      title: "Where it is stored and for how long",
      body: (
        <>
          <p>
            Everything is kept in private cloud storage with our hosting provider, Vercel, in the United States, so your
            details are transferred outside Kenya.
          </p>
          <p>
            Enquiries and request records are deleted automatically {days} days after their last update, and photos sent with a request {days} days after they were uploaded. Accounts, listings, photos and
            newsletter addresses are kept until you delete them (account page or unsubscribe link) or {owner} removes them. Payment records are kept for
            accounting needs. The back-office activity log is kept for a year, and a nightly safety copy of the site&apos;s records for 30 days. You can ask for
            earlier deletion at any time. Deleted photos can remain in a cache for up to five minutes. Signed-in members can download a copy of their own data from their account page.
          </p>
        </>
      ),
    },
    {
      title: "Service providers",
      body: (
        <p>
          Vercel hosts the site and its storage{live || process.env.RESEND_API_KEY ? "; Resend delivers notification emails" : ""}.
          WhatsApp and email links open those apps only if you choose to click them; their own policies then apply.
        </p>
      ),
    },
    {
      title: "Your rights",
      body: (
        <p>
          Under the Kenya Data Protection Act, 2019 you may ask to see, correct or delete your personal data, and object to
          its use.{" "}
          {operator ? (
            <>
              Contact the site operator at <a className="underline underline-offset-4" href={`mailto:${operator}`}>{operator}</a> and quote your
              enquiry reference.
            </>
          ) : (
            <>Send a request through the <Link className="underline underline-offset-4" href="/contact">contact form</Link> (choose “Privacy / data request”) and quote your enquiry reference; it goes straight to {live ? "our team" : "the site operator"}. You may also complain to the Office of the Data Protection Commissioner.</>
          )}
        </p>
      ),
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={
          <>
            Privacy <em className="text-silver">notice</em>
          </>
        }
        intro={live ? "How this website handles the details you enter into its forms." : "How this concept website handles the details you enter into its forms."}
        image={scenes.dashboard}
        imageAlt="Maridady Motors clients at the showroom"
        crumbs={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
      />
      <section className="py-20 sm:py-28">
        <div className="container-luxe">
          <div className="mx-auto max-w-2xl">
            <Notice title="Plain-language summary">
              {live
                ? "Enquiries are emailed to Maridady Motors and kept privately for a limited time."
                : "This is a demo. What you submit stays in the site owner's private inbox and is not sent to Maridady Motors."}
            </Notice>
            <div className="mt-12 space-y-12">
              {sections.map((s) => (
                <div key={s.title}>
                  <h2 className="font-display text-3xl">{s.title}</h2>
                  <div className="mt-4 space-y-4 leading-relaxed text-silver">{s.body}</div>
                </div>
              ))}
            </div>
            <p className="mt-14 text-xs text-mist">Last updated 1 December 2026.</p>
          </div>
        </div>
      </section>
    </>
  );
}
