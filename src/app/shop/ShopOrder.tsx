"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { shopOrderFields } from "@/lib/forms/definitions";

/** The basket lives in the address (?item=A; B), so it needs no storage and survives a reload or a shared link. */
const itemsOf = (raw: string | null) => (raw ?? "").slice(0, 1000).split(";").map((s) => s.trim()).filter(Boolean);

/** The order form, pre-filled with the products added from the cards. */
export function ShopOrder() {
  const items = itemsOf(useSearchParams().get("item"));
  const item = items.join("; ");
  const fields = item ? shopOrderFields.map((f) => (f.name === "item" ? { ...f, defaultValue: item } : f)) : shopOrderFields;
  return (
    <>
      {items.length > 0 && (
        <p className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-ink/10 bg-paper px-4 py-3 text-sm">
          <span>Your order: <strong>{items.length} {items.length === 1 ? "item" : "items"}</strong></span>
          <Link href="/shop#form" scroll={false} className="text-graphite underline underline-offset-4 hover:text-ink">Empty order</Link>
        </p>
      )}
      <EnquiryForm key={item} kind="shop" tone="light" subject="Shop order" fields={fields} submitLabel="Send order" />
    </>
  );
}

export function ShopOrderFallback() {
  return <EnquiryForm kind="shop" tone="light" subject="Shop order" fields={shopOrderFields} submitLabel="Send order" />;
}

const button = "rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-charcoal";

/** Adds a product to the order in the address bar. */
export function AddToOrder({ name }: { name: string }) {
  const items = itemsOf(useSearchParams().get("item"));
  const added = items.includes(name);
  const next = added ? items : [...items, name];
  return (
    <Link href={`/shop?item=${encodeURIComponent(next.join("; "))}#form`} scroll={false} className={button} aria-label={added ? `${name} is in your order` : `Add ${name} to your order`}>
      {added ? "In your order" : "Add to order"}
    </Link>
  );
}

export function AddToOrderFallback({ name }: { name: string }) {
  return <Link href={`/shop?item=${encodeURIComponent(name)}#form`} scroll={false} className={button}>Add to order</Link>;
}
