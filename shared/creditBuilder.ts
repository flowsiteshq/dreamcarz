/** Credit Builder applies to the separate deposit, never the rental price or insurance. */
export const CREDIT_BUILDER_DISCOUNT_CENTS = 10_000;
export const CREDIT_BUILDER_VERSION = "dreamcarz-last4-v1";
export const CREDIT_BUILDER_CONSENT = "I choose to join DreamCarz Credit Builder and confirm these are the last four digits of my SSN.";
export function validLastFour(value:unknown): value is string {
  return typeof value === "string" && value.length === 4 && /^[0-9]{4}$/.test(value) && value !== "0000";
}

export function creditBuilderDepositCents(standardCents: number, enrolled: boolean): number {
  if (!Number.isSafeInteger(standardCents) || standardCents <= 0) throw new Error("Invalid deposit");
  if (!enrolled) return standardCents;
  if (standardCents <= CREDIT_BUILDER_DISCOUNT_CENTS) throw new Error("Deposit requires review");
  return standardCents - CREDIT_BUILDER_DISCOUNT_CENTS;
}
