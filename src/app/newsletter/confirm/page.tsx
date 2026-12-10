import type { Metadata } from "next";
import { Suspense } from "react";
import { verifyToken, normalise } from "@/lib/newsletter";
import { ButtonLink } from "@/components/ui/Button";
import { confirmAction } from "../actions";

export const metadata: Metadata = { title: "Confirm subscription", robots: { index: false, follow: false } };

export default function ConfirmPage({ searchParams }: PageProps<"/newsletter/confirm">) {
  return (
    <section className="container-luxe pb-24 pt-40 sm:pt-48">
      <div className="mx-auto max-w-xl text-center">
        <Suspense fallback={<p className="text-mist">Loading…</p>}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/newsletter/confirm">["searchParams"] }) {
  const sp = await searchParams;
  const email = typeof sp.e === "string" ? normalise(sp.e) : "";
  const token = typeof sp.t === "string" ? sp.t : "";
  if (sp.done) {
    return (
      <>
        <h1 className="font-display text-5xl">You&apos;re subscribed</h1>
        <p className="mt-4 text-silver">Thank you. Every email includes a link to unsubscribe at any time.</p>
        <ButtonLink href="/vehicles" className="mt-8">Browse vehicles</ButtonLink>
      </>
    );
  }
  if (!email || !verifyToken("confirm", email, token)) {
    return (
      <>
        <h1 className="font-display text-5xl">This link isn&apos;t valid</h1>
        <p className="mt-4 text-silver">It may be incomplete or out of date. Please sign up again from the footer of any page.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="font-display text-5xl">Confirm your subscription</h1>
      <p className="mt-4 text-silver">Confirm that {email} should receive car news and offers.</p>
      <form action={confirmAction} className="mt-8">
        <input type="hidden" name="e" value={email} />
        <input type="hidden" name="t" value={token} />
        <button className="rounded-md bg-brand-orange px-8 py-4 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light">Yes, subscribe me</button>
      </form>
    </>
  );
}
