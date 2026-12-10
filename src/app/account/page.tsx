import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LogOut, Plus } from "lucide-react";
import { accountsEnabled, currentUser } from "@/lib/accounts/session";
import { readAllStock } from "@/lib/stock/store";
import { listLeadsFor, listLeadsForDealer, statusLabel as leadStatusLabel } from "@/lib/leads";
import { listNotifications } from "@/lib/notify";
import { mpesaMode } from "@/lib/payments/mpesa";
import { LISTING_FEE_ID } from "@/lib/payments/fee";
import { listPaymentsFor, listProducts, paymentLabel } from "@/lib/payments/store";
import { PayPanel } from "@/components/payments/PayPanel";
import { ListingProgress } from "@/components/vehicles/ListingProgress";
import { feeDue, vehicleTitle, type ListingStatus, type Vehicle } from "@/lib/stock/types";
import { formatDate, formatKES, cn } from "@/lib/format";
import { Notice } from "@/components/ui/Notice";
import { ButtonLink } from "@/components/ui/Button";
import { AuthForms } from "./AuthForms";
import { DeleteAccount } from "./DeleteAccount";
import { PasswordForm, ProfileForm } from "./ProfileForms";
import { deleteListingAction, logoutAction, markNotificationsReadAction, setOwnStatusAction, updateDealerLeadAction } from "./actions";
import { isLaunched } from "@/lib/forms/config";

export const metadata: Metadata = {
  title: "Your account",
  description: "Sign in to post and manage your vehicle listings.",
  robots: { index: false, follow: false },
};

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <Suspense fallback={<p className="text-sm text-mist">Loading…</p>}>
        <AccountContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

const statusLabel: Record<ListingStatus, { text: string; tone: string }> = {
  pending: { text: "Pending review", tone: "border-amber-300/40 text-amber-200" },
  published: { text: "Live", tone: "border-emerald-300/40 text-emerald-200" },
  reserved: { text: "Reserved", tone: "border-sky-300/40 text-sky-200" },
  rejected: { text: "Needs changes", tone: "border-red-300/40 text-red-200" },
  sold: { text: "Sold", tone: "border-white/25 text-silver" },
  hidden: { text: "Unpublished", tone: "border-white/25 text-mist" },
};

async function AccountContent({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const sp = await searchParams;

  if (!accountsEnabled()) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-5xl">Your account</h1>
        <p className="mt-4 text-silver">Accounts are not switched on for this site yet.</p>
      </div>
    );
  }

  const user = await currentUser();
  if (!user) {
    return (
      <div>
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-mist">Dealers &amp; sellers</p>
          <h1 className="mt-3 font-display text-5xl sm:text-6xl">Post your vehicle</h1>
          <p className="mt-4 text-silver">
            Create a free account to list a car for sale. {sp.deleted ? "Your account and listings have been deleted." : ""}
          </p>
          {sp.reset && (
            <p role="status" className="mx-auto mt-6 max-w-md rounded-md border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
              Your password was changed. Sign in with the new one.
            </p>
          )}
          <p className="mt-4 text-sm">
            <Link href="/sell" className="underline underline-offset-4 hover:text-white">
              See how selling works, step by step
            </Link>
          </p>
          {isLaunched() ? (
            <Notice className="mt-8 text-left" title="How it works">
              The Maridady Motors team checks every listing before it appears on the website, and handles the enquiries it receives.
            </Notice>
          ) : (
            <Notice className="mt-8 text-left" title="How this works on the concept site">
              This is an independent concept site, not Maridady Motors. Listings are reviewed by the site owner before they
              appear here, and enquiries go to the owner&apos;s inbox. They are not posted on maridadymotors.com.
            </Notice>
          )}
        </div>
        <div className="mt-12">
          <AuthForms initialTab={sp.tab === "register" ? "register" : "login"} />
        </div>
      </div>
    );
  }

  const [stock, notes, leads, products, payments, inbound] = await Promise.all([readAllStock(), listNotifications(user.id), listLeadsFor(user.id), listProducts(), listPaymentsFor(user.id), listLeadsForDealer(user.id)]);
  const all = stock.filter((v) => v.ownerId === user.id);
  // Inventory tools: search, status filter, sort and pages, all applied on the server to the member's own listings only.
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const fStatus = typeof sp.status === "string" && sp.status in statusLabel ? (sp.status as ListingStatus) : "";
  const sort = typeof sp.sort === "string" ? sp.sort : "updated";
  const filtered = all
    .filter((v) => (!q || `${vehicleTitle(v)} ${v.slug} ${v.colour}`.toLowerCase().includes(q)) && (!fStatus || v.status === fStatus))
    .sort((a, b) =>
      sort === "price-desc" ? (b.price ?? 0) - (a.price ?? 0) : sort === "price-asc" ? (a.price ?? Infinity) - (b.price ?? Infinity) : sort === "year" ? b.year - a.year : b.updatedAt.localeCompare(a.updatedAt),
    );
  const PER_PAGE = 10;
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const mine = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const back = new URLSearchParams(Object.entries({ q, status: fStatus, sort: sort === "updated" ? "" : sort, page: page > 1 ? String(page) : "" }).filter(([, v]) => v)).toString();
  const pageHref = (n: number) => `/account?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(back)), page: String(n) }).toString()}#listings`;
  const count = (s: ListingStatus) => all.filter((v) => v.status === s).length;
  const enquiries = inbound.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const openEnquiries = enquiries.filter((l) => l.status === "new").length;
  const requests = leads.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const unread = notes.filter((n) => !n.read).length;
  const mode = mpesaMode();
  const active = products.filter((p) => p.active);
  const featureItems = active.filter((p) => p.kind === "feature");
  const planItems = active.filter((p) => p.kind === "subscription" || p.kind === "ad");
  const fee = products.find((p) => p.id === LISTING_FEE_ID)!;
  const hasPlan = Boolean(user.plan && user.plan.until > new Date().toISOString());
  const myPayments = payments;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-mist">{user.type === "dealer" ? `Dealer · ${user.company}` : user.dealerRequested ? "Private seller · dealer approval pending" : user.type === "buyer" ? "Buyer" : "Private seller"}</p>
          <h1 className="mt-3 font-display text-5xl">Hello, {user.name.split(" ")[0]}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/account/listings/new">
            <Plus aria-hidden className="size-4" /> Post a vehicle
          </ButtonLink>
          <form action={logoutAction}>
            <button className="inline-flex items-center gap-2 rounded-md border border-white/20 px-5 py-3.5 text-sm font-semibold hover:border-white">
              <LogOut aria-hidden className="size-4" /> Sign out
            </button>
          </form>
        </div>
      </div>

      {all.length > 0 && (
        <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Live", count("published")],
            ["Reserved", count("reserved")],
            ["Pending review", count("pending") + count("rejected")],
            ["Unpublished", count("hidden")],
            ["Sold", count("sold")],
            ["New enquiries", openEnquiries],
          ].map(([k, n]) => (
            <div key={k} className="rounded-lg bg-charcoal px-4 py-3">
              <dt className="text-xs text-mist">{k}</dt>
              <dd className="mt-1 font-display text-3xl">{n}</dd>
            </div>
          ))}
        </dl>
      )}

      {sp.password === "changed" && (
        <p role="status" className="mt-8 rounded-md border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          Your password was changed. Other devices have been signed out.
        </p>
      )}
      {sp.saved && (
        <p role="status" className="mt-8 rounded-md border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {sp.saved === "created" ? "Thanks — your listing was submitted and is waiting for review." : "Your changes were saved and the listing is waiting for review again."}
        </p>
      )}

      {notes.length > 0 && (
        <section aria-labelledby="notes-heading" className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="notes-heading" className="font-display text-3xl">
              Notifications {unread > 0 && <span className="ml-2 rounded-md bg-white px-2.5 py-1 align-middle font-sans text-xs font-semibold text-ink">{unread} new</span>}
            </h2>
            {unread > 0 && (
              <form action={markNotificationsReadAction}>
                <button className="text-sm underline underline-offset-4 hover:text-white">Mark all as read</button>
              </form>
            )}
          </div>
          <ul className="mt-4 space-y-2">
            {notes.slice(0, 8).map((n) => (
              <li key={n.path} className={cn("rounded-md border px-4 py-3 text-sm", n.read ? "border-white/10 text-silver" : "border-white/30 text-white")}>
                {n.href ? (
                  <Link href={n.href} className="underline-offset-4 hover:underline">
                    {n.text}
                  </Link>
                ) : (
                  n.text
                )}
                <span className="block text-xs text-mist">{formatDate(n.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {requests.length > 0 && (
        <section aria-labelledby="requests-heading" className="mt-12">
          <h2 id="requests-heading" className="font-display text-3xl">
            Your requests
          </h2>
          <ul className="mt-4 space-y-2">
            {requests.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/10 px-4 py-3 text-sm">
                <span>
                  <span className="block font-semibold">{l.summary}</span>
                  <span className="text-xs text-mist">
                    {l.label} · {formatDate(l.receivedAt)} · Ref {l.id}
                  </span>
                </span>
                <span className="flex items-center gap-4">
                  <span className="rounded-md border border-white/20 px-2.5 py-1 text-xs font-semibold">{leadStatusLabel[l.status]}</span>
                  <Link href={`/track?ref=${l.id}`} className="underline underline-offset-4 hover:text-white">
                    Track
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {enquiries.length > 0 && (
        <section id="enquiries" aria-labelledby="enquiries-heading" className="mt-12 scroll-mt-32">
          <h2 id="enquiries-heading" className="font-display text-3xl">
            Enquiries about your vehicles {openEnquiries > 0 && <span className="ml-2 rounded-md bg-white px-2.5 py-1 align-middle font-sans text-xs font-semibold text-ink">{openEnquiries} new</span>}
          </h2>
          <p className="mt-2 text-sm text-mist">Only enquiries about your own listings appear here. Reply quickly: buyers usually contact several sellers.</p>
          <ul className="mt-4 space-y-2">
            {enquiries.slice(0, 30).map((l) => (
              <li key={l.id} className="rounded-md border border-white/10 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {l.name} · {l.summary}
                    </p>
                    <p className="mt-1 text-silver">
                      <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className="underline underline-offset-4 hover:text-white">
                        {l.phone}
                      </a>
                      {l.email && (
                        <>
                          {" · "}
                          <a href={`mailto:${l.email}`} className="underline underline-offset-4 hover:text-white">
                            {l.email}
                          </a>
                        </>
                      )}
                    </p>
                    <p className="mt-1 text-xs text-mist">
                      {l.label} · {formatDate(l.receivedAt)} · Ref {l.id}
                    </p>
                  </div>
                  <form action={updateDealerLeadAction} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={l.id} />
                    <span className="rounded-md border border-white/20 px-2.5 py-1 text-xs font-semibold">{leadStatusLabel[l.status]}</span>
                    {l.status === "new" && (
                      <button name="status" value="contacted" className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
                        Mark contacted
                      </button>
                    )}
                    {l.status !== "completed" && l.status !== "lost" && (
                      <>
                        <button name="status" value="completed" className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
                          Sold to this buyer
                        </button>
                        <button name="status" value="lost" className="rounded-md px-3 py-1.5 text-xs text-mist hover:text-white">
                          Close
                        </button>
                      </>
                    )}
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div id="listings" className="mt-14 flex scroll-mt-32 flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-3xl">Your listings {all.length > 0 && <span className="font-sans text-base text-mist">({all.length})</span>}</h2>
        {all.length > 3 && (
          <form action="/account#listings" className="flex flex-wrap gap-2 text-sm">
            <input name="q" defaultValue={q} placeholder="Search make, model, ID" aria-label="Search your listings" className="h-10 w-48 rounded-md bg-carbon px-3 text-white placeholder:text-mist focus:outline-none focus:ring-1 focus:ring-white/40" />
            <select name="status" defaultValue={fStatus} aria-label="Status" className="h-10 rounded-md bg-carbon px-3 text-white">
              <option value="">All statuses</option>
              {(Object.keys(statusLabel) as ListingStatus[]).map((s) => (
                <option key={s} value={s}>
                  {statusLabel[s].text}
                </option>
              ))}
            </select>
            <select name="sort" defaultValue={sort} aria-label="Sort" className="h-10 rounded-md bg-carbon px-3 text-white">
              <option value="updated">Recently updated</option>
              <option value="price-desc">Price: high to low</option>
              <option value="price-asc">Price: low to high</option>
              <option value="year">Newest year</option>
            </select>
            <button className="h-10 rounded-md bg-white px-4 font-semibold text-ink">Apply</button>
          </form>
        )}
      </div>
      {all.length > 0 && mine.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-white/15 px-6 py-8 text-center text-silver">
          No listings match. <Link href="/account#listings" className="underline underline-offset-4">Clear the filters</Link>
        </p>
      ) : mine.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-white/15 px-6 py-10">
          <p className="font-display text-3xl">Let&apos;s list your first car</p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-silver">
            <li>Post your vehicle: its details and 3 to 12 photos.</li>
            {fee.active && <li>Pay the listing fee of {formatKES(fee.price)} by M-Pesa{hasPlan ? " (your plan covers it)" : ""}.</li>}
            <li>It is checked before it goes live. You are notified here.</li>
            <li>It goes live for buyers, and you can follow it to a sale.</li>
          </ol>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ButtonLink href="/account/listings/new">Post a vehicle</ButtonLink>
            <Link href="/sell" className="text-sm underline underline-offset-4 hover:text-white">
              How selling works
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {mine.map((v) => (
            <ListingRow key={v.slug} v={v} back={back} feeDue={feeDue(v, fee.active) ? formatKES(fee.price) : undefined} pay={featureItems.length > 0 && (v.status === "published" || v.status === "reserved") ? { items: featureItems, phone: user.phone, mode } : undefined} />
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Listing pages" className="mt-6 flex flex-wrap items-center gap-2 text-sm">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={pageHref(n)} aria-current={n === page ? "page" : undefined} className={cn("grid size-10 place-items-center rounded-md", n === page ? "bg-white font-semibold text-ink" : "bg-charcoal hover:bg-carbon")}>
              {n}
            </Link>
          ))}
          <span className="ml-2 text-mist">
            Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}
          </span>
        </nav>
      )}

      {(planItems.length > 0 || myPayments.length > 0 || user.plan) && (
        <section aria-labelledby="plans-heading" className="mt-16">
          <h2 id="plans-heading" className="font-display text-3xl">
            Plans &amp; payments
          </h2>
          {user.plan && (
            <p className="mt-3 text-sm text-silver">
              Current plan: <strong className="text-white">{user.plan.name}</strong> until {formatDate(user.plan.until)}.
            </p>
          )}
          {planItems.length > 0 && (
            <div className="mt-5 max-w-2xl rounded-lg border border-white/10 bg-charcoal p-5">
              <PayPanel items={planItems} phone={user.phone} mode={mode} cta="Pay with M-Pesa" />
            </div>
          )}
          {myPayments.length > 0 && (
            <ul className="mt-6 space-y-2">
              {myPayments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/10 px-4 py-3 text-sm">
                  <span>
                    {p.productName}
                    {p.listingTitle ? ` · ${p.listingTitle}` : ""}
                    <span className="block text-xs text-mist">
                      {formatDate(p.createdAt)} · {formatKES(p.amount)} · {p.mode === "live" ? "" : `${p.mode} · `}
                      {paymentLabel(p)}
                    </span>
                  </span>
                  <Link href={`/receipt/${p.id}`} className="underline underline-offset-4 hover:text-white">
                    Receipt
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="profile-heading" className="mt-16">
        <h2 id="profile-heading" className="font-display text-3xl">
          Your details
        </h2>
        <div className="mt-5 max-w-2xl rounded-lg border border-white/10 bg-charcoal p-5">
          <ProfileForm name={user.name} phone={user.phone} company={user.type === "dealer" ? (user.company ?? "") : undefined} location={user.location ?? ""} />
        </div>
        <h3 className="mt-8 font-display text-2xl">Change password</h3>
        <div className="mt-4 max-w-3xl rounded-lg border border-white/10 bg-charcoal p-5">
          <PasswordForm />
        </div>
      </section>

      <div className="mt-20 border-t border-white/10 pt-10">
        <h2 className="font-display text-2xl">Your data</h2>
        <p className="mt-2 max-w-xl text-sm text-mist">
          Signed in as {user.email}. You can delete your account at any time; this also deletes your listings and photos.
        </p>
        <p className="mt-4 text-sm">
          <a href="/account/export" download className="underline underline-offset-4 hover:text-white">
            Download a copy of my data
          </a>
        </p>
        <DeleteAccount />
      </div>
    </div>
  );
}

function ListingRow({ v, pay, feeDue, back }: { v: Vehicle; back: string; feeDue?: string; pay?: { items: React.ComponentProps<typeof PayPanel>["items"]; phone: string; mode: React.ComponentProps<typeof PayPanel>["mode"] } }) {
  const s = feeDue ? { text: "Awaiting payment", tone: "border-amber-300/40 text-amber-200" } : statusLabel[v.status];
  return (
    <li className="rounded-lg border border-white/10 bg-charcoal p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
        <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-carbon">
          <Image src={v.images[0]} alt="" fill sizes="112px" className="object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{vehicleTitle(v)}</p>
          <p className="text-sm text-mist">
            {v.price ? formatKES(v.price) : "No price"} · updated {formatDate(v.updatedAt)}
          </p>
          <span className={cn("mt-2 inline-block rounded-md border px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.15em]", s.tone)}>{s.text}</span>
          <ListingProgress status={v.status} reason={v.rejectionReason} feeDue={feeDue} />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {feeDue && (
            <Link href={`/account/listings/${v.slug}/pay`} className="rounded-md bg-brand-orange px-4 py-2 text-xs font-semibold text-[#fff] hover:bg-brand-orange-light">
              Pay listing fee
            </Link>
          )}
          {(v.status === "published" || v.status === "reserved") && (
            <Link href={`/vehicles/${v.slug}`} className="underline underline-offset-4 hover:text-white">
              View
            </Link>
          )}
          {v.status !== "sold" && (
            <Link href={`/account/listings/${v.slug}/edit`} className="underline underline-offset-4 hover:text-white">
              Edit
            </Link>
          )}
          {(v.status === "published" || v.status === "reserved" || v.status === "hidden") && (
            <form action={setOwnStatusAction} className="flex flex-wrap gap-3">
              <input type="hidden" name="slug" value={v.slug} />
              <input type="hidden" name="back" value={back} />
              {v.status === "hidden" ? (
                <button name="status" value="published" className="underline underline-offset-4 hover:text-white">
                  Publish again
                </button>
              ) : (
                <>
                  <button name="status" value={v.status === "published" ? "reserved" : "published"} className="underline underline-offset-4 hover:text-white">
                    {v.status === "published" ? "Mark reserved" : "Mark available"}
                  </button>
                  <button name="status" value="sold" className="underline underline-offset-4 hover:text-white">
                    Mark as sold
                  </button>
                  <button name="status" value="hidden" className="underline underline-offset-4 hover:text-white">
                    Unpublish
                  </button>
                </>
              )}
            </form>
          )}
          <form action={deleteListingAction}>
            <input type="hidden" name="slug" value={v.slug} />
            <details>
              <summary className="cursor-pointer list-none text-mist hover:text-white">Delete…</summary>
              <button className="mt-2 rounded-md border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Delete permanently</button>
            </details>
          </form>
        </div>
      </div>
      {pay && (
        <details className="mt-4 border-t border-white/10 pt-4">
          <summary className="cursor-pointer list-none text-sm font-semibold text-silver hover:text-white">
            {v.featured && v.featuredUntil && v.featuredUntil > new Date().toISOString() ? `Featured until ${formatDate(v.featuredUntil)} · extend` : "Feature this listing"}
          </summary>
          <div className="mt-4">
            <PayPanel items={pay.items} phone={pay.phone} slug={v.slug} mode={pay.mode} cta="Pay with M-Pesa" />
          </div>
        </details>
      )}
    </li>
  );
}
