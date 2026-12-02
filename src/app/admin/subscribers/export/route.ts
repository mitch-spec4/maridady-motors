import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin/session";
import { csvResponse } from "@/lib/csv";
import { listSubscribers } from "@/lib/newsletter";

/** Only confirmed subscribers are exported: these are the only addresses that may be emailed. */
export async function GET() {
  if (!(await getAdmin())?.perms.includes("content")) return new NextResponse("Not authorised", { status: 401 });
  const rows = (await listSubscribers()).filter((s) => s.status === "confirmed");
  return csvResponse("maridady-subscribers", [["Email", "Signed up", "Confirmed"], ...rows.map((s) => [s.email, s.createdAt, s.confirmedAt ?? ""])]);
}
