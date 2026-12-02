import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { currentUserId } from "@/lib/accounts/session";
import { getAdmin } from "@/lib/admin/session";
import { maskPhone } from "@/lib/payments/mpesa";
import { getPayment, paymentLabel, refundedTotal } from "@/lib/payments/store";
import { business } from "@/lib/site";
import { formatDate, formatKES } from "@/lib/format";
import { PrintButton } from "./PrintButton";
import { requestRefundAction } from "../actions";

export const metadata: Metadata = { title: "Receipt", robots: { index: false, follow: false } };

export default function ReceiptPage({ params }: PageProps<"/receipt/[id]">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <Content params={params} />
      </Suspense>
    </section>
  );
}

async function Content({ params }: { params: PageProps<"/receipt/[id]">["params"] }) {
  const p = await getPayment((await params).id.toUpperCase());
  const isOwner = Boolean(p) && p?.ownerId === (await currentUserId());
  if (!p || !(isOwner || (await getAdmin())?.perms.includes("payments"))) notFound();
  const test = p.mode !== "live";
  const refunded = refundedTotal(p);

  const rows: [string, string][] = [
    ["Receipt number", p.id],
    ...(p.mpesaReceipt ? ([["M-Pesa receipt", p.mpesaReceipt]] as [string, string][]) : []),
    ["Date", formatDate(p.paidAt ?? p.createdAt)],
    ["Item", p.productName + (p.listingTitle ? ` — ${p.listingTitle}` : "")],
    ["Lasts", `${p.days} days`],
    ["Amount", formatKES(p.amount)],
    ...(refunded ? ([["Refunded", formatKES(refunded)]] as [string, string][]) : []),
    ["Paid from", maskPhone(p.phone)],
    ["Account", p.email],
    ["Status", paymentLabel(p)],
  ];

  return (
    <article className="mx-auto max-w-xl rounded-[1.5rem] border border-white/15 bg-charcoal p-8 print:border-black print:bg-white print:text-black">
      {test && (
        <p className="mb-6 rounded-xl border border-amber-300/40 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-100 print:border-black print:text-black">
          TEST RECEIPT — no real money was charged ({p.mode}).
        </p>
      )}
      <p className="eyebrow text-mist">{business.name}</p>
      <h1 className="mt-2 font-display text-5xl">Payment receipt</h1>
      <dl className="mt-8 divide-y divide-white/10 text-sm print:divide-black/20">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-6 py-3">
            <dt className="text-mist">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {p.refunds.length > 0 && (
        <ul className="mt-6 space-y-1 text-sm text-silver">
          {p.refunds.map((r) => (
            <li key={r.at}>
              Refunded {formatKES(r.amount)} on {formatDate(r.at)}
              {r.reference ? ` (ref ${r.reference})` : ""}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-4 print:hidden">
        <PrintButton />
        <Link href="/account" className="text-sm underline underline-offset-4">
          Back to my account
        </Link>
      </div>
      {isOwner && p.status === "paid" && !p.refundRequest && refunded < p.amount && (
        <form action={requestRefundAction} className="mt-8 border-t border-white/10 pt-6 print:hidden">
          <input type="hidden" name="id" value={p.id} />
          <label htmlFor="refund-reason" className="mb-2 block text-xs font-semibold text-silver">
            Need a refund? Tell us why
          </label>
          <textarea id="refund-reason" name="reason" rows={2} maxLength={300} className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white" />
          <button className="mt-3 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold hover:border-white">Request a refund</button>
        </form>
      )}
      {p.refundRequest && <p className="mt-8 text-sm text-silver print:hidden">Refund requested on {formatDate(p.refundRequest.at)}. The team will review it.</p>}
    </article>
  );
}
