"use client";

import Image from "next/image";
import { Fragment, useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { categories } from "@/data/posts";
import { resizeImage, uploadPhoto } from "@/lib/resizeImage";
import { savePostAction, type PostState } from "./actions";

const field = "w-full rounded-xl border border-white/10 bg-ink px-4 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none aria-[invalid=true]:border-red-400";

type Initial = { title: string; excerpt: string; category: string; date: string; body: string; image: string; status: string };

export function PostForm({ slug, initial }: { slug: string | null; initial: Initial }) {
  const [state, action, pending] = useActionState<PostState, FormData>(savePostAction.bind(null, slug), {});
  const v = { ...initial, ...state.values };
  const [image, setImage] = useState(initial.image);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const dateRef = useRef<HTMLInputElement>(null);
  // Today's date as the starting point (read in an effect so prerendering stays deterministic).
  useEffect(() => {
    if (dateRef.current && !dateRef.current.value) dateRef.current.value = new Date().toISOString().slice(0, 10);
  }, []);
  const e = state.errors ?? {};
  const err = (k: string) => (e[k] ? <p className="mt-1.5 text-xs text-red-300">{e[k]}</p> : null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setUploadError("");
    try {
      setImage(await uploadPhoto(await resizeImage(file)));
    } catch (x) {
      setUploadError(x instanceof Error ? x.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form action={action} className="max-w-3xl space-y-6">
      {state.message && (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {state.message}
        </p>
      )}
      <Fragment key={state.nonce}>
        <label className="block text-xs font-semibold text-silver">
          Title
          <input name="title" defaultValue={v.title} maxLength={140} aria-invalid={Boolean(e.title)} className={`${field} mt-2 h-12`} />
          {err("title")}
        </label>
        <label className="block text-xs font-semibold text-silver">
          Short summary (shown on cards and in search results)
          <textarea name="excerpt" defaultValue={v.excerpt} rows={2} maxLength={300} aria-invalid={Boolean(e.excerpt)} className={`${field} mt-2 py-3`} />
          {err("excerpt")}
        </label>
        <div className="grid gap-5 sm:grid-cols-3">
          <label className="block text-xs font-semibold text-silver">
            Category
            <select name="category" defaultValue={v.category} className={`${field} mt-2 h-12`}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            {err("category")}
          </label>
          <label className="block text-xs font-semibold text-silver">
            Date
            <input ref={dateRef} type="date" name="date" defaultValue={v.date} className={`${field} mt-2 h-12`} />
            {err("date")}
          </label>
          <label className="block text-xs font-semibold text-silver">
            Status
            <select name="status" defaultValue={v.status} className={`${field} mt-2 h-12`}>
              <option value="draft">Draft (not public)</option>
              <option value="published">Published</option>
            </select>
          </label>
        </div>
        <label className="block text-xs font-semibold text-silver">
          Article
          <textarea name="body" defaultValue={v.body} rows={16} aria-invalid={Boolean(e.body)} className={`${field} mt-2 py-3 font-mono leading-relaxed`} />
          <span className="mt-1.5 block font-normal text-mist">Leave a blank line between paragraphs. Start a line with “## ” for a heading, “- ” for a list item, or “&gt; ” for a pull quote.</span>
          {err("body")}
        </label>
      </Fragment>

      <div>
        <p className="mb-2 text-xs font-semibold text-silver">Cover photo</p>
        <input type="hidden" name="image" value={image} />
        <div className="flex flex-wrap items-center gap-4">
          {image && (
            <div className="relative aspect-[16/9] w-48 overflow-hidden rounded-xl bg-carbon">
              <Image src={image} alt="" fill sizes="192px" className="object-cover" />
            </div>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:border-white">
            {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ImagePlus aria-hidden className="size-4" />}
            {image ? "Replace photo" : "Upload photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(ev) => void onFile(ev.target.files?.[0])} />
          </label>
        </div>
        {(uploadError || e.image) && <p className="mt-2 text-xs text-red-300">{uploadError || e.image}</p>}
      </div>

      <button disabled={pending || busy} className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-7 py-3.5 text-sm font-semibold text-ink hover:bg-brand-orange-light disabled:opacity-60">
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />} Save article
      </button>
    </form>
  );
}
