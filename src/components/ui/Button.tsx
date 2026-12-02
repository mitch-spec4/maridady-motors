import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/format";

type Variant = "primary" | "outline" | "outlineLight" | "ghost" | "dark";

const base =
  "group inline-flex items-center justify-center gap-3 rounded-full px-6 py-3.5 text-[0.8125rem] font-semibold tracking-wide transition-all duration-500 ease-luxe disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-brand-orange text-ink hover:bg-brand-orange-light",
  outline: "border border-white/25 text-white hover:border-white hover:bg-white hover:text-ink",
  outlineLight: "border border-ink/20 text-ink hover:border-ink hover:bg-ink hover:text-white",
  ghost: "px-0 py-2 text-white hover:text-silver",
  dark: "bg-ink text-white hover:bg-charcoal",
};

type CommonProps = {
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
  icon?: boolean;
};

export function buttonClasses(variant: Variant = "primary", className?: string) {
  return cn(base, variants[variant], className);
}

function Arrow() {
  return (
    <ArrowUpRight
      aria-hidden
      className="size-4 transition-transform duration-500 ease-luxe group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
    />
  );
}

/** Internal or external link styled as a button. External links open in a new tab. */
export function ButtonLink({
  href,
  variant = "primary",
  className,
  children,
  icon = true,
  ...rest
}: CommonProps & { href: string } & Omit<React.ComponentProps<"a">, "href">) {
  const external = /^(https?:|mailto:|tel:)/.test(href);
  const classes = buttonClasses(variant, className);
  if (external) {
    const newTab = href.startsWith("http");
    return (
      <a
        href={href}
        className={classes}
        {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...rest}
      >
        {children}
        {icon && <Arrow />}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...rest}>
      {children}
      {icon && <Arrow />}
    </Link>
  );
}
