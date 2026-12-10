import { ArrowDown, ArrowUp } from "lucide-react";
import { deleteItemAction, moveItemAction } from "./actions";

const small = "inline-flex items-center gap-1 rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-silver hover:border-white/50 hover:text-white disabled:opacity-30";

/** Move up / move down / delete buttons for one entry of a Site content list. */
export function ItemControls({ kind, id, first, last, name }: { kind: "team" | "owners" | "testimonials" | "shop"; id: string; first: boolean; last: boolean; name: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <form action={moveItemAction}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="dir" value="up" />
        <button disabled={first} aria-label={`Move ${name} up`} className={small}>
          <ArrowUp aria-hidden className="size-3.5" /> Up
        </button>
      </form>
      <form action={moveItemAction}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="dir" value="down" />
        <button disabled={last} aria-label={`Move ${name} down`} className={small}>
          <ArrowDown aria-hidden className="size-3.5" /> Down
        </button>
      </form>
      <form action={deleteItemAction}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <details>
          <summary className="cursor-pointer list-none px-2 text-xs text-mist hover:text-white">Delete…</summary>
          <button aria-label={`Delete ${name}`} className="mt-2 rounded-md border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">
            Delete permanently
          </button>
        </details>
      </form>
    </div>
  );
}

export const inputClass = "mt-2 h-11 w-full rounded-md border border-white/10 bg-ink px-3 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none";
export const areaClass = "mt-2 w-full rounded-md border border-white/10 bg-ink px-3 py-3 text-sm leading-relaxed text-white placeholder:text-mist focus:border-white/50 focus:outline-none";
export const labelClass = "block text-xs font-semibold text-silver";
export const saveClass = "inline-flex items-center justify-center rounded-md bg-brand-orange px-6 py-3 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light";
