"use client";

import Image from "next/image";
import { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { resizeImage, uploadPhoto } from "@/lib/resizeImage";

/** Uploads one photo (resized in the browser first) and keeps its address in a hidden field for the surrounding form. */
export function PhotoField({ name, initial = "", label, optional = false, round = false }: { name: string; initial?: string; label: string; optional?: boolean; round?: boolean }) {
  const [src, setSrc] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      setSrc(await uploadPhoto(await resizeImage(file)));
    } catch (x) {
      setError(x instanceof Error ? x.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-silver">
        {label} {optional && <span className="font-normal text-mist">(optional)</span>}
      </p>
      <input type="hidden" name={name} value={src} />
      <div className="flex flex-wrap items-center gap-4">
        {src && (
          <span className={`relative block shrink-0 overflow-hidden bg-carbon ${round ? "size-20 rounded-full" : "aspect-[4/3] w-40 rounded-xl"}`}>
            <Image src={src} alt="" fill sizes="160px" className="object-cover" />
          </span>
        )}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:border-white">
          {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ImagePlus aria-hidden className="size-4" />}
          {busy ? "Uploading…" : src ? "Replace photo" : "Upload photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" required={!optional && !src} className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
        {src && optional && (
          <button type="button" onClick={() => setSrc("")} className="inline-flex items-center gap-1.5 text-sm text-mist hover:text-white">
            <X aria-hidden className="size-4" /> Remove photo
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
    </div>
  );
}
