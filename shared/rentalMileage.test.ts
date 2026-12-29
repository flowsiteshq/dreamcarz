import { describe, expect, it } from "vitest";
import { rentalMileagePlans, mileageTermsForPlan, estimateMileageUsage, publishedRentalEstimate, savedMileagePlan } from "./rentalCheckout";
describe("DreamCarz mileage packages",()=>{
  it("uses the base daily rate plus 0, 10 or 20 dollars",()=>{
    const start=new Date("2026-12-29T12:00Z"),end=new Date("2026-12-30T12:00Z");
    expect(rentalMileagePlans.map(p=>p.supplementCents)).toEqual([0,1000,2000]);
    expect(publishedRentalEstimate("2024 Chevrolet Malibu","zero",start,end)?.dailyRateCents).toBe(3995);
    expect(publishedRentalEstimate("2024 Chevrolet Malibu","hundred",start,end)?.dailyRateCents).toBe(4995);
    expect(publishedRentalEstimate("2024 Chevrolet Malibu","unlimited",start,end)?.dailyRateCents).toBe(5995);
  });
  it("calculates 49 cents per mile and limited mileage overage",()=>{
    expect(estimateMileageUsage(mileageTermsForPlan("zero"),3,1000,1250)?.mileageChargeCents).toBe(12250);
    expect(estimateMileageUsage(mileageTermsForPlan("hundred"),3,1000,1250)?.mileageChargeCents).toBe(0);
    expect(estimateMileageUsage(mileageTermsForPlan("hundred"),3,1000,1350)?.mileageChargeCents).toBe(2450);
    expect(estimateMileageUsage(mileageTermsForPlan("unlimited"),3,1000,1750)?.mileageChargeCents).toBe(0);
    expect(estimateMileageUsage(mileageTermsForPlan("zero"),3,1000,999)).toBeNull();
  });
  it("never retroactively applies new terms to a legacy signed rental",()=>{
    expect(savedMileagePlan(JSON.stringify({kind:"rental_sale_quote",days:7}))).toBeNull();
    const mileageTerms=mileageTermsForPlan("hundred");
    expect(savedMileagePlan(JSON.stringify({kind:"rental_sale_quote",days:7,mileageTerms}))).toEqual({terms:mileageTerms,days:7});
    expect(savedMileagePlan(JSON.stringify({kind:"manual_cash_rental",estimate:{days:7,mileageTerms}}))).toEqual({terms:mileageTerms,days:7});
  });
});
