import { CheckCircle2 } from "lucide-react";
import { formatDate, formatKES, cn } from "@/lib/format";
import { leadStatuses, statusLabel } from "@/lib/leadStatus";
import type { PublicLead } from "@/lib/leads";

const steps = leadStatuses.filter((s) => s !== "lost");

/** What a customer sees about their request: where it is, what the team said, and any quote to answer. */
export function TrackView({ lead, email, action, pending }: { lead: PublicLead; email: string; action: (fd: FormData) => void; pending: boolean }) {
  const at = steps.indexOf(lead.status as (typeof steps)[number]);
  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="ref" value={lead.id} />
      <input type="hidden" name="email" value={email} />

      <div>
        <p className="eyebrow text-mist">
          {lead.label} · Reference {lead.id}
        </p>
        <h2 className="mt-2 font-display text-4xl">{lead.summary}</h2>
        <p className="mt-2 text-sm text-silver">Received {formatDate(lead.receivedAt)}</p>
      </div>

      {lead.status === "lost" ? (
        <p className="rounded-xl border border-white/15 px-4 py-3 text-sm text-silver">This request has been closed.</p>
      ) : (
        <ol className="flex flex-wrap gap-2" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s} aria-current={s === lead.status ? "step" : undefined} className={cn("rounded-full border px-3.5 py-1.5 text-xs font-semibold", i <= at ? "border-white bg-white text-ink" : "border-white/15 text-mist")}>
              {statusLabel[s]}
            </li>
          ))}
        </ol>
      )}

      {lead.quote && (
        <div className="rounded-[1.25rem] border border-white/15 bg-charcoal p-5">
          <p className="eyebrow text-mist">Quote</p>
          <p className="mt-2 font-display text-4xl">{formatKES(lead.quote.amount)}</p>
          {lead.quote.terms && <p className="mt-2 whitespace-pre-wrap text-sm text-silver">{lead.quote.terms}</p>}
          {lead.quote.response ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-silver">
              <CheckCircle2 aria-hidden className="size-4" /> You {lead.quote.response} this quote{lead.quote.respondedAt ? ` on ${formatDate(lead.quote.respondedAt)}` : ""}.
            </p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-3">
              <button name="intent" value="accept" disabled={pending} className="rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-ink hover:bg-brand-orange-light disabled:opacity-60">
                Accept quote
              </button>
              <button name="intent" value="decline" disabled={pending} className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold hover:border-white disabled:opacity-60">
                Decline
              </button>
            </div>
          )}
        </div>
      )}

      <div>
        <h3 className="font-display text-2xl">Updates</h3>
        {lead.updates.length === 0 ? (
          <p className="mt-3 text-sm text-silver">No updates yet. We will post them here as your request moves forward.</p>
        ) : (
          <ol className="mt-4 space-y-3 border-l border-white/15 pl-4">
            {lead.updates.map((u, i) => (
              <li key={`${u.at}-${i}`}>
                <p className="text-xs text-mist">
                  {u.at.slice(0, 10)} · {u.by}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm text-silver">{u.text}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div>
        <label htmlFor="track-reply" className="mb-2 block text-xs font-semibold text-silver">
          Send a message about this request
        </label>
        <textarea id="track-reply" name="text" rows={3} maxLength={1000} className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white focus:border-white/50 focus:outline-none" />
        <button name="intent" value="reply" disabled={pending} className="mt-3 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold hover:border-white disabled:opacity-60">
          Send message
        </button>
      </div>
    </form>
  );
}
