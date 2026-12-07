import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePerm } from "@/lib/admin/session";
import { listUsers } from "@/lib/accounts/store";
import { readAllStock } from "@/lib/stock/store";
import { accountsEnabled } from "@/lib/accounts/session";
import { formatDate } from "@/lib/format";
import { AdminNav } from "../AdminNav";
import { ResetPassword } from "./ResetPassword";
import { deleteUserAction, setDealerAction } from "./actions";

export const metadata: Metadata = { title: "Members", robots: { index: false, follow: false } };

export default function UsersPage() {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <Content />
      </Suspense>
    </section>
  );
}

async function Content() {
  await requirePerm("members");
  const [users, stock] = await Promise.all([listUsers(), readAllStock()]);
  return (
    <div>
      <AdminNav active="users" />
      <p className="eyebrow text-mist">Dealer &amp; seller accounts</p>
      <h1 className="mt-3 font-display text-5xl">Members</h1>
      {!accountsEnabled() && <p className="mt-6 text-sm text-amber-200">Accounts are switched off (storage or SESSION_SECRET missing).</p>}
      {users.length === 0 ? (
        <p className="mt-10 rounded-lg border border-dashed border-white/15 px-6 py-14 text-center text-silver">No members yet.</p>
      ) : (
        <ul className="mt-10 space-y-3">
          {users.map((u) => {
            const own = stock.filter((v) => v.ownerId === u.id);
            return (
              <li key={u.id} className="rounded-lg border border-white/10 bg-charcoal p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold">
                      {u.name} <span className="text-xs font-normal uppercase tracking-[0.15em] text-mist">· {u.type === "dealer" ? `Dealer — ${u.company}` : u.dealerRequested ? `Private seller · dealer application: ${u.company}` : "Private seller"}</span>
                    </p>
                    <p className="mt-1 text-sm text-silver">
                      {u.email} · {u.phone}
                    </p>
                    <p className="mt-1 text-xs text-mist">
                      Joined {formatDate(u.createdAt)} · {own.length} listing{own.length === 1 ? "" : "s"} ({own.filter((v) => v.status === "pending").length} pending)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <form action={setDealerAction}>
                      <input type="hidden" name="id" value={u.id} />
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
