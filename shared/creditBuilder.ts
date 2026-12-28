/** Credit Builder applies to the separate deposit, never the rental price or insurance. */
export const CREDIT_BUILDER_DISCOUNT_CENTS = 10_000;

export function creditBuilderDepositCents(standardCents: number, enrolled: boolean): number {
  if (!Number.isSafeInteger(standardCents) || standardCents <= 0) throw new Error("Invalid deposit");
  if (!enrolled) return standardCents;
  if (standardCents <= CREDIT_BUILDER_DISCOUNT_CENTS) throw new Error("Deposit requires review");
  return standardCents - CREDIT_BUILDER_DISCOUNT_CENTS;
}
