import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { listUsers } from "@/lib/accounts/store";
import { getAdmin } from "@/lib/admin/session";
import { listCampaigns } from "@/lib/campaigns";
import { listEnquiries } from "@/lib/forms/store";
import { formDefinitions } from "@/lib/forms/definitions";
import { leadFromEnquiry, leadStatuses, listLeads, statusLabel } from "@/lib/leads";
import { listSubscribers } from "@/lib/newsletter";
import { listPayments, refundedTotal } from "@/lib/payments/store";
import { listReviews } from "@/lib/reviews";
import { readAllStock } from "@/lib/stock/store";
import { formatKES } from "@/lib/format";
import { AdminFrame, ghostBtn } from "../AdminFrame";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <AdminFrame perm="reports" active="reports" eyebrow="Business" title="Reports">
      <Content />
    </AdminFrame>
  );
}

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-lg border border-white/10 bg-charcoal p-5">
    <h2 className="font-display text-2xl">{title}</h2>
    <div className="mt-4 space-y-2 text-sm text-silver">{children}</div>
  </section>
);

const Row = ({ k, v }: { k: string; v: string | number }) => (
  <p className="flex justify-between gap-4 border-b border-white/5 pb-2">
    <span>{k}</span>
    <strong className="text-white">{v}</strong>
  </p>
);

async function Content() {
  const admin = await getAdmin();
  const [enquiries, stored, stock, users, subs, reviews, campaigns] = await Promise.all([listEnquiries(2000), listLeads(), readAllStock(), listUsers(), listSubscribers(), listReviews(), listCampaigns()]);
  const payments = admin?.perms.includes("payments") ? await listPayments() : null;
  const byId = new Map(stored.map((l) => [l.id, l]));
  const leads = enquiries.map((e) => ({ e, lead: byId.get(e.id) ?? leadFromEnquiry(e) }));

  // Leads per day, last 14 days (UTC)
  const days = Array.from({ length: 14 }, (_, i) => new Date(new Date().getTime() - (13 - i) * 86_400_000).toISOString().slice(0, 10));
  const perDay = days.map((d) => leads.filter(({ e }) => e.receivedAt.startsWith(d)).length);
  const peak = Math.max(1, ...perDay);

  const count = <T,>(items: T[], key: (x: T) => string) => [...items.reduce((m, x) => m.set(key(x), (m.get(key(x)) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const live = stock.filter((v) => v.status === "published" || v.status === "reserved");
  const priced = live.filter((v) => v.price);
  const quotes = leads.filter(({ lead }) => lead.quote);
  const paid = payments?.filter((p) => p.status === "paid") ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-3">
        {[
          ["/admin/export", "Leads CSV", "leads"],
          ["/admin/stock/export", "Stock CSV", "stock"],
          ["/admin/users/export", "Members CSV", "members"],
          ["/admin/payments/export", "Payments CSV", "payments"],
          ["/admin/subscribers/export", "Subscribers CSV", "content"],
        ]
          .filter(([, , perm]) => admin?.perms.includes(perm as "leads"))
          .map(([href, label]) => (
            <a key={href} href={href} className={ghostBtn}>
              <Download aria-hidden className="size-4" /> {label}
            </a>
          ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Leads">
          <Row k="Total received" v={leads.length} />
          <Row k="Last 14 days" v={perDay.reduce((a, b) => a + b, 0)} />
          {leadStatuses.map((s) => (
            <Row key={s} k={statusLabel[s]} v={leads.filter(({ lead }) => lead.status === s).length} />
          ))}
          <Row k="Quotes sent / accepted" v={`${quotes.length} / ${quotes.filter(({ lead }) => lead.quote?.response === "accepted").length}`} />
          <Row k="Completed (of all leads)" v={leads.length ? `${Math.round((leads.filter(({ lead }) => lead.status === "completed").length / leads.length) * 100)}%` : "—"} />
        </Card>

        <Card title="Where leads come from">
          {count(leads, ({ e }) => formDefinitions[e.kind]?.label ?? e.kind).map(([k, v]) => (
            <Row key={k} k={k} v={v} />
          ))}
          {leads.length === 0 && <p>No leads yet.</p>}
          <p className="pt-3 text-xs text-mist">Leads per day, last 14 days</p>
          <div className="flex h-24 items-end gap-1" role="img" aria-label={`Leads per day: ${perDay.join(", ")}`}>
            {perDay.map((n, i) => (
              <div key={days[i]} title={`${days[i]}: ${n}`} className="flex-1 rounded-t bg-white/70" style={{ height: `${Math.max(4, (n / peak) * 100)}%` }} />
            ))}
          </div>
        </Card>

        <Card title="Stock">
          <Row k="Live (available + reserved)" v={live.length} />
          {(["pending", "published", "reserved", "sold", "rejected"] as const).map((s) => (
            <Row key={s} k={s === "published" ? "Available" : s[0].toUpperCase() + s.slice(1)} v={stock.filter((v) => v.status === s).length} />
          ))}
          <Row k="Featured now" v={live.filter((v) => v.featured && (!v.featuredUntil || v.featuredUntil > new Date().toISOString())).length} />
          <Row k="Average listed price" v={priced.length ? formatKES(priced.reduce((n, v) => n + (v.price ?? 0), 0) / priced.length) : "—"} />
          <p className="pt-2 text-xs text-mist">Top makes</p>
          {count(live, (v) => v.make).slice(0, 5).map(([k, v]) => (
            <Row key={k} k={k} v={v} />
          ))}
        </Card>

        <Card title="Members &amp; audience">
          <Row k="Member accounts" v={users.length} />
          <Row k="Dealers / private sellers / buyers" v={`${users.filter((u) => u.type === "dealer").length} / ${users.filter((u) => u.type === "seller").length} / ${users.filter((u) => u.type === "buyer").length}`} />
          <Row k="With an active plan" v={users.filter((u) => u.plan && u.plan.until > new Date().toISOString()).length} />
          <Row k="Newsletter: confirmed / pending" v={`${subs.filter((s) => s.status === "confirmed").length} / ${subs.filter((s) => s.status === "pending").length}`} />
          <Row k="Campaigns sent" v={campaigns.filter((c) => c.sentAt).length} />
          <Row k="Reviews: published / waiting" v={`${reviews.filter((r) => r.status === "approved").length} / ${reviews.filter((r) => r.status === "pending").length}`} />
        </Card>

        {payments && (
          <Card title="Payments">
            <Row k="Live revenue (after refunds)" v={formatKES(paid.filter((p) => p.mode === "live").reduce((n, p) => n + p.amount - refundedTotal(p), 0))} />
            <Row k="Test payments confirmed" v={paid.filter((p) => p.mode !== "live").length} />
            <Row k="Pending" v={payments.filter((p) => p.status === "pending").length} />
            <Row k="Refund requests open" v={payments.filter((p) => p.refundRequest).length} />
            {count(paid, (p) => p.productName).map(([k, v]) => (
              <Row key={k} k={k} v={v} />
            ))}
          </Card>
        )}
      </div>
      <p className="text-xs text-mist">
        Website visitors are not tracked by this site. For page views, turn on Vercel Web Analytics (cookie-free) in the Vercel dashboard. See <Link href="/privacy" className="underline">the privacy notice</Link>.
      </p>
    </div>
  );
}
