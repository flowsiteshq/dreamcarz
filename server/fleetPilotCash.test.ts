import { describe, expect, it } from "vitest";
import { calculateFleetCash, estimateFleetAcquisitionCash, estimateFleetInventoryValue } from "../shared/fleetPilot";

const sample = {
  rentCents: 120_000,
  operatingCents: 65_000,
  debtCents: 0,
  operatorFeeCents: 0,
  reserveCents: 20_000,
};

describe("fleet pilot cash", () => {
  it("matches the proposal sample month", () => {
    expect(calculateFleetCash(sample)).toEqual({
      distributableCents: 35_000,
      reserveFundingGapCents: 0,
    });
  });

  it("shows zero available and a $100 gap in the proposal slow month", () => {
    expect(calculateFleetCash({ ...sample, rentCents: 75_000 })).toEqual({
      distributableCents: 0,
      reserveFundingGapCents: 10_000,
    });
  });

  it("deducts financing and the operator fee before calculating availability", () => {
    expect(calculateFleetCash({ ...sample, debtCents: 20_000, operatorFeeCents: 10_000 })
      .distributableCents).toBe(5_000);
  });
});

it("scales the proposal in both directions and rounds to cents", () => {
  expect(estimateFleetAcquisitionCash(1_600_000)).toBe(426_667);
  expect(estimateFleetAcquisitionCash(6_000_000)).toBe(1_600_000);
  expect(estimateFleetInventoryValue(100_000)).toBe(375_000);
});
