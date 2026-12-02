"use client";

import { useActionState } from "react";
import { Loader2, Upload } from "lucide-react";
import { importCsvAction, type ImportState } from "./actions";

export function CsvImport() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importCsvAction, {});
  return (
    <details className="mt-8 rounded-[1.25rem] border border-white/10 bg-charcoal p-5">
      <summary className="cursor-pointer text-sm font-semibold">Import vehicles from a CSV file</summary>
      <p className="mt-3 max-w-2xl text-sm text-silver">
        Use <strong>Export CSV</strong> as the template: keep the column names (make, model, year, price, mileage, transmission, fuel, body, condition,
        features, status…) and add one row per vehicle. Rows are checked first and nothing is saved unless every row is valid. Imported vehicles get a
        placeholder photo, so open each one to add photographs before publishing.
      </p>
      <form action={action} className="mt-4 flex flex-wrap items-center gap-3">
        <input type="file" name="file" accept=".csv,text/csv" required aria-label="CSV file" className="text-sm text-silver file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-ink" />
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-ink hover:bg-brand-orange-light disabled:opacity-60">
          {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Upload aria-hidden className="size-4" />} Import
        </button>
      </form>
      {state.ok && (
        <p role="status" className="mt-4 rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {state.ok}
        </p>
      )}
      {state.errors && (
        <ul role="alert" className="mt-4 space-y-1 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </details>
  );
}
