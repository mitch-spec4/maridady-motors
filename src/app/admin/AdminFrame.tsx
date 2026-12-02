import { Suspense } from "react";
import { requirePerm } from "@/lib/admin/session";
import type { Perm } from "@/lib/admin/roles";
import { AdminNav } from "./AdminNav";

type Props = { perm: Perm; active: string; eyebrow: string; title: string; actions?: React.ReactNode; children: React.ReactNode };

/** Shared shell for back-office pages: checks the permission first, then draws the navigation and heading. */
export function AdminFrame(props: Props) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <Guard {...props} />
      </Suspense>
    </section>
  );
}

async function Guard({ perm, active, eyebrow, title, actions, children }: Props) {
  await requirePerm(perm);
  return (
    <div>
      <AdminNav active={active} />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-mist">{eyebrow}</p>
          <h1 className="mt-3 font-display text-5xl">{title}</h1>
        </div>
        {actions}
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}

export const Banner = ({ tone = "ok", children }: { tone?: "ok" | "warn" | "bad"; children: React.ReactNode }) => (
  <p
    role={tone === "bad" ? "alert" : "status"}
    className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
      tone === "ok" ? "border-emerald-300/30 bg-emerald-500/10 text-emerald-100" : tone === "warn" ? "border-amber-300/30 bg-amber-500/10 text-amber-100" : "border-red-400/40 bg-red-500/10 text-red-200"
    }`}
  >
    {children}
  </p>
);

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-[1.25rem] border border-dashed border-white/15 px-6 py-14 text-center text-silver">{children}</p>
);

export const fieldClass = "h-11 w-full rounded-xl border border-white/10 bg-ink px-3 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none";
export const btnClass = "inline-flex items-center justify-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-ink hover:bg-brand-orange-light disabled:opacity-60";
export const ghostBtn = "inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:border-white";
