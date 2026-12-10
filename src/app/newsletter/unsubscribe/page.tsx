import type { Metadata } from "next";
import { Suspense } from "react";
import { verifyToken, normalise } from "@/lib/newsletter";
import { unsubscribeAction } from "../actions";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default function UnsubscribePage({ searchParams }: PageProps<"/newsletter/unsubscribe">) {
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

async function Body({ searchParams }: { searchParams: PageProps<"/newsletter/unsubscribe">["searchParams"] }) {
  const sp = await searchParams;
  const email = typeof sp.e === "string" ? normalise(sp.e) : "";
  const token = typeof sp.t === "string" ? sp.t : "";
  if (sp.done) {
    return (
      <>
        <h1 className="font-display text-5xl">You&apos;ve been unsubscribed</h1>
        <p className="mt-4 text-silver">You will not receive any more emails from this list.</p>
      </>
    );
  }
  if (!email || !verifyToken("unsubscribe", email, token)) {
    return (
      <>
        <h1 className="font-display text-5xl">This link isn&apos;t valid</h1>
        <p className="mt-4 text-silver">Please use the unsubscribe link from the most recent email you received.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="font-display text-5xl">Unsubscribe</h1>
      <p className="mt-4 text-silver">Stop sending car news and offers to {email}?</p>
      <form action={unsubscribeAction} className="mt-8">
        <input type="hidden" name="e" value={email} />
        <input type="hidden" name="t" value={token} />
        <button className="rounded-md bg-brand-orange px-8 py-4 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light">Unsubscribe</button>
      </form>
    </>
  );
}
