import { NextResponse, type NextRequest } from "next/server";
import { getPublicVehicle } from "@/lib/stock/queries";
import { slugPattern } from "@/lib/stock/store";
import { toCard, vehicleTitle } from "@/lib/stock/types";

// This endpoint reads live private Blob storage. Do not prerender it at build time.
export const dynamic = "force-dynamic";

/** Public details for a few listings by slug: powers the recently viewed strip. */
export async function GET(req: NextRequest) {
  const slugs = [...new Set((req.nextUrl.searchParams.get("slugs") ?? "").split(",").filter((s) => slugPattern.test(s)))].slice(0, 8);
  const found = (await Promise.all(slugs.map((s) => getPublicVehicle(s)))).filter((v) => v !== null);
  return NextResponse.json(
    {
      vehicles: found.map((v) => ({
        ...toCard(v),
        listingStatus: v.status,
        title: vehicleTitle(v),
        body: v.body,
        engineCc: v.engineCc,
        seats: v.seats,
        duty: v.duty,
        interior: v.interior,
        location: v.location ?? null,
        features: v.features,
      })),
    },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
}
