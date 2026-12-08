import { NextResponse, connection } from "next/server";
import { getSoldCards } from "@/lib/stock/queries";

/** Recently sold vehicles, fetched only when a visitor picks "Recently sold" so they are not sent with every catalogue page. */
export async function GET() {
  await connection(); // reads live storage: never prerender at build time
  return NextResponse.json({ vehicles: await getSoldCards() }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
}
