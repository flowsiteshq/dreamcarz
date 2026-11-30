const PROPOSAL_CASH = 16_000;
const PROPOSAL_INVENTORY = 60_000;

export function estimateFleetAcquisitionCash(inventoryCents: number) {
  return Math.round(Math.max(0, inventoryCents) * PROPOSAL_CASH / PROPOSAL_INVENTORY);
}

export function estimateFleetInventoryValue(cashCents: number) {
  return Math.round(Math.max(0, cashCents) * PROPOSAL_INVENTORY / PROPOSAL_CASH);
}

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
