import { creditBuilderDepositCents } from "./creditBuilder";

/** December 2026 published rental rate chart. All values are cents; estimates
 * exclude location-specific taxes/fees, vehicle availability and coverage. */
export const rentalMileagePlans = [
  { id: "zero", label: "0 miles/day", supplementCents: 0, depositCents: 40000 },
  { id: "hundred", label: "100 miles/day", supplementCents: 500, depositCents: 30000 },
  { id: "unlimited", label: "Unlimited", supplementCents: 1000, depositCents: 20000 },
] as const;
export type RentalMileagePlan = typeof rentalMileagePlans[number]["id"];

const modelRates: Record<string, number> = {
  "Chevrolet Malibu":3995, "Ford Fusion":3995, "Ford Taurus":4995,
  "Buick LaCrosse":4995, "Chevrolet Impala":4995, "Chevrolet Equinox":5995,
  "Nissan Rogue":5995, "GMC Acadia":6995, "Chevrolet Traverse":6995,
  "Buick Enclave":6995, "Chevrolet Tahoe":8995,
};

const modelMileageRates: Record<string, Partial<Record<RentalMileagePlan, number>>> = {
  "Chevrolet Malibu": { unlimited: 5900 },
};

/** Recompute from the rate card even when a previous estimate already contains a discount. */
export function rentalDepositForPlan(planId: RentalMileagePlan, enrolled: boolean) {
  const plan = rentalMileagePlans.find(p => p.id === planId);
  return plan ? creditBuilderDepositCents(plan.depositCents, enrolled) : null;
}

export function publishedRentalEstimate(vehicleName: string, planId: RentalMileagePlan, start: Date, end: Date, enrolled = false) {
  const plan = rentalMileagePlans.find(p => p.id === planId);
  const base = modelRates[vehicleName.replace(/^\d{4}\s+/, "")];
  const duration = end.getTime() - start.getTime();
  if (!plan || !base || !Number.isFinite(duration) || duration <= 0) return null;
  const days = Math.ceil(duration / 86400000);
  // Chart gives exact 1-day, 3-day and weekly amounts; do not invent short-period prices.
  const rate = modelMileageRates[vehicleName.replace(/^\d{4}\s+/, "")]?.[planId] ?? base + plan.supplementCents;
  const chartTotalCents = days === 1 ? rate : days === 3 ? 3 * (rate + 3000) : days === 7 ? 7 * rate : null;
  const refundableDepositCents = creditBuilderDepositCents(plan.depositCents, enrolled);
  return { kind: "published_rental_estimate" as const, planId, planLabel: plan.label, days,
    dailyRateCents: rate, chartTotalCents, refundableDepositCents,
    depositReductionCents: plan.depositCents - refundableDepositCents };
}

export function readRentalEstimate(snapshot?: string | null) {
  if (!snapshot) return null;
  try {
    const saved = JSON.parse(snapshot);
    if (saved?.kind !== "published_rental_estimate" ||
        !rentalMileagePlans.some(p => p.id === saved.planId) ||
        !Number.isSafeInteger(saved.refundableDepositCents)) return null;
    return saved as NonNullable<ReturnType<typeof publishedRentalEstimate>> & {pickupMethod?: import('./pickupPayments').PickupMethod};
  } catch { return null; }
}

export function rentalQuoteSku(reference: string, version: number) {
  return `${reference}-Q${version}`;
}
export type RentalQuoteSnapshot = { quoteId: number; version: number; currency: "USD"; totalDueNowCents: number; conditionalTotalCents: number; validUntil: string; sku: string; kind: "rental_sale_quote" };
export function readRentalSaleQuote(snapshot?: string | null): RentalQuoteSnapshot | null {
  if (!snapshot) return null;
  try {
    const q = JSON.parse(snapshot);
    if (q.kind !== "rental_sale_quote" || !Number.isSafeInteger(q.quoteId) || !Number.isSafeInteger(q.version) ||
      q.currency !== "USD" || !Number.isSafeInteger(q.totalDueNowCents) || q.totalDueNowCents <= 0 ||
      !Number.isSafeInteger(q.conditionalTotalCents) || q.conditionalTotalCents < 0 ||
      typeof q.sku !== "string" || !/^[A-Za-z0-9._-]{1,128}$/.test(q.sku) ||
      typeof q.validUntil !== "string" || !Number.isFinite(Date.parse(q.validUntil))) return null;
    return q;
  } catch { return null; }
}

export function rentalQuoteIsPayable(q: RentalQuoteSnapshot | null, reference: string, productSku: string | null | undefined, asOf = new Date()) {
  return Boolean(q && q.sku === productSku && q.sku === rentalQuoteSku(reference, q.version) && Date.parse(q.validUntil) > asOf.getTime());
}

export function validRentalChargeLines(lines: Array<{lineType: string; amountCents: number; isConditional: boolean}>) {
  const rent = lines.filter(l => !l.isConditional && l.lineType === "base_rental");
  return rent.length === 1 && rent[0].amountCents > 0 &&
    lines.every(l => l.lineType !== "deposit_authorization" || (l.isConditional && l.amountCents > 0)) &&
    lines.filter(l => !l.isConditional).reduce((sum, l) => sum + l.amountCents, 0) > 0;
}
