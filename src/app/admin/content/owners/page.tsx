import type { Metadata } from "next";
import Image from "next/image";
import { getDeliveries, type Delivery } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { AdminFrame } from "../../AdminFrame";
import { ContentTabs } from "../ContentTabs";
import { ItemControls, areaClass, inputClass, labelClass, saveClass } from "../ItemControls";
import { PhotoField } from "../PhotoField";
import { saveDeliveryAction } from "../actions";

export const metadata: Metadata = { title: "New owners · Site content" };

export default function OwnersAdminPage({ searchParams }: PageProps<"/admin/content/owners">) {
  return (
    <AdminFrame perm="content" active="content" eyebrow="Website" title="Site content">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

function DeliveryForm({ d, submit }: { d?: Delivery; submit: string }) {
  return (
    <form action={saveDeliveryAction} className="space-y-5">
      <input type="hidden" name="id" value={d?.id ?? ""} />
      <PhotoField name="image" initial={d?.image} label="Handover photo" />
      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <label className={labelClass}>
          Title
          <input name="title" required maxLength={100} defaultValue={d?.title} placeholder="e.g. Toyota Harrier release" className={inputClass} />
        </label>
        <label className={labelClass}>
          Date
          <input name="date" type="date" required defaultValue={d?.date} className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        Caption (optional)
        <textarea name="text" rows={2} maxLength={600} defaultValue={d?.text} placeholder="e.g. Congratulations to our client on their new Harrier." className={areaClass} />
      </label>
      <p className="text-xs text-mist">Only post photos of clients who have agreed to appear on the website.</p>
      <button className={saveClass}>{submit}</button>
    </form>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/content/owners">["searchParams"] }) {
  const [sp, items] = await Promise.all([searchParams, getDeliveries()]);
  return (
    <>
      <ContentTabs active="owners" sp={sp} />
      <p className="mb-6 max-w-3xl text-sm text-silver">The #NewestOwners photos on the homepage, newest first. New photos are added at the top.</p>
      <details className="mb-8 rounded-[1.25rem] border border-white/10 bg-charcoal p-6" open={items.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Add a handover photo</summary>
        <div className="mt-6">
          <DeliveryForm submit="Add photo" />
        </div>
      </details>
      <ul className="space-y-3">
        {items.map((d, i) => (
          <li key={d.id} className="rounded-[1.25rem] border border-white/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <span className="relative block aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg bg-carbon">
                  <Image src={d.image} alt="" fill sizes="96px" className="object-cover" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{d.title}</p>
                  <p className="text-xs text-mist">{formatDate(d.date)}</p>
                </div>
              </div>
              <ItemControls kind="owners" id={d.id} name={d.title} first={i === 0} last={i === items.length - 1} />
            </div>
            <details className="mt-4" open={sp.open === d.id}>
              <summary className="cursor-pointer text-sm font-semibold text-silver hover:text-white">Edit</summary>
              <div className="mt-5">
                <DeliveryForm d={d} submit="Save" />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
