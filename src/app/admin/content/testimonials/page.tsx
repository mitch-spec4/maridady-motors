import type { Metadata } from "next";
import { getTestimonials, type Testimonial } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { AdminFrame } from "../../AdminFrame";
import { ContentTabs } from "../ContentTabs";
import { ItemControls, areaClass, inputClass, labelClass, saveClass } from "../ItemControls";
import { saveTestimonialAction } from "../actions";

export const metadata: Metadata = { title: "Testimonials · Site content" };

export default function TestimonialsAdminPage({ searchParams }: PageProps<"/admin/content/testimonials">) {
  return (
    <AdminFrame perm="content" active="content" eyebrow="Website" title="Site content">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

function TestimonialForm({ t, submit }: { t?: Testimonial; submit: string }) {
  return (
    <form action={saveTestimonialAction} className="space-y-5">
      <input type="hidden" name="id" value={t?.id ?? ""} />
      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <label className={labelClass}>
          Name or title
          <input name="name" required maxLength={100} defaultValue={t?.name} placeholder="e.g. Jane M. or Mazda CX-5 release" className={inputClass} />
        </label>
        <label className={labelClass}>
          Date
          <input name="date" type="date" required defaultValue={t?.date} className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        Testimonial
        <textarea name="text" rows={4} required minLength={10} maxLength={1200} defaultValue={t?.text} className={areaClass} />
      </label>
      <label className="flex items-center gap-3 text-sm text-silver">
        <input type="checkbox" name="client" defaultChecked={t?.client ?? true} className="size-4 accent-white" /> In the customer&rsquo;s own words (can be quoted on the homepage)
      </label>
      <p className="text-xs text-mist">Only publish testimonials a real customer gave you, with their permission. Visitor reviews are approved in the Reviews section.</p>
      <button className={saveClass}>{submit}</button>
    </form>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/content/testimonials">["searchParams"] }) {
  const [sp, items] = await Promise.all([searchParams, getTestimonials()]);
  return (
    <>
      <ContentTabs active="testimonials" sp={sp} />
      <p className="mb-6 max-w-3xl text-sm text-silver">Shown on the Reviews page in this order. Testimonials in the customer&rsquo;s own words can also appear on the homepage.</p>
      <details className="mb-8 rounded-[1.25rem] border border-white/10 bg-charcoal p-6" open={items.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Add a testimonial</summary>
        <div className="mt-6">
          <TestimonialForm submit="Add testimonial" />
        </div>
      </details>
      <ul className="space-y-3">
        {items.map((t, i) => (
          <li key={t.id} className="rounded-[1.25rem] border border-white/10 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 max-w-2xl">
                <p className="font-semibold">
                  {t.name} <span className="ml-2 text-xs font-normal text-mist">{formatDate(t.date)}{t.client ? " · customer's own words" : ""}</span>
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-silver">{t.text}</p>
              </div>
              <ItemControls kind="testimonials" id={t.id} name={t.name} first={i === 0} last={i === items.length - 1} />
            </div>
            <details className="mt-4" open={sp.open === t.id}>
              <summary className="cursor-pointer text-sm font-semibold text-silver hover:text-white">Edit</summary>
              <div className="mt-5">
                <TestimonialForm t={t} submit="Save" />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
