// Only the transaction's approved, itemized quote and saved rental schedule may populate the agreement.
import { type RentalQuoteSnapshot, validRentalChargeLines, readMileageTerms, mileageTermsText } from "../shared/rentalCheckout";

type Quote = { id: number; version: number; status: string; currency: string; totalDueNowCents: number | null; conditionalTotalCents: number | null };
type Line = { label: string; lineType: string; amountCents: number; isConditional: boolean };
type Schedule = { requestedStartAt: Date | null; requestedEndAt: Date | null; pickupMethod: string; pickupLocation: string | null; deliveryAddress: string | null };
const dollars = (cents: number) => new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"}).format(cents / 100);

export function formatRentalAgreementSchedule(snapshot: RentalQuoteSnapshot, quote: Quote | undefined, lines: Line[], schedule: Schedule | undefined) {
  if (!quote || quote.id !== snapshot.quoteId || quote.version !== snapshot.version || quote.status !== "approved" || quote.currency !== "USD" ||
      quote.totalDueNowCents !== snapshot.totalDueNowCents || quote.conditionalTotalCents !== snapshot.conditionalTotalCents ||
      !validRentalChargeLines(lines) || lines.filter(l => !l.isConditional).reduce((a,l)=>a+l.amountCents,0) !== snapshot.totalDueNowCents ||
      lines.filter(l => l.isConditional).reduce((a,l)=>a+l.amountCents,0) !== snapshot.conditionalTotalCents ||
      !schedule?.requestedStartAt || !schedule.requestedEndAt || !Number.isFinite(+schedule.requestedStartAt) ||
      !Number.isFinite(+schedule.requestedEndAt) || +schedule.requestedStartAt >= +schedule.requestedEndAt) return null;
  const location = schedule.pickupMethod === "pickup" ? schedule.pickupLocation : schedule.pickupMethod === "delivery" ? schedule.deliveryAddress : null;
  if (!location) return null;
  return [
    "RENTAL SCHEDULE AND APPROVED ITEMIZED CHARGES",
    "Lessor: Dream Carz LLC",
    "Rental start (UTC): " + schedule.requestedStartAt.toISOString(),
    "Rental due-in (UTC): " + schedule.requestedEndAt.toISOString(),
    "Handoff: " + schedule.pickupMethod + " — " + location,
    "Quote version: " + quote.version,
    ...(readMileageTerms(snapshot.mileageTerms)?["Mileage: "+mileageTermsText(snapshot.mileageTerms!)+" Additional mileage is reconciled against actual odometer readings."]:[]),
    ...lines.map(line => line.label + ": " + dollars(line.amountCents) + (line.isConditional ? " (separate authorization, not a rental charge)" : "")),
    "Total rental charges due: " + dollars(snapshot.totalDueNowCents) + " USD",
    "Separate conditional authorization: " + dollars(snapshot.conditionalTotalCents) + " USD",
  ].join("\n");
}

export function substituteAgreementFields(template: string, fields: Record<string, string>) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (original, field: string) => Object.prototype.hasOwnProperty.call(fields, field) ? fields[field] : original);
}
