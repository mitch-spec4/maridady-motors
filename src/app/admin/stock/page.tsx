import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Download, Plus } from "lucide-react";
import { requirePerm } from "@/lib/admin/session";
import { isInitialised, readAllStock, stockEditable } from "@/lib/stock/store";
import { feeDue, vehicleTitle, type ListingStatus } from "@/lib/stock/types";
import { listingFeeProduct } from "@/lib/payments/store";
import { listUsers } from "@/lib/accounts/store";
import { formatDate, formatKES, cn } from "@/lib/format";
import { AdminNav } from "../AdminNav";
import { deleteStockAction, importSnapshotAction, setStatusAction, waiveFeeAction } from "./actions";
import { CsvImport } from "./CsvImport";

export const metadata: Metadata = { title: "Stock admin", robots: { index: false, follow: false } };
// Bulk CSV imports save up to 200 listings in one request.
export const maxDuration = 60;

const statuses: ListingStatus[] = ["pending", "published", "reserved", "hidden", "rejected", "sold"];
const label: Record<ListingStatus, string> = { pending: "Pending review", published: "Live", reserved: "Reserved", rejected: "Rejected", sold: "Sold", hidden: "Unpublished" };
const tone: Record<ListingStatus, string> = {
  pending: "border-amber-300/40 text-amber-200",
  published: "border-emerald-300/40 text-emerald-200",
  reserved: "border-sky-300/40 text-sky-200",
  hidden: "border-white/25 text-mist",
  rejected: "border-red-300/40 text-red-200",
  sold: "border-white/25 text-silver",
};

export default function StockAdminPage({ searchParams }: PageProps<"/admin/stock">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/stock">["searchParams"] }) {
  await requirePerm("stock");
  const sp = await searchParams;
  const filter = statuses.find((s) => s === sp.status);
  const q = (typeof sp.q === "string" ? sp.q : "").trim().toLowerCase().slice(0, 60);
  const [all, initialised, fee, users] = await Promise.all([readAllStock(), isInitialised(), listingFeeProduct(), listUsers().catch(() => [])]);
  const editable = stockEditable();
  const ownerName = new Map(users.map((u) => [u.id, u.company || u.name]));
  // Owner filter: a member id, "maridady" for the dealership's own stock, or "demo" for demo inventory.
  const owner = typeof sp.owner === "string" ? sp.owner : "";
  const byOwner = (v: (typeof all)[number]) => !owner || (owner === "maridady" ? v.source === "maridady" : owner === "demo" ? Boolean(v.demo) : v.ownerId === owner);
  const matching = (filter ? all.filter((v) => v.status === filter) : all)
    .filter(byOwner)
    .filter((v) => !q || `${v.year} ${v.make} ${v.model} ${v.colour} ${v.slug} ${v.location ?? ""} ${ownerName.get(v.ownerId ?? "") ?? ""}`.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const PER_PAGE = 30;
  const pages = Math.max(1, Math.ceil(matching.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const items = matching.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const keep = (extra: Record<string, string>) => `/admin/stock?${new URLSearchParams(Object.entries({ q, status: filter ?? "", owner, ...extra }).filter(([, x]) => x)).toString()}`;
  const owners = users.filter((u) => all.some((v) => v.ownerId === u.id)).sort((a, b) => (a.company || a.name).localeCompare(b.company || b.name));
  const count = (s: ListingStatus) => all.filter((v) => v.status === s).length;

  return (
    <div>
      <AdminNav active="stock" />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-mist">Stock</p>
          <h1 className="mt-3 font-display text-5xl">Listings</h1>
        </div>
        {editable && initialised && (
          <div className="flex flex-wrap gap-3">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a file download, not a page */}
            <a href="/admin/stock/export" className="inline-flex items-center gap-2 rounded-md border border-white/20 px-5 py-3.5 text-sm font-semibold hover:border-white">
              <Download aria-hidden className="size-4" /> Export CSV
            </a>
            <Link href="/admin/stock/new" className="inline-flex items-center gap-2 rounded-md bg-brand-orange px-6 py-3.5 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light">
              <Plus aria-hidden className="size-4" /> Add a vehicle
            </Link>
          </div>
        )}
      </div>

      {sp.fee === "unpaid" && (
        <p role="alert" className="mt-8 rounded-md border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          That listing&apos;s fee has not been paid yet. Waive the fee if you want to approve it anyway.
        </p>
      )}
      {(sp.saved || sp.imported) && (
        <p role="status" className="mt-8 rounded-md border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {sp.imported ? "The listing snapshot was imported. You can now edit every vehicle." : "Saved."}
        </p>
      )}

      {!editable && (
        <p className="mt-8 rounded-md border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          Storage is not connected here, so listings are read-only.
        </p>
      )}
      {editable && !initialised && (
        <div className="mt-8 rounded-lg border border-white/15 bg-charcoal p-6">
          <h2 className="font-display text-3xl">Import the original listings</h2>
          <p className="mt-2 max-w-2xl text-sm text-silver">
            The site is currently showing the built-in snapshot of {all.length} maridadymotors.com listings (captured 30 November 2026) read-only. Import them
            once to turn them into editable stock: you can then change prices, mark vehicles sold, add new ones and approve member listings.
          </p>
          <form action={importSnapshotAction} className="mt-5">
            <button className="rounded-md bg-brand-orange px-6 py-3 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light">Import {all.length} listings</button>
          </form>
        </div>
      )}

      {editable && initialised && <CsvImport />}

      <form className="mt-8 flex max-w-2xl flex-wrap gap-3">
        <input name="q" defaultValue={q} placeholder="Find a vehicle by make, model, year, colour or dealer" aria-label="Search stock" className="h-11 min-w-0 flex-1 rounded-md border border-white/10 bg-ink px-3 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none" />
        {filter && <input type="hidden" name="status" value={filter} />}
        <select name="owner" defaultValue={owner} aria-label="Owner" className="h-11 rounded-md border border-white/10 bg-ink px-3 text-sm text-white">
          <option value="">All owners</option>
          <option value="maridady">Maridady stock</option>
          <option value="demo">Demo inventory</option>
          {owners.map((u) => (
            <option key={u.id} value={u.id}>
              {u.company || u.name}
              {u.type === "dealer" ? " (dealer)" : " (seller)"}
            </option>
          ))}
        </select>
        <button className="rounded-md bg-brand-orange px-5 py-2.5 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light">Search</button>
      </form>

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        <Chip href={keep({ status: "" })} active={!filter} text={`All ${all.length}`} />
        {statuses.map((s) => (
          <Chip key={s} href={keep({ status: s })} active={filter === s} text={`${label[s]} ${count(s)}`} />
        ))}
      </nav>

      <ul className="mt-8 space-y-3">
        {items.map((v) => (
          <li key={v.slug} className="rounded-lg border border-white/10 bg-charcoal p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
              <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-carbon">
                <Image src={v.images[0]} alt="" fill sizes="112px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{vehicleTitle(v)}</p>
                <p className="text-sm text-mist">
                  {v.price ? formatKES(v.price) : "No price"} · {v.source === "maridady" ? "Maridady" : `${v.source === "dealer" ? "Dealer" : "Private seller"}${v.ownerId && ownerName.get(v.ownerId) ? `: ${ownerName.get(v.ownerId)}` : ""}`}
                  {v.demo ? " · demo" : ""} · updated {formatDate(v.updatedAt)}
                </p>
                <span className={cn("mt-2 inline-block rounded-md border px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.15em]", tone[v.status])}>
                  {label[v.status]}
                </span>
                {v.featured && <span className="ml-2 text-[0.6875rem] uppercase tracking-[0.15em] text-silver">Featured</span>}
                {feeDue(v, fee.active) ? (
                  <span className="ml-2 inline-block rounded-md border border-amber-300/40 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.15em] text-amber-200">Listing fee not paid</span>
                ) : (
                  v.listingFee &&
                  v.listingFee.status !== "unpaid" &&
                  (v.status === "pending" || v.status === "rejected") && (
                    <span className="ml-2 text-[0.6875rem] uppercase tracking-[0.15em] text-silver">{v.listingFee.status === "paid" ? "Fee paid" : "Fee waived"}</span>
                  )
                )}
                {v.rejectionReason && <p className="mt-2 text-sm text-red-200">Reason: {v.rejectionReason}</p>}
              </div>
              {editable && initialised && (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <Link href={`/admin/stock/${v.slug}`} className="underline underline-offset-4 hover:text-white">
                    Edit
                  </Link>
                  {(v.status === "published" || v.status === "reserved") && (
                    <Link href={`/vehicles/${v.slug}`} className="underline underline-offset-4 hover:text-white">
                      View
                    </Link>
                  )}
                  {(v.status === "pending" || v.status === "rejected") &&
                    (feeDue(v, fee.active) ? (
                      <form action={waiveFeeAction}>
                        <input type="hidden" name="slug" value={v.slug} />
                        <details>
                          <summary className="cursor-pointer list-none text-mist hover:text-white">Waive fee…</summary>
                          <button className="mt-2 rounded-md border border-white/30 px-3 py-1.5 text-xs font-semibold hover:bg-white/10">Waive the fee and allow approval</button>
                        </details>
                      </form>
                    ) : (
                      <StatusButton slug={v.slug} status="published" text="Approve" />
                    ))}
                  {v.status === "published" && <StatusButton slug={v.slug} status="reserved" text="Reserve" />}
                  {v.status === "reserved" && <StatusButton slug={v.slug} status="published" text="Make available" />}
                  {(v.status === "published" || v.status === "reserved") && <StatusButton slug={v.slug} status="sold" text="Mark sold" />}
                  {(v.status === "published" || v.status === "reserved") && <StatusButton slug={v.slug} status="hidden" text="Unpublish" />}
                  {v.status === "hidden" && <StatusButton slug={v.slug} status="published" text="Publish" />}
                  {v.status === "sold" && <StatusButton slug={v.slug} status="published" text="Relist" />}
                  {v.status === "pending" && (
                    <form action={setStatusAction}>
                      <input type="hidden" name="slug" value={v.slug} />
                      <input type="hidden" name="status" value="rejected" />
                      <details>
                        <summary className="cursor-pointer list-none text-mist hover:text-white">Reject…</summary>
                        <input name="reason" aria-label="Reason for rejecting" placeholder="Reason shown to the seller" maxLength={300} className="mt-2 h-10 w-56 rounded-lg border border-white/10 bg-ink px-3 text-xs text-white" />
                        <button className="ml-2 rounded-md border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Reject</button>
                      </details>
                    </form>
                  )}
                  <form action={deleteStockAction}>
                    <input type="hidden" name="slug" value={v.slug} />
                    <details>
                      <summary className="cursor-pointer list-none text-mist hover:text-white">Delete…</summary>
                      <button className="mt-2 rounded-md border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Delete permanently</button>
                    </details>
                  </form>
                </div>
              )}
            </div>
          </li>
        ))}
        {items.length === 0 && <li className="rounded-lg border border-dashed border-white/15 px-6 py-14 text-center text-silver">Nothing here.</li>}
      </ul>
      {matching.length === 0 && <p className="mt-8 rounded-lg border border-dashed border-white/15 px-6 py-10 text-center text-silver">No listings match these filters.</p>}
      {pages > 1 && (
        <nav aria-label="Stock pages" className="mt-6 flex flex-wrap items-center gap-2 text-sm">
          {Array.from({ length: pages }, (_, k) => k + 1).map((n) => (
            <Chip key={n} href={keep({ page: String(n) })} active={n === page} text={String(n)} />
          ))}
          <span className="ml-2 text-mist">{matching.length} listings</span>
        </nav>
      )}
    </div>
  );
}

function StatusButton({ slug, status, text }: { slug: string; status: ListingStatus; text: string }) {
  return (
    <form action={setStatusAction}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="status" value={status} />
      <button className="underline underline-offset-4 hover:text-white">{text}</button>
    </form>
  );
}

function Chip({ href, active, text }: { href: string; active: boolean; text: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("rounded-md border px-4 py-2 text-xs font-semibold transition-colors", active ? "border-white bg-white text-ink" : "border-white/15 text-silver hover:border-white/40 hover:text-white")}
    >
      {text}
    </Link>
  );
}
