"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { actorName, audit } from "@/lib/audit";
import { applyPayment, completePayment, failPayment, getPayment, isBuiltIn, listingFeeProduct, listProducts, reconcile, refundedTotal, savePayment, saveProduct, type ProductKind } from "@/lib/payments/store";
import { recordPayout, removePayout } from "@/lib/payments/share";
import { notify } from "@/lib/notify";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string).trim() : "");
const back = (msg = ""): never => redirect(`/admin/payments${msg ? `?saved=${encodeURIComponent(msg)}` : ""}`);

/** Test payments (no Daraja credentials set): staff confirm or fail them, which runs the same code as a real confirmation. */
export async function simulateAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const p = await getPayment(str(fd, "id"));
  if (p?.mode === "simulated" && p.status === "pending") {
    if (str(fd, "outcome") === "paid") await completePayment(p.id, actorName(admin));
    else await failPayment(p.id, actorName(admin), "Test payment marked as failed");
  }
  back("Test payment updated.");
}

/** Asks Safaricom for the outcome of a prompt the customer may have answered. */
export async function checkStatusAction(fd: FormData) {
  await requirePerm("payments");
  const p = await getPayment(str(fd, "id"));
  if (p) await reconcile(p, "Staff", true);
  back("Status checked.");
}

/** For a paid payment whose effect did not happen by itself: try again, or mark it handled (for example an advert arranged by hand). */
export async function applyAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const p = await getPayment(str(fd, "id"));
  if (p?.status === "paid" && !p.applied) {
    let done = str(fd, "outcome") === "done";
    if (!done) {
      try {
        done = await applyPayment(p);
      } catch {
        back("It still could not be applied. Try again in a moment.");
      }
    }
    p.applied = done;
    await savePayment(p);
    await audit(admin, done ? "Payment effect applied" : "Payment effect not applied", p.id);
    back(done ? "Marked as done." : "It could not be applied automatically (the listing or account may be gone). Mark it done once you have dealt with it.");
  }
  back();
}

/** Records that money was returned to the customer (done outside this site, e.g. by M-Pesa reversal). */
export async function refundAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const p = await getPayment(str(fd, "id"));
  const amount = Number(str(fd, "amount").replace(/[,\s]/g, ""));
  if (!p || p.status !== "paid" || !Number.isInteger(amount) || amount < 1 || amount > p.amount - refundedTotal(p)) back("Enter a refund amount up to what is left to refund.");
  const paid = p!;
  paid.refunds.push({ at: new Date().toISOString(), by: actorName(admin), amount, reference: str(fd, "reference").slice(0, 60), reason: str(fd, "reason").slice(0, 200) });
  delete paid.refundRequest;
  await savePayment(paid);
  await audit(admin, "Recorded refund", paid.id, `KES ${amount}`);
  await notify(paid.ownerId, `A refund of KES ${amount.toLocaleString("en-KE")} was recorded for ${paid.productName}.`, `/receipt/${paid.id}`);
  back("Refund recorded.");
}

export async function dismissRefundAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const p = await getPayment(str(fd, "id"));
  if (p?.refundRequest) {
    delete p.refundRequest;
    await savePayment(p);
    await audit(admin, "Declined refund request", p.id);
    await notify(p.ownerId, `Your refund request for ${p.productName} was reviewed and not approved. Please contact the site owner.`, `/receipt/${p.id}`);
  }
  back("Refund request closed.");
}

const KINDS: ProductKind[] = ["feature", "subscription", "ad"];

export async function saveProductAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const name = str(fd, "name").slice(0, 80);
  const kind = str(fd, "kind") as ProductKind;
  const price = Number(str(fd, "price").replace(/[,\s]/g, ""));
  const days = Number(str(fd, "days"));
  if (!name || !KINDS.includes(kind) || !Number.isInteger(price) || price < 1 || price > 1_000_000 || !Number.isInteger(days) || days < 1 || days > 730) back("Check the product name, type, price and days.");
  const id = `${kind}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 24)}-${price}`;
  await saveProduct({ id, name, kind, price, days, description: str(fd, "description").slice(0, 200), active: true });
  await audit(admin, "Saved product", id, `KES ${price}`);
  back("Product saved.");
}

export async function toggleProductAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const p = (await listProducts()).find((x) => x.id === str(fd, "id"));
  if (p && !isBuiltIn(p.id)) {
    await saveProduct({ ...p, active: !p.active });
    await audit(admin, p.active ? "Switched product off" : "Switched product on", p.id);
  }
  back();
}

/** The fee members pay to post a vehicle. Switching it off lets every new listing go straight for review. */
export async function saveListingFeeAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const price = Number(str(fd, "price").replace(/[,\s]/g, ""));
  if (!Number.isInteger(price) || price < 1 || price > 1_000_000) back("Enter a listing fee between KES 1 and KES 1,000,000.");
  const active = fd.get("active") === "on";
  await saveProduct({ ...(await listingFeeProduct()), price, active });
  updateTag("products");
  await audit(admin, "Set listing fee", "Listing fee", `KES ${price} · ${active ? "on" : "off"}`);
  back("Listing fee saved.");
}

/** Records money paid to the website developer from their share (the payment itself is made outside this site). */
export async function recordPayoutAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const amount = Number(str(fd, "amount").replace(/[,\s]/g, ""));
  if (!Number.isInteger(amount) || amount < 1 || amount > 100_000_000) back("Enter the amount paid to the developer in KES.");
  const p = await recordPayout({ by: actorName(admin), amount, reference: str(fd, "reference").slice(0, 60), note: str(fd, "note").slice(0, 200) });
  await audit(admin, "Recorded developer payout", p.id, `KES ${amount}`);
  back("Payout recorded.");
}

export async function removePayoutAction(fd: FormData) {
  const admin = await requirePerm("payments");
  const id = str(fd, "id");
  await removePayout(id);
  await audit(admin, "Removed developer payout", id);
  back("Payout removed.");
}
