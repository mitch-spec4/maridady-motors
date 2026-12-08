"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { loadDemoAction, removeDemoAction, type DemoState } from "./actions";

const box = "rounded-lg bg-charcoal p-6";
const btn = "inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold disabled:opacity-60";

export function DemoForms({ canLoad }: { canLoad: boolean }) {
  const [loaded, load, loading] = useActionState<DemoState>(loadDemoAction, {});
  const [removed, remove, removing] = useActionState<DemoState, FormData>(removeDemoAction, {});
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      <form action={load} className={box}>
        <h2 className="font-display text-3xl">Load demo content</h2>
        <p className="mt-2 text-sm text-silver">
          Creates sign-in accounts for the demo dealers, a demo private seller and a pending dealer application, restores any deleted demo listings and adds
          sample enquiries to the dealers&apos; dashboards. Safe to run again: it also issues a fresh shared password.
        </p>
        <button disabled={!canLoad || loading} className={`${btn} mt-5 bg-white text-ink`}>
          {loading && <Loader2 aria-hidden className="size-4 animate-spin" />} Load demo content
        </button>
        {!canLoad && <p className="mt-3 text-sm text-amber-200">Import the listings first (Admin → Stock).</p>}
        {loaded.ok && (
          <div role="status" className="mt-4 rounded-md bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
            <p>{loaded.ok}</p>
            <p className="mt-2">
              Password for every demo account (shown once): <code className="select-all font-semibold">{loaded.password}</code>
            </p>
            <p className="mt-2 text-xs">Sign in at /account with: {loaded.emails?.join(", ")}</p>
          </div>
        )}
        {loaded.error && <p role="alert" className="mt-4 text-sm text-red-300">{loaded.error}</p>}
      </form>
      <form action={remove} className={box}>
        <h2 className="font-display text-3xl">Remove demo content</h2>
        <p className="mt-2 text-sm text-silver">
          Deletes only records marked as demo: demo listings, the demo accounts (with their notifications) and the sample enquiries. Real stock, real members
          and every real customer enquiry stay, including enquiries real visitors sent about demo cars.
        </p>
        <label className="mt-5 block text-xs font-semibold text-silver">
          Type REMOVE DEMO to confirm
          <input name="confirm" autoComplete="off" className="mt-2 h-11 w-full rounded-md border border-white/10 bg-ink px-3 text-sm text-white" />
        </label>
        <button disabled={!canLoad || removing} className={`${btn} mt-4 border border-red-400/50 text-red-200 hover:bg-red-500/10`}>
          {removing && <Loader2 aria-hidden className="size-4 animate-spin" />} Remove demo content
        </button>
        {removed.ok && <p role="status" className="mt-4 rounded-md bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{removed.ok}</p>}
        {removed.error && <p role="alert" className="mt-4 text-sm text-red-300">{removed.error}</p>}
      </form>
    </div>
  );
}
