import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin/session";
import { csvResponse } from "@/lib/csv";
import { listPayments, paymentLabel, refundedTotal } from "@/lib/payments/store";
import { shareOf } from "@/lib/payments/share";

export async function GET() {
  if (!(await getAdmin())?.perms.includes("payments")) return new NextResponse("Not authorised", { status: 401 });
  const rows = (await listPayments()).map((p) => [p.id, p.createdAt, p.paidAt ?? "", p.mode, paymentLabel(p), p.productName, p.listingTitle ?? "", p.amount, refundedTotal(p), p.sharePercent ?? 0, shareOf(p), p.email, p.phone, p.mpesaReceipt ?? "", p.failureReason ?? ""]);
  return csvResponse("maridady-payments", [["Receipt", "Created (UTC)", "Paid (UTC)", "Mode", "Status", "Product", "Listing", "Amount KES", "Refunded KES", "Developer share %", "Developer share KES", "Email", "Phone", "M-Pesa receipt", "Failure"], ...rows]);
}
