/**
 * Importers Club (import to sell) opportunities, as listed on the original maridadymotors.com.
 * Returns follow the programme's published terms: 5% of the import price per 4-month import-and-sell cycle,
 * 15% a year, a minimum of 4 cycles (16 months). Figures are worked out from those terms rather than copied,
 * because a few of the old listings had arithmetic errors. Final figures are confirmed in the investor contract.
 */
export type Opportunity = {
  slug: string;
  /** Id on the old site (/importers-club/detail/:id). */
  legacyId: number;
  make: string;
  model: string;
  year: number;
  importPrice: number;
  drive?: string;
  fuel?: string;
  transmission?: string;
};

export const terms = { roiPerCycle: 5, annualRoi: 15, cycleMonths: 4, minCycles: 4 } as const;

export const opportunities: Opportunity[] = [
  { slug: "nissan-juke-2018", legacyId: 62, make: "Nissan", model: "Juke", year: 2018, importPrice: 1_800_000 },
  { slug: "mitsubishi-mirage-2016", legacyId: 61, make: "Mitsubishi", model: "Mirage", year: 2016, importPrice: 1_000_000 },
  { slug: "mitsubishi-rvr-2016", legacyId: 60, make: "Mitsubishi", model: "RVR", year: 2016, importPrice: 2_500_000 },
  { slug: "honda-cr-v-2016", legacyId: 59, make: "Honda", model: "CR-V", year: 2016, importPrice: 3_300_000 },
  { slug: "mercedes-benz-s-class-2016", legacyId: 58, make: "Mercedes-Benz", model: "S-Class", year: 2016, importPrice: 6_500_000 },
  { slug: "mercedes-benz-e-250-2016", legacyId: 57, make: "Mercedes-Benz", model: "E 250", year: 2016, importPrice: 4_200_000 },
  { slug: "mercedes-benz-c-class-2016", legacyId: 56, make: "Mercedes-Benz", model: "C-Class", year: 2016, importPrice: 3_600_000 },
  { slug: "toyota-rav4-2016", legacyId: 55, make: "Toyota", model: "RAV4", year: 2016, importPrice: 3_520_000 },
  { slug: "mazda-axela-2016", legacyId: 54, make: "Mazda", model: "Axela", year: 2016, importPrice: 1_750_000 },
  { slug: "mazda-cx-5-2016", legacyId: 53, make: "Mazda", model: "CX-5", year: 2016, importPrice: 2_640_000 },
  { slug: "mitsubishi-outlander-2016", legacyId: 51, make: "Mitsubishi", model: "Outlander", year: 2016, importPrice: 3_000_000, drive: "FWD", fuel: "Diesel", transmission: "Manual" },
  { slug: "subaru-forester-2016", legacyId: 50, make: "Subaru", model: "Forester", year: 2016, importPrice: 2_900_000, drive: "AWD", fuel: "Petrol", transmission: "Automatic" },
];

export const opportunityName = (o: Opportunity) => `${o.make} ${o.model} ${o.year}`;

export function returns(o: Opportunity) {
  const profitPerCycle = Math.round((o.importPrice * terms.roiPerCycle) / 100);
  return {
    sellingPrice: o.importPrice + profitPerCycle,
    profitPerCycle,
    fullContractProfit: profitPerCycle * terms.minCycles,
    minTenure: terms.cycleMonths * terms.minCycles,
  };
}
