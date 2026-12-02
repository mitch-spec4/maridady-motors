import type { Metadata } from "next";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { requirePerm } from "@/lib/admin/session";
import { listSubscribers, newsletterEnabled } from "@/lib/newsletter";
import { getSenderConfig } from "@/lib/forms/config";
import { formatDate, cn } from "@/lib/format";
import { AdminNav } from "../AdminNav";
import { listCampaigns } from "@/lib/campaigns";
import { deleteSubscriberAction, saveCampaignAction, sendCampaignAction } from "./actions";

export const metadata: Metadata = { title: "Newsletter subscribers", robots: { index: false, follow: false } };
// A campaign is sent to every confirmed subscriber in one request.
export const maxDuration = 60;

export default function SubscribersPage({ searchParams }: PageProps<"/admin/subscribers">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

const tone = { confirmed: "border-emerald-300/40 text-emerald-200", pending: "border-amber-300/40 text-amber-200", unsubscribed: "border-white/25 text-silver" };

async function Content({ searchParams }: { searchParams: PageProps<"/admin/subscribers">["searchParams"] }) {
  await requirePerm("content");
  const [subs, campaigns, sp, sender] = await Promise.all([listSubscribers(), listCampaigns(), searchParams, getSenderConfig()]);
  const n = (s: string) => subs.filter((x) => x.status === s).length;
  return (
    <div>
      <AdminNav active="subscribers" />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-mist">Newsletter</p>
          <h1 className="mt-3 font-display text-5xl">Subscribers</h1>
          <p className="mt-3 text-sm text-silver">
            {n("confirmed")} confirmed · {n("pending")} pending · {n("unsubscribed")} unsubscribed
          </p>
        </div>
        <a href="/admin/subscribers/export" download className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold hover:border-white">
          <Download aria-hidden className="size-4" /> Export confirmed (CSV)
        </a>
      </div>
      {typeof sp.saved === "string" && (
        <p role="status" className="mt-6 rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {sp.saved}
        </p>
      )}
      {!newsletterEnabled() && <p className="mt-6 text-sm text-amber-200">Sign-up is switched off (storage or SESSION_SECRET missing).</p>}
      {newsletterEnabled() && !sender && (
        <p className="mt-6 max-w-2xl text-sm text-amber-100">
          Confirmation emails are not switched on (no email provider is configured), so new sign-ups stay <strong>pending</strong>. Set RESEND_API_KEY and
          FORMS_FROM_EMAIL to send confirmation links. Only confirmed addresses should be emailed.
        </p>
      )}
      <ul className="mt-10 divide-y divide-white/10 rounded-[1.25rem] border border-white/10 bg-charcoal">
        {subs.map((s) => (
          <li key={s.email} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span className="min-w-0">
              <span className="block truncate font-medium">{s.email}</span>
              <span className="text-xs text-mist">Signed up {formatDate(s.createdAt)}</span>
            </span>
            <span className="flex items-center gap-4">
              <span className={cn("rounded-full border px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.15em]", tone[s.status])}>{s.status}</span>
              <form action={deleteSubscriberAction}>
                <input type="hidden" name="email" value={s.email} />
                <details>
                  <summary className="cursor-pointer list-none text-xs text-mist hover:text-white">Delete…</summary>
                  <button className="mt-2 rounded-full border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Delete permanently</button>
                </details>
              </form>
            </span>
          </li>
        ))}
        {subs.length === 0 && <li className="p-10 text-center text-silver">No subscribers yet.</li>}
      </ul>

      <h2 className="mt-16 font-display text-3xl">Campaigns</h2>
      <p className="mt-2 max-w-2xl text-sm text-silver">
        Plain-text emails to confirmed subscribers only. Every message carries the subscriber&apos;s own unsubscribe link, and a campaign can be sent once.
        {!sender && " Sending is switched off until an email provider is configured, but you can still write and save drafts."}
      </p>
      <form action={saveCampaignAction} className="mt-5 space-y-3 rounded-[1.25rem] border border-white/10 bg-charcoal p-5">
        <input name="subject" required minLength={5} maxLength={120} placeholder="Subject" aria-label="Subject" className="h-11 w-full rounded-xl border border-white/10 bg-ink px-3 text-sm text-white" />
        <textarea name="body" required minLength={20} maxLength={10000} rows={7} placeholder="Message (plain text)" aria-label="Message" className="w-full rounded-xl border border-white/10 bg-ink px-3 py-3 text-sm text-white" />
        <div className="flex flex-wrap items-center gap-3">
          <button name="intent" value="save" className="rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-ink hover:bg-brand-orange-light">
            Save draft
          </button>
          <input name="testTo" type="email" placeholder="Send a test to…" aria-label="Test email address" className="h-11 w-56 rounded-xl border border-white/10 bg-ink px-3 text-sm text-white" />
          <button name="intent" value="test" className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:border-white">
            Save and send test
          </button>
        </div>
      </form>
      <ul className="mt-5 space-y-3">
        {campaigns.map((c) => (
          <li key={c.id} className="rounded-[1.25rem] border border-white/10 p-5 text-sm">
            <p className="font-semibold">{c.subject}</p>
            <p className="mt-1 text-xs text-mist">
              {c.sentAt ? `Sent ${formatDate(c.sentAt)} to ${c.delivered}/${c.recipients} subscribers` : `Draft · ${formatDate(c.createdAt)}`} · {c.createdBy}
            </p>
            <details className="mt-3">
              <summary className="cursor-pointer text-silver hover:text-white">Read message</summary>
              <p className="mt-2 whitespace-pre-wrap text-silver">{c.body}</p>
            </details>
            {c.failedTo && c.failedTo.length > 0 && (
              <form action={sendCampaignAction} className="mt-4 flex flex-wrap items-center gap-4">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="retry" value="failed" />
                <span className="text-amber-200">{c.failedTo.length} subscriber{c.failedTo.length === 1 ? "" : "s"} did not receive it.</span>
                <button className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold hover:border-white">Retry those</button>
              </form>
            )}
            {!c.sentAt && (
              <form action={sendCampaignAction} className="mt-4 flex flex-wrap items-center gap-4">
                <input type="hidden" name="id" value={c.id} />
                <label className="flex items-center gap-2 text-silver">
                  <input type="checkbox" name="confirm" className="size-4 accent-white" /> Send to {n("confirmed")} confirmed subscriber{n("confirmed") === 1 ? "" : "s"} now
                </label>
                <button className="rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-ink hover:bg-brand-orange-light">Send campaign</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
