import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Download, LogOut, Trash2 } from "lucide-react";
import { adminConfigured, getAdmin } from "@/lib/admin/session";
import { listStaff } from "@/lib/admin/staff";
import { listEnquiries } from "@/lib/forms/store";
import { formDefinitions } from "@/lib/forms/definitions";
import { getDeliveryMode, getRetentionDays } from "@/lib/forms/config";
import type { FormKind } from "@/lib/forms/types";
import { leadFromEnquiry, leadStatuses, listLeads, statusLabel, type LeadStatus } from "@/lib/leads";
import { formatDate, formatKES, cn } from "@/lib/format";
import { btnClass, fieldClass, ghostBtn } from "./AdminFrame";
import { deleteLeadAction, leadAction } from "./leads/actions";
import { logoutAction } from "./actions";
import { LoginForm } from "./LoginForm";
import { AdminNav, firstAllowedHref } from "./AdminNav";

export const metadata: Metadata = { title: "Leads" };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

const tone: Record<LeadStatus, string> = {
  new: "border-sky-300/40 text-sky-200",
  contacted: "border-white/25 text-silver",
  quoted: "border-amber-300/40 text-amber-200",
  approved: "border-emerald-300/40 text-emerald-200",
  in_progress: "border-emerald-300/40 text-emerald-200",
  completed: "border-emerald-300/60 text-emerald-100",
  lost: "border-white/15 text-mist",
};

async function AdminContent({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  if (!adminConfigured()) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-5xl">Back office</h1>
        <p className="mt-4 text-silver">
          The back office is switched off until the owner sets the <code>ADMIN_PASSWORD</code> and <code>SESSION_SECRET</code> environment variables.
        </p>
      </div>
    );
  }

  const admin = await getAdmin();
  if (!admin) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-5xl">Back office</h1>
        <p className="mt-4 text-silver">For the site owner and staff. Enquiries and customer details are private.</p>
        <LoginForm />
      </div>
    );
  }
  if (!admin.perms.includes("leads")) {
    // Staff whose role has no leads inbox start on the first section they can open.
    const first = firstAllowedHref(admin.perms);
    if (first !== "/admin") redirect(first);
    return (
      <div>
        <AdminNav active="" />
        <p className="text-silver">Your role has no sections yet. Ask an administrator to change it.</p>
        <form action={logoutAction} className="mt-6">
          <button className={ghostBtn}>
            <LogOut aria-hidden className="size-4" /> Sign out
          </button>
        </form>
      </div>
    );
  }

  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const kind = one("kind") in formDefinitions ? (one("kind") as FormKind) : undefined;
  const status = leadStatuses.find((s) => s === one("status"));
  const q = one("q").trim().toLowerCase().slice(0, 80);
  const view = one("view"); // "mine" | "due"
  const open = one("open");

  const [enquiries, stored, staff] = await Promise.all([listEnquiries(500), listLeads(), listStaff()]);
  const byId = new Map(stored.map((l) => [l.id, l]));
  const today = new Date().toISOString().slice(0, 10);
  const all = enquiries.map((e) => ({ e, lead: byId.get(e.id) ?? leadFromEnquiry(e, e.photos) }));
  const items = all.filter(
    ({ e, lead }) =>
      (!kind || e.kind === kind) &&
      (!status || lead.status === status) &&
      (view !== "mine" || lead.assignee === admin.id) &&
      (view !== "due" || (lead.followUp && lead.followUp <= today && !["completed", "lost"].includes(lead.status))) &&
      (!q || `${lead.name} ${lead.email} ${lead.phone} ${lead.id} ${lead.summary}`.toLowerCase().includes(q)),
  );
  const dueCount = all.filter(({ lead }) => lead.followUp && lead.followUp <= today && !["completed", "lost"].includes(lead.status)).length;
  const mode = getDeliveryMode();
  const href = (p: Record<string, string>) => `/admin?${new URLSearchParams({ ...(kind ? { kind } : {}), ...(status ? { status } : {}), ...(view ? { view } : {}), ...p }).toString()}`;

  return (
    <div>
      <AdminNav active="enquiries" />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-mist">Leads &amp; requests</p>
          <h1 className="mt-3 font-display text-5xl">Leads</h1>
          <p className="mt-3 max-w-xl text-sm text-silver">
            Mode: <strong className="text-white">{mode === "live" ? "live (emailed to Maridady)" : "demo (not sent to Maridady)"}</strong>. Leads are deleted automatically{" "}
            {getRetentionDays()} days after their last update.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href="/admin/export" download className={ghostBtn}>
            <Download aria-hidden className="size-4" /> Export CSV
          </a>
          <form action={logoutAction}>
            <button className={ghostBtn}>
              <LogOut aria-hidden className="size-4" /> Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Quick views">
        <Chip href="/admin" active={!kind && !status && !view && !q} label={`All ${all.length}`} />
        <Chip href="/admin?view=mine" active={view === "mine"} label="Assigned to me" />
        <Chip href="/admin?view=due" active={view === "due"} label={`Follow-ups due ${dueCount}`} />
        {leadStatuses.map((s) => (
          <Chip key={s} href={`/admin?status=${s}`} active={status === s} label={`${statusLabel[s]} ${all.filter((x) => x.lead.status === s).length}`} />
        ))}
      </div>
      <nav aria-label="Filter by form" className="mt-3 flex flex-wrap gap-2">
        {(Object.keys(formDefinitions) as FormKind[]).filter((k) => k !== "review").map((k) => (
          <Chip key={k} href={href({ kind: k })} active={kind === k} label={`${formDefinitions[k].label} ${all.filter((x) => x.e.kind === k).length}`} />
        ))}
      </nav>
      <form className="mt-5 flex max-w-md gap-3">
        <input name="q" defaultValue={q} placeholder="Find by name, email, phone or reference" aria-label="Search leads" className={fieldClass} />
        <button className={btnClass}>Search</button>
      </form>

      {items.length === 0 ? (
        <p className="mt-12 rounded-lg border border-dashed border-white/15 px-6 py-16 text-center text-silver">No leads match.</p>
      ) : (
        <ul className="mt-8 space-y-3">
          {items.map(({ e, lead }) => (
            <li key={e.pathname} className="rounded-lg border border-white/10 bg-charcoal">
              <details className="group" open={open === e.id}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5">
                  <span>
                    <span className="block font-semibold">{lead.name || "—"}</span>
                    <span className="block text-xs text-mist">
                      {e.label}
                      {lead.summary !== e.label ? ` · ${lead.summary}` : ""} · {lead.phone || lead.email}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center justify-end gap-2 text-right text-xs text-mist">
                    {lead.followUp && lead.followUp <= today && !["completed", "lost"].includes(lead.status) && (
                      <span className="rounded-md border border-red-300/40 px-2.5 py-1 font-semibold text-red-200">Follow up</span>
                    )}
                    {lead.assigneeName && <span>{lead.assigneeName}</span>}
                    <span className={cn("rounded-md border px-2.5 py-1 font-semibold uppercase tracking-[0.12em]", tone[lead.status])}>{statusLabel[lead.status]}</span>
                    <span>
                      <time dateTime={e.receivedAt}>{formatDate(e.receivedAt)}</time> · Ref {e.id}
                      {e.email === "sent" ? " · emailed" : e.email === "failed" ? " · email failed" : ""}
                    </span>
                  </span>
                </summary>
                <div className="border-t border-white/10 p-5">
                  <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                    {e.fields.map((f) => (
                      <div key={f.name} className={["message", "condition", "notes", "comments"].includes(f.name) ? "sm:col-span-2" : ""}>
                        <dt className="text-xs text-mist">{f.label}</dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {lead.photos && lead.photos.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-3">
                      {lead.photos.map((p) => (
                        <a key={p} href={p} target="_blank" rel="noopener noreferrer" className="relative block size-24 overflow-hidden rounded-lg bg-carbon">
                          <Image src={p} alt="Photo supplied with the request" fill sizes="96px" className="object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                  {lead.documents && lead.documents.length > 0 && (
                    <ul className="mt-5 flex flex-wrap gap-3 text-sm">
                      {lead.documents.map((d) => (
                        <li key={d.id}>
                          <a href={`/admin/documents/${d.id}`} target="_blank" rel="noopener noreferrer" className="inline-block rounded-md border border-white/15 px-3 py-1.5 underline-offset-4 hover:underline">
                            {d.label} (private)
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {e.vehicle && (
                    <Link href={`/vehicles/${e.vehicle.slug}`} className="mt-5 inline-block text-sm underline underline-offset-4">
                      View vehicle page
                    </Link>
                  )}

                  <form action={leadAction} className="mt-6 grid gap-3 rounded-md border border-white/10 p-4 sm:grid-cols-4">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="intent" value="update" />
                    <label className="text-xs text-mist">
                      Status
                      <select name="status" defaultValue={lead.status} className={cn(fieldClass, "mt-1")}>
                        {leadStatuses.map((s) => (
                          <option key={s} value={s}>
                            {statusLabel[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs text-mist">
                      Assigned to
                      <select name="assignee" defaultValue={lead.assignee ?? ""} className={cn(fieldClass, "mt-1")}>
                        <option value="">Unassigned</option>
                        <option value="owner">Owner</option>
                        {staff.filter((s) => s.active).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs text-mist">
                      Follow up on
                      <input type="date" name="followUp" defaultValue={lead.followUp ?? ""} className={cn(fieldClass, "mt-1")} />
                    </label>
                    <button className={cn(btnClass, "self-end")}>Save</button>
                  </form>

                  <form action={leadAction} className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
                    <input type="hidden" name="id" value={e.id} />
                    <textarea name="text" required rows={2} maxLength={2000} placeholder="Write a note or a message…" aria-label="Note or message" className={cn(fieldClass, "h-auto py-2")} />
                    <div className="flex flex-col gap-2">
                      <button name="intent" value="note" className={ghostBtn}>
                        Save internal note
                      </button>
                      <button name="intent" value="message" className={btnClass} title="Visible to the customer on their tracking page and sent by email when email is configured">
                        Message customer
                      </button>
                    </div>
                  </form>

                  {["import", "sale", "vehicle", "tradein", "finance"].includes(e.kind) && (
                    <form action={leadAction} className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr_auto]">
                      <input type="hidden" name="id" value={e.id} />
                      <input type="hidden" name="intent" value="quote" />
                      <input name="amount" required inputMode="numeric" placeholder="Quote (KES)" aria-label="Quote amount in KES" className={fieldClass} />
                      <input name="text" maxLength={600} placeholder="Terms, what is included, validity…" aria-label="Quote terms" className={fieldClass} />
                      <button className={btnClass}>Send quote</button>
                    </form>
                  )}
                  {lead.quote && (
                    <p className="mt-3 text-sm text-silver">
                      Quote {formatKES(lead.quote.amount)} · {lead.quote.response ? `customer ${lead.quote.response}` : "awaiting the customer’s answer"}
                    </p>
                  )}

                  {lead.timeline.length > 0 && (
                    <ol className="mt-6 space-y-2 border-l border-white/15 pl-4 text-sm">
                      {[...lead.timeline].reverse().map((t, i) => (
                        <li key={`${t.at}-${i}`}>
                          <p className="text-xs text-mist">
                            {t.at.slice(0, 16).replace("T", " ")} · {t.by} · {t.visible ? "visible to customer" : "internal"}
                          </p>
                          <p className="whitespace-pre-wrap break-words text-silver">{t.text}</p>
                        </li>
                      ))}
                    </ol>
                  )}

                  <form action={deleteLeadAction} className="mt-6 flex justify-end">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="pathname" value={e.pathname} />
                    <details>
                      <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-xs text-mist hover:text-white">
                        <Trash2 aria-hidden className="size-3.5" /> Delete…
                      </summary>
                      <button className="mt-2 rounded-md border border-red-400/50 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/10">Permanently delete this lead</button>
                    </details>
                  </form>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Chip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("rounded-md border px-4 py-2 text-xs font-semibold transition-colors", active ? "border-white bg-white text-ink" : "border-white/15 text-silver hover:border-white/40 hover:text-white")}
    >
      {label}
    </Link>
  );
}

