import Link from "next/link";
import { cn } from "@/lib/format";
import { Banner } from "../AdminFrame";

const tabs = [
  { href: "/admin/content", label: "Contact details & figures", key: "contact" },
  { href: "/admin/content/team", label: "Team", key: "team" },
  { href: "/admin/content/owners", label: "New owners (handover photos)", key: "owners" },
  { href: "/admin/content/testimonials", label: "Testimonials", key: "testimonials" },
  { href: "/admin/content/shop", label: "Shop products", key: "shop" },
] as const;

/** Sub-navigation for Site content, plus the saved / error message left by the last action. */
export function ContentTabs({ active, sp }: { active: (typeof tabs)[number]["key"]; sp: Record<string, string | string[] | undefined> }) {
  return (
    <>
      <p className="mb-6 max-w-3xl text-sm text-silver">Everything here appears on the website as soon as you save. Cars, articles and reviews have their own sections.</p>
      <nav aria-label="Site content" className="mb-8 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={active === t.key ? "page" : undefined}
            className={cn(
              "rounded-md border px-4 py-2.5 text-sm font-semibold transition-colors",
              active === t.key ? "border-brand-orange bg-brand-orange/15 text-white" : "border-white/10 text-silver hover:border-white/40 hover:text-white",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {typeof sp.saved === "string" && <Banner>{sp.saved}</Banner>}
      {typeof sp.error === "string" && <Banner tone="bad">{sp.error}</Banner>}
    </>
  );
}
