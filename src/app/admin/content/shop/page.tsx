import type { Metadata } from "next";
import Image from "next/image";
import { getShopProducts, shopCategories, type ShopProduct } from "@/lib/content";
import { formatKES } from "@/lib/format";
import { AdminFrame } from "../../AdminFrame";
import { ContentTabs } from "../ContentTabs";
import { ItemControls, areaClass, inputClass, labelClass, saveClass } from "../ItemControls";
import { PhotoField } from "../PhotoField";
import { saveShopProductAction } from "../actions";

export const metadata: Metadata = { title: "Shop products · Site content" };

export default function ShopAdminPage({ searchParams }: PageProps<"/admin/content/shop">) {
  return (
    <AdminFrame perm="content" active="content" eyebrow="Website" title="Site content">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

function ProductForm({ p, submit }: { p?: ShopProduct; submit: string }) {
  return (
    <form action={saveShopProductAction} className="space-y-5">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass}>
          Product name
          <input name="name" required maxLength={100} defaultValue={p?.name} placeholder="e.g. Rubber floor mats, set of 4" className={inputClass} />
        </label>
        <label className={labelClass}>
          Category
          <select name="category" required defaultValue={p?.category ?? ""} className={inputClass}>
            <option value="" disabled>
              Choose…
            </option>
            {shopCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Price in KES <span className="font-normal text-mist">(empty = price on request)</span>
          <input name="price" inputMode="numeric" maxLength={12} defaultValue={p?.price ?? ""} placeholder="e.g. 4500" className={inputClass} />
        </label>
        <label className="flex items-center gap-3 self-end pb-3 text-sm">
          <input type="checkbox" name="available" defaultChecked={p ? p.available : true} className="size-4 accent-brand-orange" />
          In stock (customers can order it)
        </label>
      </div>
      <label className={labelClass}>
        Description
        <textarea name="text" rows={3} maxLength={600} defaultValue={p?.text} placeholder="What it is, which cars it fits, what is included." className={areaClass} />
      </label>
      <PhotoField name="photo" initial={p?.photo} label="Photo" optional />
      <button className={saveClass}>{submit}</button>
    </form>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/content/shop">["searchParams"] }) {
  const [sp, items] = await Promise.all([searchParams, getShopProducts()]);
  return (
    <>
      <ContentTabs active="shop" sp={sp} />
      <p className="mb-6 max-w-3xl text-sm text-silver">
        Shown on the Shop page, grouped by category, in this order. Customers order through the form on that page and each order arrives in Leads as a “Shop order”; payment and delivery are arranged by
        your team. Products marked out of stock stay visible but cannot be ordered.
      </p>
      <details className="mb-8 rounded-lg border border-white/10 bg-charcoal p-6" open={items.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Add a product</summary>
        <div className="mt-6">
          <ProductForm submit="Add product" />
        </div>
      </details>
      {items.length === 0 && <p className="rounded-lg border border-dashed border-white/15 p-6 text-sm text-mist">No products yet. Until you add some, the Shop page invites customers to ask for what they need.</p>}
      <ul className="space-y-3">
        {items.map((p, i) => (
          <li key={p.id} className="rounded-lg border border-white/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <span className="relative block aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-md bg-carbon">
                  {p.photo && <Image src={p.photo} alt="" fill sizes="64px" className="object-cover" />}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-xs text-mist">
                    {p.category} · {p.price ? formatKES(p.price) : "Price on request"} · {p.available ? "In stock" : "Out of stock"}
                  </p>
                </div>
              </div>
              <ItemControls kind="shop" id={p.id} name={p.name} first={i === 0} last={i === items.length - 1} />
            </div>
            <details className="mt-4" open={sp.open === p.id}>
              <summary className="cursor-pointer text-sm font-semibold text-silver hover:text-white">Edit</summary>
              <div className="mt-5">
                <ProductForm p={p} submit="Save" />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
