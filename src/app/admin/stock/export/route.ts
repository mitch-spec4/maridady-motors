import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin/session";
import { csvResponse } from "@/lib/csv";
import { readAllStock } from "@/lib/stock/store";
import { siteUrl } from "@/lib/site";

/** Also the template for CSV imports: the first columns match what the importer reads. */
export async function GET() {
  if (!(await getAdmin())?.perms.includes("stock")) return new NextResponse("Not authorised", { status: 401 });
  const header = ["make", "model", "year", "price", "mileage", "transmission", "fuel", "body", "colour", "engineCc", "seats", "condition", "duty", "interior", "location", "description", "features", "status", "featured", "slug", "source", "listedAt", "updatedAt", "url"];
  const rows = (await readAllStock()).map((v) => [
    v.make, v.model, v.year, v.price ?? "", v.mileage ?? "", v.transmission, v.fuel, v.body, v.colour, v.engineCc ?? "", v.seats ?? "", v.condition, v.duty ?? "", v.interior ?? "",
    v.location ?? "", v.description ?? "", v.features.join(";"), v.status, v.featured ? "yes" : "", v.slug, v.source, v.listedAt, v.updatedAt, `${siteUrl}/vehicles/${v.slug}`,
  ]);
  return csvResponse("maridady-stock", [header, ...rows]);
}
