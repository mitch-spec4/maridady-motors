"use client";

import { useSearchParams } from "next/navigation";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { shopOrderFields } from "@/lib/forms/definitions";

/** The order form, pre-filled with the product chosen from a card (?item=…). */
export function ShopOrder() {
  const item = (useSearchParams().get("item") ?? "").slice(0, 100);
  const fields = item ? shopOrderFields.map((f) => (f.name === "item" ? { ...f, defaultValue: item } : f)) : shopOrderFields;
  return <EnquiryForm key={item} kind="shop" tone="light" subject="Shop order" fields={fields} submitLabel="Send order" />;
}

export function ShopOrderFallback() {
  return <EnquiryForm kind="shop" tone="light" subject="Shop order" fields={shopOrderFields} submitLabel="Send order" />;
}
