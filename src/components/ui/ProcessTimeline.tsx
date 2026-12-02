import { Reveal } from "./Reveal";
import { cn } from "@/lib/format";

export type Step = { title: string; body: React.ReactNode; icon?: React.ReactNode };

/** Vertical editorial timeline with numbered steps. */
export function ProcessTimeline({ steps, tone = "dark" }: { steps: Step[]; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <ol className="relative">
      <span
        aria-hidden
        className={cn("absolute bottom-6 left-6 top-6 w-px sm:left-8", light ? "bg-ink/15" : "bg-white/15")}
      />
      {steps.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 0.08} className="relative grid grid-cols-[3rem_1fr] gap-6 pb-14 last:pb-0 sm:grid-cols-[4rem_1fr] sm:gap-10">
          <span
            className={cn(
              "relative z-10 grid size-12 place-items-center rounded-full border font-display text-xl sm:size-16 sm:text-2xl",
              light ? "border-ink/20 bg-white text-ink" : "border-white/20 bg-ink text-white",
            )}
          >
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="pt-2 sm:pt-4">
            <h3 className="flex items-center gap-3 font-display text-3xl leading-tight sm:text-4xl">
              {s.title}
            </h3>
            <div className={cn("mt-4 max-w-2xl space-y-3 leading-relaxed", light ? "text-graphite" : "text-silver")}>
              {s.body}
            </div>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
