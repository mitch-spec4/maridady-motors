import { NextResponse } from "next/server";
import { checkSecret, stkQuery } from "@/lib/payments/mpesa";
import { completePayment, failPayment, findByCheckout } from "@/lib/payments/store";

const ack = () => NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });

type Callback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID?: string;
      ResultCode?: number | string;
      ResultDesc?: string;
      CallbackMetadata?: { Item?: { Name: string; Value?: string | number }[] };
    };
  };
};

/**
 * Safaricom posts the outcome of a payment prompt here. The address contains a secret, the amount must match what we
 * asked for, and a success is confirmed with Safaricom directly before anything is marked paid.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/mpesa/callback/[secret]">) {
  const { secret } = await ctx.params;
  if (!checkSecret(secret)) return new Response("Not found", { status: 404 });

  const cb = ((await req.json().catch(() => null)) as Callback | null)?.Body?.stkCallback;
  const p = cb?.CheckoutRequestID ? await findByCheckout(cb.CheckoutRequestID) : null;
  if (!cb || !p || p.status !== "pending") return ack();

  if (Number(cb.ResultCode) !== 0) {
    await failPayment(p.id, "M-Pesa", cb.ResultDesc ?? "The payment was not completed.");
    return ack();
  }
  const items = new Map((cb.CallbackMetadata?.Item ?? []).map((i) => [i.Name, i.Value]));
  if (Number(items.get("Amount")) !== p.amount) return ack(); // never accept a different amount

  try {
    const confirmed = await stkQuery(cb.CheckoutRequestID as string);
    if (confirmed.done && confirmed.success) await completePayment(p.id, "M-Pesa", String(items.get("MpesaReceiptNumber") ?? ""));
  } catch (err) {
    console.error("M-Pesa confirmation failed", err instanceof Error ? err.message : "unknown"); // the status check will settle it
  }
  return ack();
}
