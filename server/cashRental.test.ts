import { describe, it, expect } from "vitest";
import { cashRentalReceipt } from "./cashRental";
import { publishedRentalEstimate, readRentalSaleQuote } from "../shared/rentalCheckout";

describe("cash rental receipt", () => {
  const start = new Date("2027-01-02T12:00:00Z");
  const end = new Date("2027-01-09T12:00:00Z");
  const current = publishedRentalEstimate("Chevrolet Malibu","unlimited",start,end)!;
  const estimate = {...current, refundableDepositCents: 10000, depositReductionCents: 10000};
  const terms = { dailyRateCents: 5500, waiverDailyCents: 2000, taxCents: 4000,
    depositReceivedCents: 20000, totalPaidCents: 76500, depositTreatment: "review" as const };
  const build = (changes: Partial<Parameters<typeof cashRentalReceipt>[0]>) =>
    cashRentalReceipt({...terms,...changes},estimate,start,end,"Lanham");
  it("records the full deposit for new cash rentals without a discount", () => {
    const payment = cashRentalReceipt({...terms,depositTreatment:"exact"},current,start,end,"Lanham")!;
    expect(payment.receipt).toMatchObject({depositCents:20000,depositReductionCents:0,balanceDueCents:0});
    expect(payment.schedule).not.toContain("Credit Builder");
    expect(cashRentalReceipt({...terms,depositTreatment:"exact",depositReceivedCents:10000,totalPaidCents:66500},current,start,end,"Lanham")).toBeNull();
  });
  it("reconciles the full payment while retaining the original discounted estimate", () => {
    const result = build({})!;
    expect(result.receipt).toMatchObject({chargesCents:56500,reviewCents:10000,depositCents:20000,balanceDueCents:0});
    expect(result.schedule).toContain("Mileage: Unlimited");
    expect(result.schedule).toContain("$765.00");
    expect(readRentalSaleQuote(JSON.stringify(result.receipt))).toBeNull();
    expect(build({depositTreatment:"credit"})!.receipt).toMatchObject({creditCents:10000,depositCents:10000});
    expect(build({depositTreatment:"adjusted"})!.receipt).toMatchObject({standardDeposit:30000,depositReductionCents:10000});
  });
  it("rejects unbalanced payment, short deposit, invalid amounts or missing allocation", () => {
    expect(build({totalPaidCents:76501})).toBeNull();
    expect(build({depositReceivedCents:9900,totalPaidCents:66400})).toBeNull();
    expect(build({dailyRateCents:-1})).toBeNull();
    expect(build({depositTreatment:"exact"})).toBeNull();
    expect(build({depositTreatment:"exact",depositReceivedCents:10000,totalPaidCents:66500})!.receipt.balanceDueCents).toBe(0);
  });
});
