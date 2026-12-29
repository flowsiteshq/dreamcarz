import { publishedRentalEstimate, rentalMileagePlans, mileageTermsText, readMileageTerms, type RentalMileageTerms, type RentalMileagePlan } from "./rentalCheckout";

const DAY = 86400000;
export const rentalPlanMoney = (cents: number) => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);
export function applicationRentalPlanEstimate(input: {
  vehicleId: string; vehicleName: string; planId: RentalMileagePlan; startDate: string; days: number;
  insuranceDailyCents: number; depositCents: number;
}) {
  const {vehicleId,vehicleName,planId,startDate,days,insuranceDailyCents,depositCents}=input;
  const start = new Date(startDate+"T12:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !Number.isFinite(+start) ||
      start.toISOString().slice(0,10)!==startDate || !Number.isInteger(days)||days<1||days>365 ||
      !Number.isSafeInteger(insuranceDailyCents)||insuranceDailyCents<0 ||
      !Number.isSafeInteger(depositCents)||depositCents<0) return null;
  const end=new Date(+start+days*DAY);
  const rate=publishedRentalEstimate(vehicleName,planId,start,end);
  if(!rate) return null;
  const insuranceTotalCents=days*insuranceDailyCents;
  const rentalSubtotalCents=rate.chartTotalCents;
  const estimatedChargesCents=rentalSubtotalCents==null?null:rentalSubtotalCents+insuranceTotalCents;
  return {kind:"application_rental_plan_v1" as const,vehicleId,vehicleName,planId,planLabel:rate.planLabel,startDate,
    endDate:end.toISOString().slice(0,10),days,dailyRateCents:rate.dailyRateCents,mileageTerms:rate.mileageTerms,
    rentalSubtotalCents,insuranceDailyCents,insuranceTotalCents,depositCents,estimatedChargesCents,
    estimatedCombinedCents:estimatedChargesCents==null?null:estimatedChargesCents+depositCents};
}
export type ApplicationRentalPlan = Omit<NonNullable<ReturnType<typeof applicationRentalPlanEstimate>>, "mileageTerms"> & {mileageTerms?: RentalMileageTerms};
export function readApplicationRentalPlan(snapshot?:string|null):ApplicationRentalPlan|null {
  if(!snapshot) return null;
  try {
    const p=JSON.parse(snapshot);
    if(p.kind!=="application_rental_plan_v1"||!rentalMileagePlans.some(x=>x.id===p.planId)||
       typeof p.vehicleId!=="string" || typeof p.vehicleName!=="string" ||
       typeof p.startDate!=="string" || typeof p.endDate!=="string" ||
       !Number.isInteger(p.days)||p.days<1||p.days>365 ||
       ![p.dailyRateCents,p.insuranceDailyCents,p.insuranceTotalCents,p.depositCents].every(x=>Number.isSafeInteger(x)&&x>=0) ||
       ![p.rentalSubtotalCents,p.estimatedChargesCents,p.estimatedCombinedCents].every(x=>x===null||(Number.isSafeInteger(x)&&x>=0))) return null;
    return p as ApplicationRentalPlan;
  } catch { return null; }
}
export function formatApplicationRentalPlan(plan:ApplicationRentalPlan) {
  return [
    "REQUESTED RENTAL PLAN — ESTIMATE, SUBJECT TO AVAILABILITY AND FINAL DREAMCARZ CONFIRMATION",
    "Vehicle: "+plan.vehicleName,
    "Rental dates: "+plan.startDate+" through "+plan.endDate+" ("+plan.days+" day"+(plan.days===1?"":"s")+")",
    "Mileage: "+plan.planLabel,
    ...(readMileageTerms(plan.mileageTerms)?["Mileage terms: "+mileageTermsText(plan.mileageTerms!)+" Usage charges are separate from the upfront estimate and reconciled from actual mileage."]:[]),
    "Published daily rate: "+rentalPlanMoney(plan.dailyRateCents)+(plan.days===3?" (three-day surcharge reflected in subtotal)":""),
    "Rental subtotal: "+(plan.rentalSubtotalCents==null?"Final quote required for this duration":rentalPlanMoney(plan.rentalSubtotalCents)),
    "DreamCarz-arranged insurance estimate: "+rentalPlanMoney(plan.insuranceTotalCents),
    "Estimated rental and selected insurance charges, before taxes/fees: "+(plan.estimatedChargesCents==null?"Final quote required":rentalPlanMoney(plan.estimatedChargesCents)),
    "Separate refundable security deposit/authorization: "+rentalPlanMoney(plan.depositCents),
    "Estimated combined charges and deposit, before taxes/fees: "+(plan.estimatedCombinedCents==null?"Final quote required":rentalPlanMoney(plan.estimatedCombinedCents)),
    "This estimate is not a payment request, vehicle release, insurance confirmation or final quote. DreamCarz will confirm applicable taxes, fees, coverage and availability before pickup."
  ].join("\n");
}
