import { Info } from "lucide-react";
import { cn } from "@/lib/format";

/** Clear inline disclosure, e.g. for demo content or unverified details. */
export function Notice({
  children,
  tone = "dark",
  className,
  title = "Please note",
}: {
  children: React.ReactNode;
  tone?: "dark" | "light";
  className?: string;
  title?: string;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed",
        tone === "dark" ? "border-white/10 bg-white/[0.03] text-silver" : "border-ink/10 bg-ink/[0.03] text-graphite",
        className,
      )}
    >
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className={cn("font-semibold", tone === "dark" ? "text-white" : "text-ink")}>{title}</p>
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}

export function Tag({ children, tone = "dark", className }: { children: React.ReactNode; tone?: "dark" | "light"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em]",
        tone === "dark" ? "border-white/15 text-silver" : "border-ink/15 text-graphite",
        className,
      )}
    >
      {children}
    </span>
  );
}
