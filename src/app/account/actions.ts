"use server";

import { countries, dealerKinds } from "@/lib/forms/definitions";
import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DUMMY_HASH, hashPassword, passwordError, verifyPassword } from "@/lib/accounts/password";
import { accountsEnabled, currentUser, endUserSession, startUserSession } from "@/lib/accounts/session";
import { createUser, eraseUserAndData, getUserByEmail, normaliseEmail } from "@/lib/accounts/store";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { markAllRead } from "@/lib/notify";
import { event, getLead, saveLead, statusLabel, type LeadStatus } from "@/lib/leads";
import { listingFeeProduct } from "@/lib/payments/store";
import { sanitize, validateField } from "@/lib/forms/validate";
import { readStock } from "@/lib/stock/store";
import { feeDue, isFeatured } from "@/lib/stock/types";
import { createListing, eraseListing, setStatus, updateListing } from "@/lib/stock/service";
import { echoValues, parseListing } from "@/lib/stock/validate";
import type { ListingState } from "@/components/stock/ListingForm";

export type AuthState = { error?: string; errors?: Record<string, string>; values?: Record<string, string> };

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");


export async function registerAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!accountsEnabled()) return { error: "Accounts are not available right now." };
  const ip = clientIp(await headers());
  if (!rateLimit(`register:${ip}`, 5, 60 * 60 * 1000).ok) return { error: "Too many sign-ups from this connection. Please try again later." };

  const values = {
    name: str(fd, "name"), email: str(fd, "email"), phone: str(fd, "phone"), type: str(fd, "type"), company: str(fd, "company"),
    dealerKind: str(fd, "dealerKind"), country: str(fd, "country"), comment: str(fd, "comment"),
    refereeName: str(fd, "refereeName"), refereePhone: str(fd, "refereePhone"), refereeEmail: str(fd, "refereeEmail"),
  };
  const errors: Record<string, string> = {};
  const e = (k: string, msg?: string) => msg && (errors[k] = msg);
  e("name", validateField({ name: "name", label: "Full name", required: true }, values.name));
  e("email", validateField({ name: "email", label: "Email address", type: "email", required: true }, values.email));
  e("phone", validateField({ name: "phone", label: "Phone number", type: "tel", required: true }, values.phone));
  if (!["buyer", "seller", "dealer"].includes(values.type)) errors.type = "Please choose an account type.";
  if (values.type === "dealer") {
    e("company", validateField({ name: "company", label: "Dealer name", required: true }, values.company));
    e("dealerKind", validateField({ name: "dealerKind", label: "Dealer type", type: "select", options: dealerKinds }, values.dealerKind));
    e("country", validateField({ name: "country", label: "Country", type: "select", options: countries }, values.country));
    e("comment", values.comment.length > 500 ? "Keep the comment under 500 characters." : undefined);
  }
  if (values.type === "seller") {
    e("refereeName", validateField({ name: "refereeName", label: "Referee name" }, values.refereeName));
    e("refereePhone", validateField({ name: "refereePhone", label: "Referee phone", type: "tel" }, values.refereePhone));
    e("refereeEmail", validateField({ name: "refereeEmail", label: "Referee email", type: "email" }, values.refereeEmail));
  }
  const doc = (k: string) => (/^[a-f0-9]{32}\.(?:jpg|pdf)$/.test(str(fd, k)) ? str(fd, k) : undefined);
  const password = str(fd, "password");
  e("password", passwordError(password));
  if (!errors.password && password !== str(fd, "confirm")) errors.confirm = "The passwords do not match.";
  if (fd.get("terms") !== "on") errors.terms = "Please accept the terms of use to continue.";
  if (Object.keys(errors).length) return { errors, values };

  const user = await createUser({
    email: values.email,
    name: sanitize(values.name, false),
    phone: sanitize(values.phone, false),
    // Only accounts an admin approves become dealers; dealer applicants sign in as private sellers until then.
    type: values.type === "buyer" ? "buyer" : "seller",
    company: values.type === "dealer" ? sanitize(values.company, false) : undefined,
    dealerRequested: values.type === "dealer" || undefined,
    ...(values.type === "dealer"
      ? { dealerKind: values.dealerKind || undefined, country: values.country || undefined, comment: sanitize(values.comment, true) || undefined }
      : {}),
    ...(values.type === "seller"
      ? {
          verification: {
            refereeName: sanitize(values.refereeName, false) || undefined,
            refereePhone: sanitize(values.refereePhone, false) || undefined,
            refereeEmail: values.refereeEmail.trim().toLowerCase() || undefined,
            idDoc: doc("idDoc"),
            logbookDoc: doc("logbookDoc"),
          },
        }
      : {}),
    passwordHash: await hashPassword(password),
  });
  if (user === "email-taken") return { errors: { email: "An account with this email already exists. Try signing in." }, values };
  await startUserSession(user);
  redirect("/account");
}

export async function loginAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!accountsEnabled()) return { error: "Accounts are not available right now." };
  const email = normaliseEmail(str(fd, "email"));
  const ip = clientIp(await headers());
  if (!rateLimit(`login-user:${ip}:${email}`, 8, 15 * 60 * 1000).ok) return { error: "Too many attempts. Please wait a few minutes and try again." };

  const user = email ? await getUserByEmail(email) : null;
  const ok = await verifyPassword(str(fd, "password"), user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "That email and password do not match.", values: { email } };
  if (user.suspended) return { error: "This account is suspended. Please contact Maridady Motors.", values: { email } };
  await startUserSession(user);
  redirect("/account");
}

export async function logoutAction() {
  await endUserSession();
  redirect("/account");
}

/**
 * Creates (slug = null) or edits a member's own listing. New and edited listings go to the owner for review. While a
 * listing fee is switched on, a new listing first waits for the fee (members with an active plan are covered by it).
 */
export async function saveListingAction(slug: string | null, _prev: ListingState, fd: FormData): Promise<ListingState> {
  const user = await currentUser();
  if (!user) redirect("/account");
  if (!rateLimit(`listing:${user.id}`, 20, 60 * 60 * 1000).ok) return { message: "You are saving too quickly. Please wait a little." };

  const { fields, errors } = parseListing(fd, { admin: false, ownerKey: user.id });
  const values = echoValues(fd);
  if (!fields) return { errors, values, nonce: Date.now() };

  const source = user.type === "dealer" ? "dealer" : "seller";
  if (slug) {
    const existing = await readStock(slug);
    if (!existing || existing.ownerId !== user.id) return { message: "That listing could not be found." };
    if (existing.status === "sold") return { message: "Sold listings cannot be edited." };
    await updateListing(existing, fields, { status: "pending", ...(isFeatured(existing) && existing.featuredUntil ? {} : { featured: false }) });
    if (feeDue(existing, (await listingFeeProduct()).active)) {
      updateTag("stock");
      redirect(`/account/listings/${slug}/pay`);
    }
  } else {
    const fee = await listingFeeProduct();
    const now = new Date().toISOString();
    const plan = user.plan && user.plan.until > now ? user.plan : undefined;
    const listingFee = !fee.active ? undefined : plan ? { status: "waived" as const, by: `Plan: ${plan.name}`, at: now } : { status: "unpaid" as const };
    const v = await createListing(fields, { source, ownerId: user.id, status: "pending", listingFee });
    updateTag("stock");
    if (listingFee?.status === "unpaid") redirect(`/account/listings/${v.slug}/pay`);
  }
  updateTag("stock");
  redirect(`/account?saved=${slug ? "updated" : "created"}`);
}

async function ownListing(fd: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account");
  const slug = str(fd, "slug");
  const v = await readStock(slug);
  return v && v.ownerId === user.id ? v : null;
}

/**
 * Members move their own approved listing between available, reserved, sold and unpublished (taken off the site).
 * An unpublished listing was approved before, so it can go back live without another review.
 */
const ownTransitions: Partial<Record<string, string[]>> = {
  published: ["reserved", "sold", "hidden"],
  reserved: ["published", "sold", "hidden"],
  hidden: ["published"],
};

export async function setOwnStatusAction(fd: FormData) {
  const v = await ownListing(fd);
  const next = str(fd, "status");
  if (v && ownTransitions[v.status]?.includes(next)) {
    await setStatus(v.slug, next as "published" | "reserved" | "sold" | "hidden");
    updateTag("stock");
  }
  redirect(`/account?${new URLSearchParams(str(fd, "back")).toString()}#listings`);
}

/** A dealer updates the progress of an enquiry about one of their own vehicles. */
export async function updateDealerLeadAction(fd: FormData) {
  const user = await currentUser();
  if (!user) redirect("/account");
  const lead = await getLead(str(fd, "id"));
  const status = str(fd, "status") as LeadStatus;
  // The check is on the server: a dealer can only touch leads recorded against their own account.
  if (lead && lead.dealerId === user.id && (["contacted", "in_progress", "completed", "lost"] as string[]).includes(status)) {
    await saveLead({ ...lead, status, timeline: [...lead.timeline, event(user.company || user.name, "status", `Dealer marked it ${statusLabel[status].toLowerCase()}`)] });
  }
  // A redirect to the same page would only move to #enquiries and keep the old status on screen.
  refresh();
}

export async function markNotificationsReadAction() {
  const user = await currentUser();
  if (user) await markAllRead(user.id);
  redirect("/account");
}

export async function deleteListingAction(fd: FormData) {
  const v = await ownListing(fd);
  if (v) {
    await eraseListing(v.slug);
    updateTag("stock");
  }
  redirect("/account");
}

export async function deleteAccountAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/account");
  if (!rateLimit(`delete-account:${user.id}`, 5, 15 * 60 * 1000).ok) return { error: "Too many attempts. Please wait a few minutes and try again." };
  if (!(await verifyPassword(str(fd, "password"), user.passwordHash))) return { error: "That password is not correct." };
  await eraseUserAndData(user.id);
  await endUserSession();
  updateTag("stock");
  redirect("/account?deleted=1");
}
