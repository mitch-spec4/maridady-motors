"use server";

import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/accounts/session";
import { audit } from "@/lib/audit";
import { getPayment, refundedTotal, savePayment } from "@/lib/payments/store";
import { sanitize } from "@/lib/forms/validate";

/** A member asks for their money back; staff decide in the back office and record the outcome. */
export async function requestRefundAction(fd: FormData) {
  const id = typeof fd.get("id") === "string" ? (fd.get("id") as string) : "";
  const p = await getPayment(id);
  if (p && p.ownerId === (await currentUserId()) && p.status === "paid" && !p.refundRequest && refundedTotal(p) < p.amount) {
    const reason = sanitize(typeof fd.get("reason") === "string" ? (fd.get("reason") as string) : "", true).slice(0, 300);
    p.refundRequest = { at: new Date().toISOString(), reason: reason || "No reason given" };
    await savePayment(p);
    await audit(`Member ${p.email}`, "Requested refund", p.id, reason);
  }
  redirect(`/receipt/${p?.id ?? ""}`);
}
