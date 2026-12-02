import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { buildBackup } from "@/lib/backup";

export const maxDuration = 60;

export async function GET() {
  const admin = await getAdmin();
  if (!admin?.perms.includes("staff")) return new NextResponse("Not authorised", { status: 401 });
  const file = await buildBackup();
  await audit(admin, "Downloaded a backup", "", `${Object.keys(file.documents).length} records`);
  return new NextResponse(JSON.stringify(file), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="maridady-backup-${file.createdAt.slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
