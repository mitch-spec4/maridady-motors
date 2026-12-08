import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePerm } from "@/lib/admin/session";
import { demoCounts } from "@/lib/demo";
import { AdminNav } from "../AdminNav";
import { DemoForms } from "./DemoForms";

export const metadata: Metadata = { title: "Demo content", robots: { index: false, follow: false } };

export default function DemoPage() {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <Content />
      </Suspense>
    </section>
  );
}

async function Content() {
  await requirePerm("staff");
  const c = await demoCounts();
  return (
    <div>
      <AdminNav active="demo" />
      <p className="eyebrow text-mist">Presentation</p>
      <h1 className="mt-3 font-display text-5xl">Demo content</h1>
      <p className="mt-3 max-w-2xl text-silver">
        The demo inventory shows the marketplace working with several dealers. Remove it before launch; set DEMO_INVENTORY=off to keep it out of the
        built-in stock as well.
      </p>
      <dl className="mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Demo listings", c.vehicles],
          ["Demo accounts", c.accounts],
          ["Sample enquiries", c.enquiries],
          ["Built-in demo cars", c.builtIn],
        ].map(([k, n]) => (
          <div key={k} className="rounded-lg bg-charcoal px-4 py-3">
            <dt className="text-xs text-mist">{k}</dt>
            <dd className="mt-1 font-display text-3xl">{n}</dd>
          </div>
        ))}
      </dl>
      <DemoForms canLoad={c.initialised} />
    </div>
  );
}
