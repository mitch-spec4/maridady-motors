import { NextResponse } from "next/server";
import { listUsers } from "@/lib/accounts/store";
import { getAdmin } from "@/lib/admin/session";
import { csvResponse } from "@/lib/csv";
import { readAllStock } from "@/lib/stock/store";

export async function GET() {
  if (!(await getAdmin())?.perms.includes("members")) return new NextResponse("Not authorised", { status: 401 });
  const [users, stock] = await Promise.all([listUsers(), readAllStock()]);
  return csvResponse("maridady-members", [
    ["Name", "Email", "Phone", "Type", "Company", "Joined (UTC)", "Listings", "Plan", "Plan until"],
    ...users.map((u) => [u.name, u.email, u.phone, u.type, u.company ?? "", u.createdAt, stock.filter((v) => v.ownerId === u.id).length, u.plan?.name ?? "", u.plan?.until ?? ""]),
  ]);
}
