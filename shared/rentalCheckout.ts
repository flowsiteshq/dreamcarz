import { creditBuilderDepositCents } from "./creditBuilder";

/** December 2026 published rental rate chart. All values are cents; estimates
 * exclude location-specific taxes/fees, vehicle availability and coverage. */
export const rentalMileagePlans = [
  { id: "zero", label: "Pay As You Go", supplementCents: 0, depositCents: 40000, includedMilesPerDay: 0, excessMileCents: 49, description: "No daily mileage surcharge · $0.49 per mile driven" },
  { id: "hundred", label: "Limited Mileage", supplementCents: 1000, depositCents: 30000, includedMilesPerDay: 100, excessMileCents: 49, description: "+$10/day · 100 miles/day included · $0.49 per additional mile" },
  { id: "unlimited", label: "Unlimited Mileage", supplementCents: 2000, depositCents: 20000, includedMilesPerDay: null, excessMileCents: 0, description: "+$20/day · unlimited miles · no mileage overage fee" },
] as const;
export type RentalMileagePlan = typeof rentalMileagePlans[number]["id"];

export const jettaDailyCents = 4900;
const modelRates: Record<string, number> = {
  "Volkswagen Jetta": jettaDailyCents,
  "Chevrolet Malibu":3995, "Ford Fusion":3995, "Ford Taurus":4995,
  "Buick LaCrosse":4995, "Chevrolet Impala":4995, "Chevrolet Equinox":5995,
  "Nissan Rogue":5995, "GMC Acadia":6995, "Chevrolet Traverse":6995,
  "Buick Enclave":6995, "Chevrolet Tahoe":8995,
};

/** Persist these terms with the estimate and approved quote; legacy bookings must not be repriced. */
export type RentalMileageTerms = { planId: RentalMileagePlan; includedMilesPerDay: number|null; dailySupplementCents: number; excessMileCents: number; };
export function mileageTermsForPlan(planId: RentalMileagePlan):RentalMileageTerms {
  const plan=rentalMileagePlans.find(p=>p.id===planId)!;
  return {planId,includedMilesPerDay:plan.includedMilesPerDay,dailySupplementCents:plan.supplementCents,excessMileCents:plan.excessMileCents};
}
export function readMileageTerms(value:unknown):RentalMileageTerms|null {
  if(!value||typeof value!=="object")return null;
  const p=value as RentalMileageTerms;
  if(!rentalMileagePlans.some(m=>m.id===p.planId)||!Number.isSafeInteger(p.dailySupplementCents)||p.dailySupplementCents<0||
    !Number.isSafeInteger(p.excessMileCents)||p.excessMileCents<0||
    !(p.includedMilesPerDay===null||Number.isSafeInteger(p.includedMilesPerDay)&&p.includedMilesPerDay>=0))return null;
  return p;
}
export function mileageTermsText(terms:RentalMileageTerms){
  const plan=rentalMileagePlans.find(p=>p.id===terms.planId)!;
  const daily=terms.dailySupplementCents===0?"no daily mileage surcharge":"$"+(terms.dailySupplementCents/100).toFixed(2)+"/day mileage surcharge";
  if(terms.includedMilesPerDay===null)return plan.label+" — "+daily+"; unlimited miles, no mileage overage charge.";
  const fee="$"+(terms.excessMileCents/100).toFixed(2);
  return plan.label+" — "+daily+"; "+(terms.includedMilesPerDay===0?fee+" per mile driven":terms.includedMilesPerDay+" miles per rental day included; "+fee+" per additional mile")+".";
}
/** Return estimate based only on the saved mileage terms and observed odometer readings.
 * Staff reconcile extensions, prepayments and approved adjustments before billing. */
export function estimateMileageUsage(terms:RentalMileageTerms,days:number,pickup:number,returned:number){
  if(!Number.isSafeInteger(days)||days<1||days>365||!Number.isSafeInteger(pickup)||!Number.isSafeInteger(returned)||pickup<0||returned<pickup||returned>2_000_000)return null;
  const milesDriven=returned-pickup;
  const includedMiles=terms.includedMilesPerDay===null?null:terms.includedMilesPerDay*days;
  const chargeableMiles=includedMiles===null?0:Math.max(0,milesDriven-includedMiles);
  return {milesDriven,includedMiles,chargeableMiles,mileageChargeCents:chargeableMiles*terms.excessMileCents,days,terms};
}
export function savedMileagePlan(snapshot?:string|null):{terms:RentalMileageTerms;days:number}|null{
  if(!snapshot)return null;
  try{
    const p=JSON.parse(snapshot);
    const estimate=p?.kind==="application_rental_plan_v1"||p?.kind==="published_rental_estimate"||p?.kind==="rental_sale_quote"?p:p?.kind?.startsWith("manual_")?p.estimate:null;
    const terms=readMileageTerms(estimate?.mileageTerms);
    return terms&&Number.isSafeInteger(estimate?.days)&&estimate.days>=1&&estimate.days<=365?{terms,days:estimate.days}:null;
  }catch{return null;}
}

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
  const rate = base + plan.supplementCents;
  const chartTotalCents = days === 1 ? rate : days === 3 ? 3 * (rate + 3000) : days === 7 ? 7 * rate : null;
  const refundableDepositCents = creditBuilderDepositCents(plan.depositCents, enrolled);
  return { kind: "published_rental_estimate" as const, planId, planLabel: plan.label, days,
    dailyRateCents: rate, chartTotalCents, refundableDepositCents, mileageTerms: mileageTermsForPlan(planId),
    depositReductionCents: plan.depositCents - refundableDepositCents };
}

export function readRentalEstimate(snapshot?: string | null) {
  if (!snapshot) return null;
  try {
    const saved = JSON.parse(snapshot);
    if (saved?.kind !== "published_rental_estimate" ||
        !rentalMileagePlans.some(p => p.id === saved.planId) ||
        !Number.isSafeInteger(saved.refundableDepositCents)) return null;
    return saved as Omit<NonNullable<ReturnType<typeof publishedRentalEstimate>>, "mileageTerms"> & {mileageTerms?: RentalMileageTerms;pickupMethod?: import('./pickupPayments').PickupMethod};
  } catch { return null; }
}

export function rentalQuoteSku(reference: string, version: number) {
  return `${reference}-Q${version}`;
}
export type RentalQuoteSnapshot = { quoteId: number; version: number; currency: "USD"; totalDueNowCents: number; conditionalTotalCents: number; validUntil: string; sku: string; kind: "rental_sale_quote"; mileageTerms?:RentalMileageTerms; days?:number };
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
