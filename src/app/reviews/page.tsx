import type { Metadata } from "next";
import Image from "next/image";
import { Star } from "lucide-react";
import { getApprovedReviews } from "@/lib/reviews";
import { reviewFields } from "@/lib/forms/definitions";
import { formatDate } from "@/lib/format";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import Link from "next/link";
import { Quote } from "lucide-react";
import { getTestimonials } from "@/lib/content";
import { Notice } from "@/components/ui/Notice";
import { isLaunched } from "@/lib/forms/config";

export const metadata: Metadata = {
  title: "Customer reviews",
  description: "What Maridady Motors customers say: testimonials and delivery stories, plus reviews from visitors to this site.",
};

export default async function ReviewsPage() {
  const [reviews, testimonials] = await Promise.all([getApprovedReviews(), getTestimonials()]);
  const average = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <p className="eyebrow text-mist">Customer reviews</p>
      <h1 className="mt-3 font-display text-5xl sm:text-6xl">What customers say</h1>

      <h2 className="mt-14 font-display text-3xl sm:text-4xl">Testimonials</h2>
      <p className="mt-2 max-w-2xl text-sm text-mist">Testimonials and delivery stories shared by Maridady Motors and its clients.</p>
      <ul className="mt-8 columns-1 gap-4 md:columns-2 xl:columns-3 [&>li]:mb-4 [&>li]:break-inside-avoid">
        {testimonials.map((t) => (
          <li key={t.id} className="rounded-lg border border-white/10 bg-charcoal p-6">
            <Quote aria-hidden className="size-5 text-brand-orange-light" />
            <p className="mt-3 text-sm leading-relaxed text-silver">{t.text}</p>
            <p className="mt-4 text-xs text-mist">
              <span className="font-semibold text-white">{t.name}</span> · {formatDate(t.date)}
            </p>
          </li>
        ))}
      </ul>

      <h2 className="mt-20 font-display text-3xl sm:text-4xl">Reviews on this site</h2>
      <Notice className="mt-6 max-w-2xl" title="How reviews work here">
        {isLaunched()
          ? "Reviews are written by our customers and published once they have been checked. Only the first name and last initial are shown. Nothing on this page is made up."
          : "Reviews are written by visitors to this independent concept site and published only after the site owner approves them. They are not checked or endorsed by Maridady Motors. Nothing on this page is made up."}{" "}
        Bought a car from us?{" "}
        <Link href="/review-your-car" className="underline underline-offset-4">
          Review the car itself
        </Link>
        .
      </Notice>

      <div className="mt-14 grid gap-14 lg:grid-cols-[1.2fr_1fr]">
        <div>
          {reviews.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/15 px-6 py-16 text-center text-silver">No reviews yet. Be the first to share your experience.</p>
          ) : (
            <>
              <p className="text-sm text-silver">
                {reviews.length} review{reviews.length === 1 ? "" : "s"} · average {average.toFixed(1)} out of 5
              </p>
              <ul className="mt-6 space-y-4">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-lg border border-white/10 bg-charcoal p-6">
                    <p className="flex items-center gap-1" aria-label={`${r.rating} out of 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} aria-hidden className={i < r.rating ? "size-4 fill-white text-white" : "size-4 text-mist"} />
                      ))}
                    </p>
                    <p className="mt-3 whitespace-pre-wrap leading-relaxed text-silver">{r.text}</p>
                    {r.photos && r.photos.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {r.photos.map((p) => (
                          <a key={p} href={p} target="_blank" rel="noopener noreferrer" className="relative block size-20 overflow-hidden rounded-md bg-carbon">
                            <Image src={p} alt={`Photo from ${r.name}'s review`} fill sizes="80px" className="object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                    <p className="mt-4 text-xs text-mist">
                      {r.name} · {r.about} · {formatDate(r.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="rounded-lg border border-white/10 bg-charcoal p-6 sm:p-8">
          <h2 className="font-display text-3xl">Write a review</h2>
          <EnquiryForm kind="review" subject="Customer review" fields={reviewFields} submitLabel="Submit review" className="mt-6" />
        </div>
      </div>
    </section>
  );
}
