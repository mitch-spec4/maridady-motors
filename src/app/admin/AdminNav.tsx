import Link from "next/link";
import { cn } from "@/lib/format";
import { getAdmin } from "@/lib/admin/session";
import type { Perm } from "@/lib/admin/roles";

const items: { href: string; label: string; key: string; perm: Perm }[] = [
  { href: "/admin", label: "Leads", key: "enquiries", perm: "leads" },
  { href: "/admin/stock", label: "Stock", key: "stock", perm: "stock" },
  { href: "/admin/users", label: "Members", key: "users", perm: "members" },
  { href: "/admin/payments", label: "Payments", key: "payments", perm: "payments" },
  { href: "/admin/blog", label: "Blog", key: "blog", perm: "content" },
  { href: "/admin/reviews", label: "Reviews", key: "reviews", perm: "content" },
  { href: "/admin/subscribers", label: "Newsletter", key: "subscribers", perm: "content" },
  { href: "/admin/content", label: "Site content", key: "content", perm: "content" },
  { href: "/admin/reports", label: "Reports", key: "reports", perm: "reports" },
  { href: "/admin/staff", label: "Staff", key: "staff", perm: "staff" },
  { href: "/admin/activity", label: "Activity", key: "activity", perm: "staff" },
  { href: "/admin/email", label: "Email", key: "email", perm: "staff" },
  { href: "/admin/backup", label: "Backup", key: "backup", perm: "staff" },
  { href: "/admin/demo", label: "Demo content", key: "demo", perm: "staff" },
];

/** Where someone lands after signing in when their role does not include the leads inbox. */
export const firstAllowedHref = (perms: Perm[]) => items.find((i) => perms.includes(i.perm))?.href ?? "/admin";

/** Shows only the sections the signed-in person may open. */
export async function AdminNav({ active }: { active: string }) {
  const admin = await getAdmin();
  return (
    <nav aria-label="Admin" className="mb-10 flex flex-wrap items-center gap-2 border-b border-white/10 pb-6">
      {items
        .filter((i) => admin?.perms.includes(i.perm))
        .map((i) => (
          <Link
            key={i.key}
            href={i.href}
            aria-current={active === i.key ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-xs font-semibold transition-colors",
              active === i.key ? "bg-white text-ink" : "text-silver hover:bg-white/5 hover:text-white",
            )}
          >
            {i.label}
          </Link>
        ))}
      {admin && <span className="ml-auto text-xs text-mist">{admin.id === "owner" ? "Owner" : `${admin.name} · ${admin.label}`}</span>}
    </nav>
  );
}
