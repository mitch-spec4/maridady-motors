import { NextResponse } from "next/server";
import { currentUser } from "@/lib/accounts/session";
import { listLeadsFor } from "@/lib/leads";
import { readAllStock } from "@/lib/stock/store";

/** A member's own data in one file (Kenya Data Protection Act: right of access and portability). */
export async function GET() {
  const user = await currentUser();
  if (!user) return new NextResponse("Please sign in first.", { status: 401 });
  const profile = { id: user.id, name: user.name, email: user.email, phone: user.phone, type: user.type, company: user.company, createdAt: user.createdAt };
  const [stock, leads] = await Promise.all([readAllStock(), listLeadsFor(user.id)]);
  return NextResponse.json(
    {
      exportedAt: new Date().toISOString(),
      profile,
      listings: stock.filter((v) => v.ownerId === user.id),
      requests: leads.map((l) => ({ reference: l.id, type: l.label, summary: l.summary, status: l.status, receivedAt: l.receivedAt, quote: l.quote, updates: l.timeline.filter((t) => t.visible) })),
    },
    { headers: { "Content-Disposition": 'attachment; filename="my-maridady-data.json"', "Cache-Control": "no-store" } },
  );
}
