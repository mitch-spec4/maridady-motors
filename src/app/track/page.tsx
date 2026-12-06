import type { Metadata } from "next";
import { Suspense } from "react";
import { accountsEnabled, currentUser } from "@/lib/accounts/session";
import { Notice } from "@/components/ui/Notice";
import { TrackForm } from "./TrackForm";
import { isLaunched } from "@/lib/forms/config";

export const metadata: Metadata = {
  title: "Track a request",
  description: "Follow an import, sale or vehicle request you sent us.",
  robots: { index: false, follow: false },
};

export default function TrackPage({ searchParams }: PageProps<"/track">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow text-mist">Requests</p>
        <h1 className="mt-3 font-display text-5xl sm:text-6xl">Track a request</h1>
        <p className="mt-4 text-silver">Enter the reference you were given when you sent the form, and the email address you used.</p>
        {!isLaunched() && (
          <Notice className="mt-6" title="This concept site only">
            Requests are tracked here, on this independent site. They are not in Maridady Motors&apos; own systems unless the site owner has switched on live delivery.
          </Notice>
        )}
        <div className="mt-10">
          <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
            <Content searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/track">["searchParams"] }) {
  const sp = await searchParams;
  const ref = typeof sp.ref === "string" ? sp.ref.slice(0, 10).toUpperCase() : "";
  const user = accountsEnabled() ? await currentUser() : null;
  return <TrackForm initialRef={ref} initialEmail={user?.email ?? ""} />;
}
