import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

/** The questions answered under the original stock list, plus its "Don't miss a thing" alert prompt. */
const faq: [string, React.ReactNode][] = [
  ["Do you offer used electric cars for sale too?", <>Yes. Use the fuel filter to see <Link href="/vehicles?fuel=Electric" className="underline underline-offset-2">electric</Link> and <Link href="/vehicles?fuel=Hybrid" className="underline underline-offset-2">hybrid</Link> cars, or ask us to import one for you.</>],
  ["Do you have cars under KES 700,000?", <>Choose a price range in the filters, or set a car alert with a maximum price and we will email you when one is listed.</>],
  ["Can I find cars under KES 300,000?", <>Cars at that price are rare in our stock. <Link href="/car-alerts" className="underline underline-offset-2">Set an alert</Link> or <Link href="/contact" className="underline underline-offset-2">tell us</Link> what you need and we will look for one.</>],
  ["How do I choose the right car?", <>Start with your budget, what you will use the car for and running costs. Compare a few cars here, then <Link href="/book-appointment" className="underline underline-offset-2">book a viewing</Link>; our team is happy to advise.</>],
  ["Are prices negotiable?", <>Some are: listings marked &ldquo;Negotiable&rdquo; are open to offers, and you can <Link href="/make-an-offer" className="underline underline-offset-2">make an offer</Link> on any car.</>],
  ["Is it good to buy salvage cars?", <>Salvage cars can be cheaper but may hide structural damage and be hard to insure or finance. We only list cars we can stand behind; ask us about any car&apos;s history.</>],
];

export function StockFaq() {
  return (
    <section aria-labelledby="faq-heading" className="border-t hairline py-20 sm:py-24">
      <div className="container-luxe grid gap-14 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 id="faq-heading" className="font-display text-4xl sm:text-5xl">Frequently asked questions</h2>
          <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {faq.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="cursor-pointer list-none font-semibold">{q}</summary>
                <p className="mt-3 text-sm leading-relaxed text-silver">{a}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="h-fit rounded-lg border border-white/10 bg-charcoal p-8">
          <h2 className="font-display text-3xl">Don&apos;t miss a thing</h2>
          <p className="mt-3 text-sm text-silver">Tell us the car you want and we will let you know as soon as a match is listed.</p>
          <ButtonLink href="/car-alerts" className="mt-6">Create alert</ButtonLink>
        </div>
      </div>
    </section>
  );
}
