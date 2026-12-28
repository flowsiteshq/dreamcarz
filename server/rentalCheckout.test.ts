import { describe, it, expect, vi, afterEach } from "vitest";
import { publishedRentalEstimate, rentalDepositForPlan, readRentalEstimate, rentalQuoteSku, readRentalSaleQuote, rentalQuoteIsPayable, validRentalChargeLines } from "../shared/rentalCheckout";
import { verifyRentalSaleXml, verifyRentalSale, verifyRentalHoldXml } from "./rentalSaleVerification";

const start=new Date("2026-12-24T12:00:00Z"), end=(n:number)=>new Date(+start+n*86400000);
const quote = {kind:"rental_sale_quote" as const,quoteId:1,version:1,currency:"USD" as const,totalDueNowCents:13485,conditionalTotalCents:30000,validUntil:"2026-12-25T12:00:00Z",sku:rentalQuoteSku("DCR-TEST-123",1)};
const xml = '<response><transaction><transaction_id>txn1234</transaction_id><currency>USD</currency><condition>complete</condition><product><sku>DCR-TEST-123-Q1</sku><quantity>1</quantity></product><action><action_type>sale</action_type><success>1</success><amount>134.85</amount></action></transaction></response>';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
describe("Rental estimates and verified payment",()=>{
 it("calculates published daily, three-day and weekly rates, with deposit separate",()=>{
  expect(publishedRentalEstimate("2024 Chevrolet Malibu","hundred",start,end(1))).toMatchObject({chartTotalCents:4495,refundableDepositCents:30000});
  expect(publishedRentalEstimate("2024 Chevrolet Malibu","hundred",start,end(3))).toMatchObject({chartTotalCents:22485});
  expect(publishedRentalEstimate("2024 Chevrolet Malibu","hundred",start,end(7))).toMatchObject({chartTotalCents:31465});
  expect(publishedRentalEstimate("2024 Chevrolet Malibu","hundred",start,end(2))?.chartTotalCents).toBeNull();
  expect(publishedRentalEstimate("unknown","hundred",start,end(1))).toBeNull();
 });
 it.each([
  ["zero", 40000, 30000], ["hundred", 30000, 20000], ["unlimited", 20000, 10000],
 ] as const)("applies the verified member reduction once to the %s deposit only", (plan, standard, reduced) => {
  const base = publishedRentalEstimate("2024 Chevrolet Malibu", plan, start, end(7))!;
  const member = publishedRentalEstimate("2024 Chevrolet Malibu", plan, start, end(7), true)!;
  expect(base.refundableDepositCents).toBe(standard);
  expect(member).toEqual({ ...base, depositReductionCents: 10000, refundableDepositCents: reduced });
  const saved = readRentalEstimate(JSON.stringify(member))!;
  expect(rentalDepositForPlan(saved.planId, true)).toBe(reduced);
  expect(rentalDepositForPlan(saved.planId, false)).not.toBe(saved.refundableDepositCents);
  expect(readRentalEstimate(JSON.stringify(quote))).toBeNull();
 });
 it("requires the exact active quote and separate deposit authorization",()=>{
  const parsed=readRentalSaleQuote(JSON.stringify(quote));
  expect(rentalQuoteIsPayable(parsed,"DCR-TEST-123",quote.sku,start)).toBe(true);
  expect(rentalQuoteIsPayable(parsed,"DCR-TEST-123",quote.sku,end(2))).toBe(false);
  expect(rentalQuoteIsPayable(parsed,"DCR-TEST-124",quote.sku,start)).toBe(false);
  expect(validRentalChargeLines([{lineType:"base_rental",amountCents:13485,isConditional:false},{lineType:"deposit_authorization",amountCents:30000,isConditional:true}])).toBe(true);
  expect(validRentalChargeLines([{lineType:"base_rental",amountCents:13485,isConditional:false},{lineType:"deposit_authorization",amountCents:30000,isConditional:false}])).toBe(false);
 });
 it("rejects wrong amount, SKU, currency, transaction, test payment, pending, reversal and authorization-only",()=>{
  expect(verifyRentalSaleXml(xml,"txn1234",quote)).toBe(true);
  for(const bad of [xml.replace("134.85","134.84"),xml.replace(quote.sku,"unrelated"),xml.replace("USD","CAD"),xml.replace("txn1234","wrong"),xml.replace("complete","pending"),xml.replace(">sale<",">auth<"),xml.replace("<condition>","<test_mode>true</test_mode><condition>"),xml.replace("</transaction>","<action><action_type>refund</action_type><success>1</success></action></transaction>")]) expect(verifyRentalSaleXml(bad,"txn1234",quote)).toBe(false);
 });
 it("separately verifies a refundable authorization, never a sale or captured deposit",()=>{
  const hold=xml.replace("complete","pending").replace(quote.sku,quote.sku+"-DEPOSIT").replace(">sale<",">auth<").replace("134.85","300.00").replace("</condition>","</condition><authorization_code>1234</authorization_code>");
  expect(verifyRentalHoldXml(hold,"txn1234",quote.sku+"-DEPOSIT",30000)).toBe(true);
  const reduced = hold.replace("300.00", "200.00");
  expect(verifyRentalHoldXml(reduced,"txn1234",quote.sku+"-DEPOSIT",20000)).toBe(true);
  expect(verifyRentalHoldXml(reduced,"txn1234",quote.sku+"-DEPOSIT",30000)).toBe(false);
  expect(verifyRentalHoldXml(hold,"txn1234",quote.sku+"-DEPOSIT",20000)).toBe(false);
  expect(verifyRentalHoldXml(hold.replace(">auth<",">sale<"),"txn1234",quote.sku+"-DEPOSIT",30000)).toBe(false);
  expect(verifyRentalHoldXml(hold,"txn1234",quote.sku+"-DEPOSIT",40000)).toBe(false);
 });
 it("uses a read-only mocked gateway query, never a real charge",async()=>{
  vi.stubEnv("COCARD_QUERY_SECURITY_KEY","fixture");
  const gateway=vi.fn().mockResolvedValue({ok:true,text:async()=>xml});
  vi.stubGlobal("fetch",gateway);
  expect(await verifyRentalSale("txn1234",quote)).toBe(true);
  expect(gateway).toHaveBeenCalledWith("https://secure.cocardgateway.com/api/query.php",expect.objectContaining({method:"POST"}));
 });
});
