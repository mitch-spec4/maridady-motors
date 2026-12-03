import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { mpesaMode, maskPhone } from "@/lib/payments/mpesa";
import { isBuiltIn, listPayments, listProducts, paymentLabel, refundedTotal, type Payment } from "@/lib/payments/store";
import { LISTING_FEE_ID } from "@/lib/payments/fee";
import { developerSharePercent, listPayouts, shareOf } from "@/lib/payments/share";
import { formatDate, formatKES, cn } from "@/lib/format";
import { AdminFrame, Banner, Empty, btnClass, fieldClass, ghostBtn } from "../AdminFrame";
import { applyAction, checkStatusAction, dismissRefundAction, recordPayoutAction, refundAction, removePayoutAction, saveListingFeeAction, saveProductAction, simulateAction, toggleProductAction } from "./actions";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  return (
    <AdminFrame
      perm="payments"
      active="payments"
      eyebrow="Revenue"
      title="Payments"
      actions={
        <a href="/admin/payments/export" download className={ghostBtn}>
          <Download aria-hidden className="size-4" /> Export CSV
        </a>
      }
    >
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

const modeText = {
  simulated: "Simulation: no M-Pesa credentials are set, so nothing is charged and test payments are confirmed here by hand.",
  sandbox: "Sandbox: payment prompts go to Safaricom's test environment. No real money moves.",
  live: "Live: real M-Pesa payments are switched on.",
} as const;

const needsAction = (p: Payment) => p.status === "paid" && !p.applied;
const tone = (p: Payment) => (needsAction(p) ? "border-red-300/40 text-red-200" : p.status === "failed" ? "border-red-300/40 text-red-200" : p.status === "pending" ? "border-amber-300/40 text-amber-200" : p.refundRequest ? "border-sky-300/40 text-sky-200" : "border-emerald-300/40 text-emerald-200");

async function Content({ searchParams }: { searchParams: PageProps<"/admin/payments">["searchParams"] }) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().toLowerCase().slice(0, 60);
  const status = typeof sp.status === "string" ? sp.status : "";
  const [all, products, payouts] = await Promise.all([listPayments(), listProducts(), listPayouts()]);
  const fee = products.find((p) => p.id === LISTING_FEE_ID)!;
  const rows = all.filter((p) => (!status || (status === "refund" ? Boolean(p.refundRequest) : p.status === status)) && (!q || `${p.id} ${p.email} ${p.productName} ${p.mpesaReceipt ?? ""}`.toLowerCase().includes(q)));
  const paid = all.filter((p) => p.status === "paid");
  const real = paid.filter((p) => p.mode === "live");
  const mode = mpesaMode();
  const percent = developerSharePercent();
  const earned = real.reduce((n, p) => n + shareOf(p), 0);
  const paidOut = payouts.reduce((n, p) => n + p.amount, 0);
  const testShare = paid.filter((p) => p.mode !== "live").reduce((n, p) => n + shareOf(p), 0);

  return (
    <div>
      {typeof sp.saved === "string" && sp.saved && <Banner>{sp.saved}</Banner>}
      <Banner tone={mode === "live" ? "ok" : "warn"}>{modeText[mode]}</Banner>

      <dl className="grid gap-3 text-sm sm:grid-cols-5">
        {[
          ["Live revenue", formatKES(real.reduce((n, p) => n + p.amount - refundedTotal(p), 0))],
          ["Paid (all modes)", String(paid.length)],
          ["Pending", String(all.filter((p) => p.status === "pending").length)],
          ["Refund requests", String(all.filter((p) => p.refundRequest).length)],
          ["Needs action", String(all.filter(needsAction).length)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/10 p-4">
            <dt className="text-xs text-mist">{k}</dt>
            <dd className="mt-1 font-display text-3xl">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {[["", "All"], ["pending", "Pending"], ["paid", "Paid"], ["failed", "Failed"], ["refund", "Refund requested"]].map(([k, label]) => (
          <Link key={k} href={k ? `/admin/payments?status=${k}` : "/admin/payments"} aria-current={status === k ? "page" : undefined} className={cn("rounded-full border px-4 py-2 text-xs font-semibold", status === k ? "border-white bg-white text-ink" : "border-white/15 text-silver hover:border-white/40")}>
            {label}
          </Link>
        ))}
        <form className="ml-auto flex gap-2">
          <input name="q" defaultValue={q} placeholder="Receipt, email or product" aria-label="Search payments" className={cn(fieldClass, "!w-56")} />
          <button className={btnClass}>Search</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty>No payments yet.</Empty>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((p) => (
            <li key={p.id} className="rounded-[1.25rem] border border-white/10 bg-charcoal">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5">
                  <span>
                    <span className="block font-semibold">
                      {p.productName}
                      {p.listingTitle ? ` · ${p.listingTitle}` : ""}
                    </span>
                    <span className="block text-xs text-mist">
                      {p.email} · {maskPhone(p.phone)} · {formatDate(p.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 text-right text-sm">
                    <span className="font-semibold">{formatKES(p.amount)}</span>
                    <span className="rounded-full border border-white/15 px-2.5 py-1 text-[0.625rem] uppercase tracking-[0.12em] text-mist">{p.mode}</span>
                    <span className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", tone(p))}>{needsAction(p) ? "Needs action" : paymentLabel(p)}</span>
                  </span>
                </summary>
                <div className="space-y-4 border-t border-white/10 p-5 text-sm">
                  <p className="text-silver">
                    Receipt <strong className="text-white">{p.id}</strong>
                    {p.mpesaReceipt ? ` · M-Pesa ${p.mpesaReceipt}` : ""}
                    {p.paidAt ? ` · paid ${formatDate(p.paidAt)}` : ""}
                    {p.failureReason ? ` · ${p.failureReason}` : ""} ·{" "}
                    <Link href={`/receipt/${p.id}`} className="underline underline-offset-4">
                      View receipt
                    </Link>
                  </p>
                  {p.status === "paid" && p.sharePercent ? (
                    <p className="text-silver">
                      Developer share ({p.sharePercent}%{refundedTotal(p) ? ", after refunds" : ""}): <strong className="text-white">{formatKES(shareOf(p))}</strong>
                      {p.mode !== "live" ? " · test payment, not real money" : ""}
                    </p>
                  ) : null}
                  {p.status === "pending" && p.mode === "simulated" && (
                    <form action={simulateAction} className="flex flex-wrap gap-3">
                      <input type="hidden" name="id" value={p.id} />
                      <button name="outcome" value="paid" className={btnClass}>
                        Simulate: customer paid
                      </button>
                      <button name="outcome" value="failed" className={ghostBtn}>
                        Simulate: payment failed
                      </button>
                    </form>
                  )}
                  {p.status === "pending" && p.mode !== "simulated" && (
                    <form action={checkStatusAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className={ghostBtn}>Check status with Safaricom</button>
                    </form>
                  )}
                  {needsAction(p) && (
                    <form action={applyAction} className="space-y-3 rounded-xl border border-red-300/30 bg-red-500/10 px-4 py-3 text-red-100">
                      <input type="hidden" name="id" value={p.id} />
                      <p>
                        Paid, but{" "}
                        {p.kind === "ad"
                          ? "this advert has to be arranged by hand"
                          : p.kind === "feature"
                            ? "the listing could not be featured automatically"
                            : p.kind === "listing"
                              ? "the fee could not be recorded on the listing (it may have been deleted, or its fee was already paid or waived). Refund it, or mark it done"
                              : "the plan could not be started automatically"}
                        .
                      </p>
                      <div className="flex flex-wrap gap-3">
                        {p.kind !== "ad" && <button name="outcome" value="retry" className={btnClass}>Try again</button>}
                        <button name="outcome" value="done" className={ghostBtn}>Mark as done</button>
                      </div>
                    </form>
                  )}
                  {p.refundRequest && (
                    <p className="rounded-xl border border-sky-300/30 bg-sky-500/10 px-4 py-3 text-sky-100">
                      Refund requested {formatDate(p.refundRequest.at)}: “{p.refundRequest.reason}”
                    </p>
                  )}
                  {p.refunds.length > 0 && (
                    <ul className="space-y-1 text-silver">
                      {p.refunds.map((r) => (
                        <li key={r.at}>
                          Refunded {formatKES(r.amount)} on {formatDate(r.at)} by {r.by}
                          {r.reference ? ` · ref ${r.reference}` : ""}
                          {r.reason ? ` · ${r.reason}` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                  {p.status === "paid" && refundedTotal(p) < p.amount && (
                    <form action={refundAction} className="grid gap-3 sm:grid-cols-[8rem_1fr_1fr_auto]">
                      <input type="hidden" name="id" value={p.id} />
                      <input name="amount" required inputMode="numeric" defaultValue={p.amount - refundedTotal(p)} aria-label="Refund amount in KES" className={fieldClass} />
                      <input name="reference" placeholder="M-Pesa reversal reference" aria-label="Refund reference" className={fieldClass} />
                      <input name="reason" placeholder="Reason" aria-label="Refund reason" className={fieldClass} />
                      <button className={btnClass}>Record refund</button>
                    </form>
                  )}
                  {p.refundRequest && (
                    <form action={dismissRefundAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className="text-xs text-mist underline underline-offset-4 hover:text-white">Close the request without a refund</button>
                    </form>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="share-heading" className="mt-16">
        <h2 id="share-heading" className="font-display text-3xl">
          Developer share
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-silver">
          {percent > 0
            ? `As agreed with the website developer, ${percent}% of every payment taken through this site (listing fees, featured listings, plans and adverts) is their share. It is worked out on what is kept after refunds, and only real (live) M-Pesa payments count. Record each payout here when you pay it.`
            : "The developer share is switched off (DEVELOPER_SHARE_PERCENT is 0). Payments made while it was on keep their share below."}
        </p>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
          {[
            ["Share earned (live)", formatKES(earned)],
            ["Paid to the developer", formatKES(paidOut)],
            ["Still owed", formatKES(earned - paidOut)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/10 p-4">
              <dt className="text-xs text-mist">{k}</dt>
              <dd className="mt-1 font-display text-3xl">{v}</dd>
            </div>
          ))}
        </dl>
        {testShare > 0 && <p className="mt-3 text-xs text-mist">Test payments would add {formatKES(testShare)}. They are not real money, so they are not counted.</p>}
        {payouts.length > 0 && (
          <ul className="mt-5 space-y-2">
            {payouts.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm">
                <span>
                  Paid <strong>{formatKES(o.amount)}</strong> on {formatDate(o.at)} by {o.by}
                  {o.reference ? ` · ref ${o.reference}` : ""}
                  {o.note ? ` · ${o.note}` : ""}
                </span>
                <form action={removePayoutAction}>
                  <input type="hidden" name="id" value={o.id} />
                  <details>
                    <summary className="cursor-pointer list-none text-xs text-mist hover:text-white">Remove…</summary>
                    <button className="mt-2 rounded-full border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Remove this payout</button>
                  </details>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={recordPayoutAction} className="mt-5 grid gap-3 rounded-[1.25rem] border border-white/10 bg-charcoal p-5 sm:grid-cols-[10rem_1fr_1fr_auto]">
          <input name="amount" required inputMode="numeric" placeholder="Amount (KES)" aria-label="Payout amount in KES" defaultValue={earned - paidOut > 0 ? earned - paidOut : undefined} className={fieldClass} />
          <input name="reference" placeholder="M-Pesa or bank reference" aria-label="Payout reference" className={fieldClass} />
          <input name="note" placeholder="Note, e.g. December share" aria-label="Payout note" className={fieldClass} />
          <button className={btnClass}>Record payout</button>
        </form>
      </section>

      <h2 className="mt-16 font-display text-3xl">Listing fee</h2>
      <p className="mt-2 max-w-2xl text-sm text-silver">
        What members pay by M-Pesa to post a vehicle. A listing is reviewed only once its fee is paid; you can waive it for a listing in Stock. Members with an active plan list
        without paying it. Switch it off to make posting free.
      </p>
      <form action={saveListingFeeAction} className="mt-5 flex flex-wrap items-end gap-4 rounded-[1.25rem] border border-white/10 bg-charcoal p-5">
        <label className="text-xs text-mist">
          Fee (KES)
          <input name="price" required inputMode="numeric" defaultValue={fee.price} aria-label="Listing fee in KES" className={cn(fieldClass, "mt-1 !w-40")} />
        </label>
        <label className="flex items-center gap-2 pb-3 text-sm">
          <input type="checkbox" name="active" defaultChecked={fee.active} className="size-4 accent-white" /> Charge a listing fee
        </label>
        <button className={btnClass}>Save listing fee</button>
        <span className="pb-3 text-xs text-mist">Now: {fee.active ? `${formatKES(fee.price)} per listing` : "off (posting is free)"}</span>
      </form>

      <h2 className="mt-16 font-display text-3xl">Products</h2>
      <p className="mt-2 max-w-2xl text-sm text-silver">
        The two featured-listing prices are the ones published by Maridady Motors. Add anything else (dealer subscriptions, paid adverts) with your own price: nothing is priced for you. An active dealer subscription also covers listing fees.
      </p>
      <ul className="mt-5 space-y-2">
        {products.filter((p) => p.id !== LISTING_FEE_ID).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm">
            <span>
              <strong>{p.name}</strong> · {formatKES(p.price)} · {p.days} days · {p.kind}
              {!p.active && <span className="ml-2 text-amber-200">off</span>}
            </span>
            {isBuiltIn(p.id) ? (
              <span className="text-xs text-mist">Published price</span>
            ) : (
              <form action={toggleProductAction}>
                <input type="hidden" name="id" value={p.id} />
                <button className="text-xs underline underline-offset-4 hover:text-white">{p.active ? "Switch off" : "Switch on"}</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <form action={saveProductAction} className="mt-5 grid gap-3 rounded-[1.25rem] border border-white/10 bg-charcoal p-5 sm:grid-cols-6">
        <input name="name" required placeholder="Name, e.g. Dealer plan — 30 days" aria-label="Product name" className={cn(fieldClass, "sm:col-span-2")} />
        <select name="kind" aria-label="Type" className={fieldClass} defaultValue="subscription">
          <option value="subscription">Dealer subscription</option>
          <option value="ad">Paid advertising</option>
          <option value="feature">Featured listing</option>
        </select>
        <input name="price" required inputMode="numeric" placeholder="Price (KES)" aria-label="Price in KES" className={fieldClass} />
        <input name="days" required inputMode="numeric" placeholder="Days" aria-label="Days it lasts" className={fieldClass} />
        <button className={btnClass}>Add product</button>
        <input name="description" placeholder="Short description shown to members (optional)" aria-label="Description" className={cn(fieldClass, "sm:col-span-6")} />
      </form>
    </div>
  );
}
