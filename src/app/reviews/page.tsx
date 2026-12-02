import type { Metadata } from "next";
import { Star } from "lucide-react";
import { getApprovedReviews } from "@/lib/reviews";
import { reviewFields } from "@/lib/forms/definitions";
import { formatDate } from "@/lib/format";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Notice } from "@/components/ui/Notice";

export const metadata: Metadata = {
  title: "Customer reviews",
  description: "Reviews from visitors to this concept site, approved by the site owner.",
};

export default async function ReviewsPage() {
  const reviews = await getApprovedReviews();
  const average = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <p className="eyebrow text-mist">Customer reviews</p>
      <h1 className="mt-3 font-display text-5xl sm:text-6xl">What customers say</h1>
      <Notice className="mt-8 max-w-2xl" title="How reviews work here">
        Reviews are written by visitors to this independent concept site and published only after the site owner approves them. They are not checked or endorsed by Maridady
        Motors. Nothing on this page is made up.
      </Notice>

      <div className="mt-14 grid gap-14 lg:grid-cols-[1.2fr_1fr]">
        <div>
          {reviews.length === 0 ? (
            <p className="rounded-[1.25rem] border border-dashed border-white/15 px-6 py-16 text-center text-silver">No reviews yet. Be the first to share your experience.</p>
          ) : (
            <>
              <p className="text-sm text-silver">
                {reviews.length} review{reviews.length === 1 ? "" : "s"} · average {average.toFixed(1)} out of 5
              </p>
              <ul className="mt-6 space-y-4">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-[1.25rem] border border-white/10 bg-charcoal p-6">
                    <p className="flex items-center gap-1" aria-label={`${r.rating} out of 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} aria-hidden className={i < r.rating ? "size-4 fill-white text-white" : "size-4 text-mist"} />
                      ))}
                    </p>
                    <p className="mt-3 whitespace-pre-wrap leading-relaxed text-silver">{r.text}</p>
                    <p className="mt-4 text-xs text-mist">
                      {r.name} · {r.about} · {formatDate(r.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="rounded-[1.25rem] border border-white/10 bg-charcoal p-6 sm:p-8">
          <h2 className="font-display text-3xl">Write a review</h2>
          <EnquiryForm kind="review" subject="Customer review" fields={reviewFields} submitLabel="Submit review" className="mt-6" />
        </div>
      </div>
    </section>
  );
}
