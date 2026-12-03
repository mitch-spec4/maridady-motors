import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/accounts/session";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/origin";
import { mpesaMode, normalisePhone, stkPush } from "@/lib/payments/mpesa";
import { createPayment, failPayment, getProduct, linkCheckout, listPaymentsFor } from "@/lib/payments/store";
import { rateLimit } from "@/lib/forms/ratelimit";
import { readStock } from "@/lib/stock/store";
import { feeDue, vehicleTitle } from "@/lib/stock/types";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Starts a payment for the signed-in member: listing fee, featured listing, subscription or advert. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "This request was not allowed." }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Please sign in to pay." }, 401);
  if (!rateLimit(`pay:${user.id}`, 6, 10 * 60 * 1000).ok) return json({ error: "Too many payment attempts. Please wait a few minutes." }, 429);

  const body = (await req.json().catch(() => null)) as { productId?: unknown; phone?: unknown; slug?: unknown } | null;
  const product = typeof body?.productId === "string" ? await getProduct(body.productId) : null;
  if (!product?.active) return json({ error: "That product is not available." }, 422);
  const phone = typeof body?.phone === "string" ? normalisePhone(body.phone) : null;
  if (!phone) return json({ error: "Enter a valid Safaricom number, e.g. 0712 345 678." }, 422);

  let listing: Awaited<ReturnType<typeof readStock>> = null;
  if (product.kind === "feature") {
    listing = typeof body?.slug === "string" ? await readStock(body.slug) : null;
    if (!listing || listing.ownerId !== user.id || (listing.status !== "published" && listing.status !== "reserved")) return json({ error: "Choose one of your live listings to feature." }, 422);
  } else if (product.kind === "listing") {
    listing = typeof body?.slug === "string" ? await readStock(body.slug) : null;
    if (!listing || listing.ownerId !== user.id || !feeDue(listing, true)) return json({ error: "This listing has no fee to pay." }, 422);
  }

  // Pressing the button twice must not charge twice: reuse a prompt sent in the last two minutes.
  const recent = (await listPaymentsFor(user.id)).find((p) => p.status === "pending" && p.productId === product.id && p.listingSlug === listing?.slug && Date.now() - Date.parse(p.createdAt) < 120_000);
  if (recent) return json({ id: recent.id, mode: recent.mode, status: recent.status });

  const mode = mpesaMode();
  const payment = await createPayment({
    productId: product.id,
    productName: product.name,
    kind: product.kind,
    amount: product.price,
    days: product.days,
    ownerId: user.id,
    email: user.email,
    phone,
    listingSlug: listing?.slug,
    listingTitle: listing ? vehicleTitle(listing) : undefined,
    mode,
  });

  if (mode !== "simulated") {
    try {
      const sent = await stkPush({ phone, amount: product.price, reference: `VZ${payment.id}`, description: "Maridady" });
      await linkCheckout(payment, sent.checkoutRequestId);
    } catch (err) {
      const message = err instanceof Error ? err.message : "The payment prompt could not be sent.";
      await failPayment(payment.id, "System", message);
      return json({ error: message }, 502);
    }
  }
  await audit(`Member ${user.email}`, "Started payment", payment.id, `${product.name} · KES ${product.price} · ${mode}`);
  return json({ id: payment.id, mode, status: "pending" });
}
