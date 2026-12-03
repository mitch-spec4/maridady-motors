import type { Estimate } from "@/lib/contact";

/** Standard amortised monthly repayment. */
export function monthlyRepayment(principal: number, annualRate: number, months: number) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRate / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

/** The illustrative "or about … per month" figure on car pages, using the assumptions set in Admin → Site content. */
export const estimateMonthly = (price: number, e: Estimate) => monthlyRepayment(price * (1 - e.depositPercent / 100), e.rate, e.months);
