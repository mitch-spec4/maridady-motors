import { NextResponse } from "next/server";
import { buildBackup } from "@/lib/backup";
import { putJson } from "@/lib/storage";

export const maxDuration = 60;

/**
 * Nightly backup, called by Vercel Cron (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>"
 * when the CRON_SECRET environment variable is set; without it this endpoint refuses to run.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Not authorised", { status: 401 });
  const file = await buildBackup();
  await putJson(`backups/${file.createdAt.slice(0, 10)}.json`, file, { overwrite: true, ttlDays: 30 });
  return NextResponse.json({ ok: true, records: Object.keys(file.documents).length });
}
