import {describe,it,expect} from "vitest";
import {applicationRentalPlanEstimate,readApplicationRentalPlan,formatApplicationRentalPlan} from "./applicationRentalPlan";
import {rentToOwnDepositCents} from "./rentalOnboarding";
const base={vehicleId:"2024-chevrolet-malibu-gray",vehicleName:"2024 Chevrolet Malibu",planId:"unlimited" as const,startDate:"2026-12-29",insuranceDailyCents:2500,depositCents:30000};
describe("application rental plan",()=>{
  it("calculates the published unlimited-mile weekly amount, insurance and separate deposit",()=>{
    const p=applicationRentalPlanEstimate({...base,days:7})!;
    expect(p).toMatchObject({days:7,endDate:"2027-01-05",dailyRateCents:5995,rentalSubtotalCents:41965,insuranceTotalCents:17500,estimatedChargesCents:59465,estimatedCombinedCents:89465});
    expect(readApplicationRentalPlan(JSON.stringify(p))).toEqual(p);
    expect(formatApplicationRentalPlan(p)).toContain("Estimate".toUpperCase());
  });
  it("retains the three day surcharge and avoids unsupported durations",()=>{
    expect(applicationRentalPlanEstimate({...base,days:3})?.rentalSubtotalCents).toBe(26985);
    expect(applicationRentalPlanEstimate({...base,days:2})?.estimatedCombinedCents).toBeNull();
    expect(applicationRentalPlanEstimate({...base,days:0})).toBeNull();
    expect(applicationRentalPlanEstimate({...base,days:7,startDate:"2026-02-30"})).toBeNull();
  });
});

describe("rent-to-own deposit policy",()=>{
  const plan=applicationRentalPlanEstimate({...base,days:7,depositCents:20000})!;
  const draft={rentalPlanSnapshot:JSON.stringify(plan),agreementStatus:"awaiting_signature"};
  it("uses the standard amount for new plans and unsigned drafts",()=>{
    expect(rentToOwnDepositCents()).toBe(30000);
    expect(rentToOwnDepositCents(draft)).toBe(30000);
    expect(rentToOwnDepositCents({...draft,depositAmountCents:20000})).toBe(30000);
  });
  it("retains existing signatures, consents, pending attempts, verified holds and pickup agreements",()=>{
    const signed={...draft,agreementStatus:"signed"};
    expect(rentToOwnDepositCents(signed)).toBe(20000);
    for (const lock of [{depositConsentAt:new Date()},{depositCheckoutSku:"DCRTO-test"},
      {depositAttemptPending:true},{depositHoldVerifiedAt:new Date()},{pickupDepositMethod:"cash"}]) {
      expect(rentToOwnDepositCents({...draft,...lock,depositAmountCents:20000})).toBe(20000);
      expect(rentToOwnDepositCents({...signed,...lock,depositAmountCents:30000})).toBe(30000);
    }
  });
});
