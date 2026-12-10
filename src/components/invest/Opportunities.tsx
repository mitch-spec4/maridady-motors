import Link from "next/link";
import { opportunities, opportunityName, returns, terms, type Opportunity } from "@/data/investments";
import { formatKES } from "@/lib/format";

/** The figures shown on every Importers Club opportunity, as on the original site. */
export function opportunityFacts(o: Opportunity): [string, string][] {
  const r = returns(o);
  return [
    ["Import price", formatKES(o.importPrice)],
    ["Selling price", formatKES(r.sellingPrice)],
    ["ROI per cycle", `${terms.roiPerCycle}%`],
    ["Annual ROI", `${terms.annualRoi}%`],
    [`Profit per ${terms.cycleMonths}-month cycle`, formatKES(r.profitPerCycle)],
    ["Minimum cycles", String(terms.minCycles)],
    ["Minimum tenure", `${r.minTenure} months`],
    ["Full contract profit", formatKES(r.fullContractProfit)],
  ];
}

export function Opportunities() {
  return (
    <section id="opportunities" aria-labelledby="opportunities-title" className="scroll-mt-28 border-t hairline bg-charcoal py-20 sm:py-28">
      <div className="container-luxe">
        <p className="eyebrow text-mist">Import to sell</p>
        <h2 id="opportunities-title" className="mt-3 font-display text-4xl sm:text-5xl">Investment opportunities</h2>
        <p className="mt-4 max-w-2xl text-silver">
          Let your money work for you: fund the import of a car, we sell it, and you earn {terms.roiPerCycle}% on every {terms.cycleMonths}-month cycle
          ({terms.annualRoi}% a year). Figures are confirmed in your investor contract.
        </p>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((o) => (
            <li key={o.slug} className="flex flex-col rounded-lg border border-white/10 bg-ink p-6">
              <h3 className="font-display text-2xl">
                <Link href={`/importers-club/${o.slug}`} className="hover:underline">{opportunityName(o)}</Link>
              </h3>
              <dl className="mt-5 grid flex-1 grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {opportunityFacts(o).filter(([k]) => !k.startsWith("Minimum")).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-mist">{k}</dt>
                    <dd className="mt-0.5 font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
                <Link href={`/importers-club/${o.slug}#register`} className="rounded-md bg-brand-orange px-4 py-2 text-[#fff] hover:bg-brand-orange-light">Click to register</Link>
                <Link href={`/importers-club/${o.slug}`} className="rounded-md border border-white/20 px-4 py-2 hover:border-white">View details</Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
