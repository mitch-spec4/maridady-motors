import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin/session";
import { csvResponse } from "@/lib/csv";
import { listEnquiries } from "@/lib/forms/store";
import { leadFromEnquiry, listLeads, statusLabel } from "@/lib/leads";

export async function GET() {
  if (!(await getAdmin())?.perms.includes("leads")) return new NextResponse("Not authorised", { status: 401 });

  const [items, stored] = await Promise.all([listEnquiries(1000), listLeads()]);
  const leads = new Map(stored.map((l) => [l.id, l]));
  const columns = [...new Set(items.flatMap((i) => i.fields.map((f) => f.label)))];
  const header = ["Reference", "Received (UTC)", "Form", "Vehicle", "Delivery", "Email", "Status", "Assigned to", "Follow up", "Quote (KES)", ...columns];
  const rows = items.map((i) => {
    const lead = leads.get(i.id) ?? leadFromEnquiry(i);
    const byLabel = new Map(i.fields.map((f) => [f.label, f.value]));
    return [i.id, i.receivedAt, i.label, i.vehicle?.title ?? "", i.mode, i.email, statusLabel[lead.status], lead.assigneeName ?? "", lead.followUp ?? "", lead.quote?.amount ?? "", ...columns.map((c) => byLabel.get(c) ?? "")];
  });
  return csvResponse("maridady-leads", [header, ...rows]);
}
