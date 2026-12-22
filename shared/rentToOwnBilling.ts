export const DAILY_INSURANCE_CENTS = 2500;
export const BILLING_TIMEZONES = ["America/New_York", "America/Chicago"] as const;

export function localBillingDate(now: Date, timezone: string) {
  if (!BILLING_TIMEZONES.includes(timezone as typeof BILLING_TIMEZONES[number])) return null;
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const read = (type: string) => parts.find(part => part.type === type)?.value;
  return `${read("year")}-${read("month")}-${read("day")}`;
}

export function isValidBillingDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function eligibleInsuranceDay(input: {
  applicationType: string; status: string; insuranceChoice: string | null;
  insuranceBillingStatus: string; insuranceDailyConsentAt: Date | null;
  insuranceVaultId: string | null; depositGatewayTransactionId: string | null;
  insuranceCoverageReference: string | null; insuranceCoverageStart: string | null;
  insuranceCoverageThrough: string | null; insuranceBillingTimezone: string | null;
}, now = new Date()): string | null {
  if (input.applicationType !== "rent_to_own" || input.status !== "approved" ||
      input.insuranceChoice !== "needs_insurance" || input.insuranceBillingStatus !== "active" ||
      !input.insuranceDailyConsentAt || !input.insuranceVaultId || !input.depositGatewayTransactionId ||
      !input.insuranceCoverageReference || !input.insuranceCoverageStart || !input.insuranceCoverageThrough || !input.insuranceBillingTimezone) return null;
  if (!isValidBillingDate(input.insuranceCoverageStart) || !isValidBillingDate(input.insuranceCoverageThrough)) return null;
  const date = localBillingDate(now, input.insuranceBillingTimezone);
  return date && date >= input.insuranceCoverageStart && date <= input.insuranceCoverageThrough ? date : null;
}

export function insuranceOrderId(applicationId: number, date: string) {
  return `RTOI-${applicationId}-${date.replaceAll("-", "")}`;
}
