import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePerm } from "@/lib/admin/session";
import { listUsers } from "@/lib/accounts/store";
import { readAllStock } from "@/lib/stock/store";
import { accountsEnabled } from "@/lib/accounts/session";
import { formatDate } from "@/lib/format";
import { AdminNav } from "../AdminNav";
import { ResetPassword } from "./ResetPassword";
import Link from "next/link";
import { deleteUserAction, setDealerAction, setSuspendedAction } from "./actions";
import { cn } from "@/lib/format";

export const metadata: Metadata = { title: "Members", robots: { index: false, follow: false } };

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

const views = [
  ["all", "All"],
  ["applications", "Dealer applications"],
  ["dealers", "Dealers"],
  ["sellers", "Private sellers"],
  ["buyers", "Buyers"],
  ["suspended", "Suspended"],
  ["demo", "Demo accounts"],
] as const;

async function Content({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  await requirePerm("members");
  const sp = await searchParams;
  const show = views.find(([k]) => k === sp.show)?.[0] ?? "all";
  const [everyone, stock] = await Promise.all([listUsers(), readAllStock()]);
  const match: Record<(typeof views)[number][0], (u: (typeof everyone)[number]) => boolean> = {
    all: () => true,
    applications: (u) => Boolean(u.dealerRequested) && u.type !== "dealer",
    dealers: (u) => u.type === "dealer",
    sellers: (u) => u.type === "seller",
    buyers: (u) => u.type === "buyer",
    suspended: (u) => Boolean(u.suspended),
    demo: (u) => Boolean(u.demo),
  };
  const users = everyone.filter(match[show]).sort((a, b) => Number(Boolean(b.dealerRequested)) - Number(Boolean(a.dealerRequested)) || b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <AdminNav active="users" />
      <p className="eyebrow text-mist">Dealer &amp; seller accounts</p>
      <h1 className="mt-3 font-display text-5xl">Members</h1>
      {!accountsEnabled() && <p className="mt-6 text-sm text-amber-200">Accounts are switched off (storage or SESSION_SECRET missing).</p>}
      <nav aria-label="Filter members" className="mt-8 flex flex-wrap gap-2">
        {views.map(([k, text]) => (
          <Link key={k} href={k === "all" ? "/admin/users" : `/admin/users?show=${k}`} aria-current={show === k ? "page" : undefined} className={cn("rounded-md border px-4 py-2 text-xs font-semibold", show === k ? "border-white bg-white text-ink" : "border-white/15 text-silver hover:border-white/40 hover:text-white")}>
            {text} {everyone.filter(match[k]).length}
          </Link>
        ))}
      </nav>
      {users.length === 0 ? (
        <p className="mt-10 rounded-lg border border-dashed border-white/15 px-6 py-14 text-center text-silver">{everyone.length === 0 ? "No members yet." : "No members in this view."}</p>
      ) : (
        <ul className="mt-10 space-y-3">
          {users.map((u) => {
            const own = stock.filter((v) => v.ownerId === u.id);
            return (
              <li key={u.id} className="rounded-lg border border-white/10 bg-charcoal p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold">
                      {u.name} <span className="text-xs font-normal uppercase tracking-[0.15em] text-mist">· {u.type === "dealer" ? `Dealer — ${u.company}` : u.dealerRequested ? `Private seller · dealer application: ${u.company}` : u.type === "buyer" ? "Buyer" : "Private seller"}</span>
                      {u.suspended && <span className="ml-2 rounded-md border border-red-300/40 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.15em] text-red-200">Suspended</span>}
                      {u.demo && <span className="ml-2 rounded-md border border-amber-300/40 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.15em] text-amber-200">Demo</span>}
                    </p>
                    <p className="mt-1 text-sm text-silver">
                      {u.email} · {u.phone}
                    </p>
                    {(u.dealerKind || u.country || u.comment) && (
                      <p className="mt-1 text-xs text-silver">Application: {[u.dealerKind, u.country, u.comment].filter(Boolean).join(" · ")}</p>
                    )}
                    {u.verification && Object.values(u.verification).some(Boolean) && (
                      <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-silver">
                        {u.verification.refereeName && <span>Referee: {[u.verification.refereeName, u.verification.refereePhone, u.verification.refereeEmail].filter(Boolean).join(", ")}</span>}
                        {u.verification.idDoc && <a href={`/admin/documents/${u.verification.idDoc}`} target="_blank" rel="noopener noreferrer" className="underline">Government ID (private)</a>}
                        {u.verification.logbookDoc && <a href={`/admin/documents/${u.verification.logbookDoc}`} target="_blank" rel="noopener noreferrer" className="underline">Logbook (private)</a>}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-mist">
                      Joined {formatDate(u.createdAt)} · {own.length} listing{own.length === 1 ? "" : "s"} ({own.filter((v) => v.status === "pending").length} pending)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    {own.length > 0 && (
                      <Link href={`/admin/stock?owner=${u.id}`} className="underline underline-offset-4 hover:text-white">
                        Inventory ({own.length})
                      </Link>
                    )}
                    {u.type === "dealer" && !u.suspended && (
                      <Link href={`/dealers/${u.id}`} className="underline underline-offset-4 hover:text-white">
                        Public profile
                      </Link>
                    )}
                    <form action={setSuspendedAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="show" value={show === "all" ? "" : show} />
                      <input type="hidden" name="suspend" value={u.suspended ? "0" : "1"} />
                      <button className="rounded-md px-3 py-1.5 text-xs font-semibold text-silver hover:bg-white/10 hover:text-white">{u.suspended ? "Reactivate" : "Suspend"}</button>
                    </form>
                    <form action={setDealerAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="show" value={show === "all" ? "" : show} />
                      <input type="hidden" name="dealer" value={u.type === "dealer" ? "0" : "1"} />
                      <button className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20">{u.type === "dealer" ? "Remove dealer status" : "Approve as dealer"}</button>
                    </form>
                    <ResetPassword id={u.id} />
                    <form action={deleteUserAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <details>
                        <summary className="cursor-pointer list-none text-mist hover:text-white">Delete…</summary>
                        <button className="mt-2 rounded-md border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">
                          Delete member and their listings
                        </button>
                      </details>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
