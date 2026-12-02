import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/accounts/session";
import { getAdmin } from "@/lib/admin/session";
import { getPayment, reconcile } from "@/lib/payments/store";

/** Payment status for the person who made it (or finance staff). Pending prompts are checked with Safaricom. */
export async function GET(_req: Request, ctx: RouteContext<"/api/payments/[id]">) {
  const { id } = await ctx.params;
  let p = await getPayment(id);
  const staff = (await getAdmin())?.perms.includes("payments");
  if (!p || (!staff && p.ownerId !== (await currentUserId()))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  p = await reconcile(p, "System");
  return NextResponse.json({ status: p.status, receipt: p.id, failureReason: p.failureReason ?? null }, { headers: { "Cache-Control": "no-store" } });
}
