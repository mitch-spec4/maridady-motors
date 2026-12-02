import { cn } from "@/lib/format";
import { Reveal } from "./Reveal";

type Props = {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: "left" | "center";
  tone?: "dark" | "light";
  className?: string;
  action?: React.ReactNode;
  as?: "h1" | "h2";
};

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "left",
  tone = "dark",
  className,
  action,
  as: Heading = "h2",
}: Props) {
  const muted = tone === "dark" ? "text-mist" : "text-graphite";
  return (
    <Reveal
      className={cn(
        "flex flex-col gap-8 md:flex-row md:items-end md:justify-between",
        align === "center" && "items-center text-center md:flex-col md:items-center",
        className,
      )}
    >
      <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          <p className={cn("eyebrow mb-5 flex items-center gap-3", muted, align === "center" && "justify-center")}>
            <span aria-hidden className="h-px w-8 bg-current" />
            {eyebrow}
          </p>
        )}
        <Heading className="font-display text-4xl leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
          {title}
        </Heading>
        {intro && <div className={cn("mt-6 max-w-2xl text-base leading-relaxed sm:text-lg", muted, align === "center" && "mx-auto")}>{intro}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}
