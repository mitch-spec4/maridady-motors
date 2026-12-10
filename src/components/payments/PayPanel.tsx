"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Smartphone } from "lucide-react";
import { formatKES } from "@/lib/format";

type Item = { id: string; name: string; price: number; days: number; description: string };
type Phase = { name: "idle" | "sending" | "waiting" | "paid" | "failed"; id?: string; message?: string };

const modeNote = {
  simulated: "Test mode: no M-Pesa prompt is sent and nothing is charged. The site owner confirms test payments in the back office.",
  sandbox: "Sandbox: Safaricom's test environment. No real money moves.",
  live: "You will get an M-Pesa prompt on your phone. Enter your PIN to pay.",
} as const;

/** Pay for a product with M-Pesa STK Push, then follow the payment until it is confirmed. */
export function PayPanel({ items, phone, slug, mode, cta, done }: { items: Item[]; phone: string; slug?: string; mode: keyof typeof modeNote; cta: string; done?: { text: string; href: string; label: string } }) {
  const [productId, setProductId] = useState(items[0]?.id ?? "");
  const [number, setNumber] = useState(phone);
  const [phase, setPhase] = useState<Phase>({ name: "idle" });

  useEffect(() => {
    if (phase.name !== "waiting" || !phase.id) return;
    let tries = 0;
    const timer = setInterval(async () => {
      tries++;
      const r = await fetch(`/api/payments/${phase.id}`).then((x) => x.json()).catch(() => null);
      if (r?.status === "paid") setPhase({ name: "paid", id: phase.id });
      else if (r?.status === "failed") setPhase({ name: "failed", message: r.failureReason ?? "The payment was not completed." });
      else if (tries >= 40) setPhase({ name: "failed", message: "We have not heard back yet. If you paid, it will appear under your payments shortly." });
    }, 3000);
    return () => clearInterval(timer);
  }, [phase]);

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setPhase({ name: "sending" });
    const res = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, phone: number, slug }) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { id?: string; error?: string } | null;
    setPhase(res?.ok && data?.id ? { name: "waiting", id: data.id } : { name: "failed", message: data?.error ?? "We could not start the payment. Please try again." });
  }

  if (phase.name === "paid")
    return (
      <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-emerald-200">
        <CheckCircle2 aria-hidden className="size-4" /> Payment received.{done ? ` ${done.text}` : ""}{" "}
        <Link href={`/receipt/${phase.id}`} className="underline underline-offset-4">
          View receipt
        </Link>
        {done && (
          <Link href={done.href} className="underline underline-offset-4">
            {done.label}
          </Link>
        )}
      </p>
    );

  const busy = phase.name === "sending" || phase.name === "waiting";
  return (
    <form onSubmit={pay} className="space-y-3 text-sm">
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        {items.length === 1 ? (
          <p className="text-xs text-mist">
            To pay
            <span className="mt-1 flex h-11 items-center text-sm font-semibold text-white">
              {items[0].name} — {formatKES(items[0].price)}
            </span>
          </p>
        ) : (
          <label className="text-xs text-mist">
            Choose
            <select value={productId} onChange={(e) => setProductId(e.target.value)} disabled={busy} className="mt-1 h-11 w-full rounded-md border border-white/10 bg-ink px-3 text-sm text-white">
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} — {formatKES(i.price)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="text-xs text-mist">
          M-Pesa number
          <input value={number} onChange={(e) => setNumber(e.target.value)} disabled={busy} inputMode="tel" placeholder="07XX XXX XXX" className="mt-1 h-11 w-full rounded-md border border-white/10 bg-ink px-3 text-sm text-white" />
        </label>
      </div>
      <p className="text-xs text-mist">{items.find((i) => i.id === productId)?.description}</p>
      <button disabled={busy} className="inline-flex items-center gap-2 rounded-md bg-brand-orange px-5 py-2.5 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light disabled:opacity-70">
        {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Smartphone aria-hidden className="size-4" />}
        {phase.name === "waiting" ? "Waiting for your payment…" : cta}
      </button>
      <p className="text-xs text-mist">{modeNote[mode]}</p>
      {phase.name === "failed" && (
        <p role="alert" className="text-sm text-red-300">
          {phase.message}
        </p>
      )}
    </form>
  );
}
