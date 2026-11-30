export function calculateFleetCash(input: {
  rentCents: number;
  operatingCents: number;
  debtCents: number;
  operatorFeeCents: number;
  reserveCents: number;
}) {
  const cashBeforeReserve = input.rentCents - input.operatingCents - input.debtCents - input.operatorFeeCents;
  const cashAfterReserve = cashBeforeReserve - input.reserveCents;
  return {
    distributableCents: Math.max(0, cashAfterReserve),
    reserveFundingGapCents: Math.max(0, -cashAfterReserve),
  };
}
