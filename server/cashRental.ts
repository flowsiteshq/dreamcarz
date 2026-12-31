import {pickupLabels,type PickupMethod} from "../shared/pickupPayments";
import { type publishedRentalEstimate, mileageTermsText, readMileageTerms } from "../shared/rentalCheckout";

type CashTerms = {
  method?: PickupMethod;
  dailyRateCents: number;
  waiverDailyCents: number;
  taxCents: number;
  depositReceivedCents: number;
  totalPaidCents: number;
  depositTreatment: "exact" | "review" | "credit" | "adjusted";
};

const usd = (n: number) => "$" + (n / 100).toFixed(2);

// Staff receipts never start a gateway checkout.
export function cashRentalReceipt(
  terms: CashTerms, estimate: NonNullable<ReturnType<typeof publishedRentalEstimate>>,
  start: Date, end: Date, pickupLocation: string,
) {
  const { dailyRateCents, waiverDailyCents, taxCents, depositReceivedCents, totalPaidCents, depositTreatment } = terms;
  const { days, planLabel, refundableDepositCents, depositReductionCents } = estimate;
  if (![dailyRateCents, waiverDailyCents, taxCents, depositReceivedCents, totalPaidCents].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 500_000_000) ||
      !dailyRateCents || !waiverDailyCents || !Number.isSafeInteger(days) || days < 1 ||
      days !== Math.ceil((+end - +start) / 86400000) || !pickupLocation.trim()) return null;
  const rentalCents = days * dailyRateCents;
  const waiverCents = days * waiverDailyCents;
  const chargesCents = rentalCents + waiverCents + taxCents;
  const difference = depositReceivedCents - refundableDepositCents;
  if (chargesCents + depositReceivedCents !== totalPaidCents || difference < 0 ||
      (difference === 0) !== (depositTreatment === "exact") ||
      (depositTreatment === "adjusted" && !depositReductionCents)) return null;
  const creditCents = depositTreatment === "credit" ? difference : 0;
  const depositCents = depositReceivedCents - creditCents;
  const reviewCents = depositTreatment === "review" ? difference : 0;
  const standardDeposit = (depositTreatment === "adjusted" ? depositCents : refundableDepositCents) + depositReductionCents;
  const method=terms.method??"cash";
  const receipt = {
    method, kind: "manual_"+method+"_rental", currency: "USD", estimate, dailyRateCents, waiverDailyCents, rentalCents,
    waiverCents, taxCents, chargesCents, depositTreatment, standardDeposit, depositReductionCents,
    depositReceivedCents, depositCents, creditCents, reviewCents, totalPaidCents, balanceDueCents: 0,
    startAt: start.toISOString(), endAt: end.toISOString(), pickupLocation,
  };
  const schedule = [
    "RENTAL SCHEDULE AND "+pickupLabels[method].toUpperCase()+" RECEIPT",
    "Lessor: Dream Carz LLC",
    "Rental start (UTC): " + receipt.startAt,
    "Rental due-in (UTC): " + receipt.endAt,
    "Pickup: " + pickupLocation,
    "Mileage: " + planLabel,
    ...(readMileageTerms(estimate.mileageTerms)?["Mileage terms: "+mileageTermsText(estimate.mileageTerms)+" Additional mileage is reconciled from actual odometer readings."]:[]),
    "Rental: " + days + " days at " + usd(dailyRateCents) + " per day = " + usd(rentalCents),
    "Collision damage waiver: " + days + " days at " + usd(waiverDailyCents) + " per day = " + usd(waiverCents),
    "Maryland state tax: " + usd(taxCents),
    "Total rental charges paid: " + usd(chargesCents),
    ...(depositReductionCents ? ["Deposit after Credit Builder: " + usd(standardDeposit) + " less " +
      usd(depositReductionCents) + " = " + usd(standardDeposit - depositReductionCents)] : []),
    "Refundable "+pickupLabels[method]+" deposit received: " + usd(depositCents),
    ...(reviewCents ? ["Of that deposit, " + usd(reviewCents) + " above the required amount is under review by Dream Carz LLC."] : []),
    ...(creditCents ? ["Additional "+pickupLabels[method]+" credit owed to renter: " + usd(creditCents)] : []),
    "Total "+pickupLabels[method]+" received: " + usd(totalPaidCents) + " USD",
    "Balance due for these items: $0.00. No further payment or deposit hold is required for these items.",
  ].join("\n");
  return { receipt, schedule };
}
