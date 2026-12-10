import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { verifyStop } from "@/lib/alerts";
import { stopAlertAction } from "./actions";

export const metadata: Metadata = { title: "Stop a car alert", robots: { index: false, follow: false } };

export default function StopAlertPage({ searchParams }: PageProps<"/alerts/stop">) {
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

async function Body({ searchParams }: { searchParams: PageProps<"/alerts/stop">["searchParams"] }) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const token = typeof sp.t === "string" ? sp.t : "";
  if (sp.done) {
    return (
      <>
        <h1 className="font-display text-5xl">Your alert is stopped</h1>
        <p className="mt-4 text-silver">You will not receive any more emails for it.</p>
        <Link href="/car-alerts" className="mt-8 inline-block text-sm font-semibold underline underline-offset-4">
          Set a new alert
        </Link>
      </>
    );
  }
  if (!verifyStop(id, token)) {
    return (
      <>
        <h1 className="font-display text-5xl">This link isn&apos;t valid</h1>
        <p className="mt-4 text-silver">Please use the stop link from the most recent alert email you received.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="font-display text-5xl">Stop this car alert?</h1>
      <p className="mt-4 text-silver">You will no longer be emailed about matching cars.</p>
      <form action={stopAlertAction} className="mt-8">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="t" value={token} />
        <button className="rounded-md bg-brand-orange px-8 py-4 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light">Stop alert</button>
      </form>
    </>
  );
}
