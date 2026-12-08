import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { getShopProducts, shopCategories } from "@/lib/content";
import { formatKES } from "@/lib/format";
import { ShopOrder, ShopOrderFallback } from "./ShopOrder";

export const metadata: Metadata = {
  title: "Shop: Car Accessories, Car Care and Merchandise",
  description: "Order car accessories, car care products, lighting and Maridady merchandise. Collect at our Kiambu Road office or have it delivered.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const products = await getShopProducts();
  const groups = shopCategories.map((c) => ({ c, items: products.filter((p) => p.category === c) })).filter((g) => g.items.length);
  return (
    <RequestLayout
      eyebrow="Shop"
      title={<>Accessories, care <em className="text-silver">&amp; more</em></>}
      intro="Floor mats, seat covers, lighting, car care products and Maridady merchandise. Order here and we will confirm price, fit and delivery."
      image={scenes.wheel}
      imageAlt="Close-up of a polished alloy wheel"
      crumb="Shop"
      heading={products.length ? "Order from the shop" : "Tell us what you need"}
      points={["We confirm availability, the final price and that it fits your car before you pay", "Collect at our Kiambu Road office or have it delivered", "Pay by M-Pesa or bank transfer once your order is confirmed"]}
      whatsapp={"Hello Maridady Motors, I'd like to order from the shop."}
      extra={
        groups.length > 0 && (
          <nav aria-label="Shop categories" className="mt-10 flex flex-wrap gap-2 text-sm">
            {groups.map((g) => (
              <a key={g.c} href={`#${g.c.toLowerCase().replace(/\W+/g, "-")}`} className="rounded-full border border-ink/15 px-4 py-2 font-semibold hover:border-ink">
                {g.c} <span className="text-graphite">{g.items.length}</span>
              </a>
            ))}
          </nav>
        )
      }
    >
      <Suspense fallback={<ShopOrderFallback />}>
        <ShopOrder />
      </Suspense>
      {groups.length > 0 ? (
        <div className="mt-16 space-y-14">
          {groups.map((g) => (
            <section key={g.c} id={g.c.toLowerCase().replace(/\W+/g, "-")} className="scroll-mt-28">
              <h3 className="font-display text-3xl">{g.c}</h3>
              <ul className="mt-6 grid gap-5 sm:grid-cols-2">
                {g.items.map((p) => (
                  <li key={p.id} className="flex flex-col overflow-hidden rounded-lg border border-ink/10">
                    <span className="relative block aspect-[4/3] bg-ink/5">
                      {p.photo ? (
                        <Image src={p.photo} alt={p.name} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 90vw" className="object-cover" />
                      ) : (
                        <span className="grid h-full place-items-center text-xs uppercase tracking-widest text-graphite">{g.c}</span>
                      )}
                    </span>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="font-semibold">{p.name}</p>
                      {p.text && <p className="mt-2 flex-1 text-sm text-graphite">{p.text}</p>}
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="font-semibold">{p.price ? formatKES(p.price) : "Price on request"}</span>
                        {p.available ? (
                          <Link href={`/shop?item=${encodeURIComponent(p.name)}#form`} scroll={false} className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-charcoal">
                            Order
                          </Link>
                        ) : (
                          <span className="text-sm text-graphite">Out of stock</span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="mt-10 rounded-lg border border-dashed border-ink/15 p-6 text-sm text-graphite">
          Our online catalogue is being updated. Tell us the item and your car above and we will quote you, or visit the office on Kiambu Road.
        </p>
      )}
    </RequestLayout>
  );
}
