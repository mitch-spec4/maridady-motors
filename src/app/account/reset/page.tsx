import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { userForToken } from "@/lib/accounts/reset";
import { ResetForm } from "./ResetForms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default function ResetPage({ searchParams }: PageProps<"/account/reset">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-5xl">New password</h1>
        <div className="mt-8">
          <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
            <Content searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/account/reset">["searchParams"] }) {
  const token = typeof (await searchParams).t === "string" ? ((await searchParams).t as string) : "";
  if (!(await userForToken(token)))
    return (
      <p className="text-silver">
        This link has expired or was already used.{" "}
        <Link href="/account/forgot" className="underline underline-offset-4">
          Request a new one
        </Link>
        .
      </p>
    );
  return <ResetForm token={token} />;
}
