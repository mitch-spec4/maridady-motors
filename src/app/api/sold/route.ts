import { NextResponse } from "next/server";
import { getSoldCards } from "@/lib/stock/queries";

// This endpoint reads live private Blob storage. Do not prerender it at build time.
export const dynamic = "force-dynamic";

/** Recently sold vehicles, fetched only when a visitor picks "Recently sold" so they are not sent with every catalogue page. */
export async function GET() {
  return NextResponse.json({ vehicles: await getSoldCards() }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
}
