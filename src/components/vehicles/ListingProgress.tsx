import { Check } from "lucide-react";
import { cn } from "@/lib/format";
import type { ListingStatus } from "@/lib/stock/types";

const steps = ["Submitted", "In review", "Live", "Sold"];
const at: Record<ListingStatus, number> = { pending: 1, rejected: 1, published: 2, reserved: 2, hidden: 2, sold: 3 };

const next = (status: ListingStatus, reason?: string) =>
  ({
    pending: "Waiting for review. You will be notified here when it is approved.",
    rejected: `Needs changes${reason ? `: ${reason}` : ""}. Edit it and it goes back for review.`,
    published: "Live. Mark it reserved when a buyer commits, or sold when the deal is done. You can also feature it to be shown first.",
    reserved: "Live and marked reserved. Mark it sold when the deal is done, or available again if it falls through.",
    sold: "Sold. Well done.",
    hidden: "Unpublished: buyers cannot see it. Publish it again whenever you are ready.",
  })[status];

/** Where a listing is on its way to a sale, and the one thing to do next. */
export function ListingProgress({ status, reason, feeDue }: { status: ListingStatus; reason?: string; feeDue?: string }) {
  // A listing waiting for its fee has been saved but not yet sent for review.
  const current = feeDue ? 0 : at[status];
  return (
    <div className="mt-3">
      <ol aria-label="Progress" className="flex flex-wrap gap-1.5 text-[0.6875rem] font-semibold">
        {steps.map((s, i) => (
          <li
            key={s}
            aria-current={i === current ? "step" : undefined}
            className={cn("inline-flex items-center gap-1 rounded-md border px-2.5 py-1", i < current ? "border-emerald-300/40 text-emerald-200" : i === current ? (status === "rejected" ? "border-red-300/50 text-red-200" : "border-white bg-white text-ink") : "border-white/15 text-mist")}
          >
            {i < current && <Check aria-hidden className="size-3" />} {s}
          </li>
        ))}
      </ol>
      <p className={cn("mt-2 text-sm", status === "rejected" && !feeDue ? "text-red-200" : "text-silver")}>
        {feeDue ? `Saved. Pay the listing fee (${feeDue}) and it goes for review.` : next(status, reason)}
      </p>
    </div>
  );
}
