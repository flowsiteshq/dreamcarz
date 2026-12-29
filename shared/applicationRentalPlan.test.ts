import {describe,it,expect} from "vitest";
import {applicationRentalPlanEstimate,readApplicationRentalPlan,formatApplicationRentalPlan} from "./applicationRentalPlan";
const base={vehicleId:"2024-chevrolet-malibu-gray",vehicleName:"2024 Chevrolet Malibu",planId:"unlimited" as const,startDate:"2026-12-29",insuranceDailyCents:2500,depositCents:30000};
describe("application rental plan",()=>{
  it("calculates the published unlimited-mile weekly amount, insurance and separate deposit",()=>{
    const p=applicationRentalPlanEstimate({...base,days:7})!;
    expect(p).toMatchObject({days:7,endDate:"2027-01-05",dailyRateCents:5900,rentalSubtotalCents:41300,insuranceTotalCents:17500,estimatedChargesCents:58800,estimatedCombinedCents:88800});
    expect(readApplicationRentalPlan(JSON.stringify(p))).toEqual(p);
    expect(formatApplicationRentalPlan(p)).toContain("Estimate".toUpperCase());
  });
  it("retains the three day surcharge and avoids unsupported durations",()=>{
    expect(applicationRentalPlanEstimate({...base,days:3})?.rentalSubtotalCents).toBe(26700);
    expect(applicationRentalPlanEstimate({...base,days:2})?.estimatedCombinedCents).toBeNull();
    expect(applicationRentalPlanEstimate({...base,days:0})).toBeNull();
    expect(applicationRentalPlanEstimate({...base,days:7,startDate:"2026-02-30"})).toBeNull();
  });
});
