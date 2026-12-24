import { describe, expect, it } from "vitest";
import { charlesRentalAgreementDraft, containsAgreementReviewMarkers } from "./charlesRentalAgreementDraft";
import { formatRentalAgreementSchedule, substituteAgreementFields } from "./rentalAgreementSchedule";
import { appRouter } from "./routers";

describe("Charles's source agreement", () => {
  it("retains all 14 original terms, Maryland notices and addendum, with review markers and corrected lessor", () => {
    const { content } = charlesRentalAgreementDraft;
    expect(content).toContain("Dream Carz LLC");
    expect(content).not.toContain("Awesome Auto Group");
    for (let section=1; section<=14; section++) expect(content).toMatch(new RegExp("(?:^|\\n)"+section+"\\. "));
    expect(content).toContain("Rideshare Renters");
    expect(content).toContain("$35 per day late fee");
    expect(content).toContain("2% per month late payment fee");
    expect(content).toContain("{{RENTAL_SCHEDULE}}");
    expect(containsAgreementReviewMarkers(content)).toBe(true);
  });
  it("is visible only to admins", async () => {
    const admin = appRouter.createCaller({user:{id:1,role:"admin"},req:{headers:{}},res:{}} as never);
    const customer = appRouter.createCaller({user:{id:2,role:"user"},req:{headers:{}},res:{}} as never);
    await expect(admin.transactions.getCharlesRentalAgreementDraft()).resolves.toMatchObject({title:charlesRentalAgreementDraft.title});
    await expect(customer.transactions.getCharlesRentalAgreementDraft()).rejects.toMatchObject({code:"FORBIDDEN"});
  });
});
describe("rental contract schedule", () => {
  const snapshot={kind:"rental_sale_quote" as const, quoteId:1, version:1,currency:"USD" as const,totalDueNowCents:4400,conditionalTotalCents:30000,sku:"fixture-Q1",validUntil:"2026-12-25T00:00:00Z"};
  const quote={...snapshot,id:1,status:"approved"};
  const lines=[{label:"100 miles/day base rental",lineType:"base_rental",amountCents:4000,isConditional:false},{label:"Tax",lineType:"tax",amountCents:400,isConditional:false},{label:"Refundable deposit",lineType:"deposit_authorization",amountCents:30000,isConditional:true}];
  const schedule={requestedStartAt:new Date("2026-12-24T15:00:00Z"),requestedEndAt:new Date("2026-12-25T15:00:00Z"),pickupMethod:"pickup",pickupLocation:"Approved location",deliveryAddress:null};
  it("includes exact rental charges, distinct authorization and date/time",()=>{
    const formatted=formatRentalAgreementSchedule(snapshot,quote,lines,schedule);
    expect(formatted).toContain("Total rental charges due: $44.00 USD");
    expect(formatted).toContain("separate authorization, not a rental charge");
    expect(formatted).toContain("2026-12-25T15:00:00.000Z");
    expect(formatted).toContain("Approved location");
  });
  it("rejects missing schedule, mismatched quote and tampered lines",()=>{
    expect(formatRentalAgreementSchedule(snapshot,quote,lines,undefined)).toBeNull();
    expect(formatRentalAgreementSchedule(snapshot,{...quote,id:2},lines,schedule)).toBeNull();
    expect(formatRentalAgreementSchedule(snapshot,quote,[...lines,{...lines[1]}],schedule)).toBeNull();
  });
  it("does not recursively substitute user input or interpret replacement syntax",()=>{
    expect(substituteAgreementFields("{{CUSTOMER_NAME}} {{VEHICLE_NAME}}",{CUSTOMER_NAME:"$& {{VEHICLE_NAME}}",VEHICLE_NAME:"Test car"})).toBe("$& {{VEHICLE_NAME}} Test car");
  });
});
