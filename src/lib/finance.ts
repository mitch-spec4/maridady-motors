/** Standard amortised monthly repayment. */
export function monthlyRepayment(principal: number, annualRate: number, months: number) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRate / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

/**
 * Assumptions for the illustrative "from … per month" figure on vehicle pages: a 30% deposit (the live site quotes
 * 10–30%) and the calculator's default rate and term. Real terms are set by the bank.
 */
export const ESTIMATE = { deposit: 0.3, rate: 14, months: 48 } as const;

export const estimateMonthly = (price: number) => monthlyRepayment(price * (1 - ESTIMATE.deposit), ESTIMATE.rate, ESTIMATE.months);
