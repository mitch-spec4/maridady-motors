"use client";

import { useId, useState } from "react";
import { CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/format";
import { uploadDocument } from "@/lib/resizeImage";

/**
 * A private document upload (ID, logbook, bill of lading). The file goes to private storage straight away; the form
 * only carries its id, in a hidden input called `name` and through `onChange`. Only staff can open it afterwards.
 */
export function DocumentField({ name, label, light = false, onChange, onBusy }: { name: string; label: string; light?: boolean; onChange?: (id: string) => void; onBusy?: (busy: boolean) => void }) {
  const id = useId();
  const [state, setState] = useState<{ busy?: boolean; file?: string; docId?: string; error?: string }>({});

  async function pick(file: File | undefined) {
    if (!file) return;
    setState({ busy: true });
    onBusy?.(true);
    try {
      const docId = await uploadDocument(file);
      setState({ file: file.name, docId });
      onChange?.(docId);
    } catch (err) {
      setState({ error: err instanceof Error ? err.message : "Upload failed." });
      onChange?.("");
    } finally {
      onBusy?.(false);
    }
  }

  return (
    <div>
      <label htmlFor={id} className={cn("mb-2 block text-xs font-semibold", light ? "text-ink" : "text-silver")}>
        {label} <span className={cn("font-normal", light ? "text-graphite" : "text-mist")}>(optional, photo or PDF)</span>
      </label>
      <label className={cn("flex h-12 cursor-pointer items-center gap-2 rounded-md border border-dashed px-4 text-sm", light ? "border-ink/25 text-graphite" : "border-white/20 text-silver")}>
        {state.busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : state.docId ? <CheckCircle2 aria-hidden className="size-4 text-brand-green" /> : <FileUp aria-hidden className="size-4" />}
        <span className="truncate">{state.busy ? "Uploading…" : state.file ?? "Choose a file"}</span>
        <input id={id} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
      </label>
      <input type="hidden" name={name} value={state.docId ?? ""} />
      {state.error && <p role="alert" className="mt-1.5 text-xs text-red-300">{state.error}</p>}
    </div>
  );
}
