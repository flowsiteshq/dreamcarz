import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("./db",()=>({getDb:vi.fn()}));
import {getDb} from "./db";
import {appRouter} from "./routers";
const reference="DCR-E2E-FIXTURE", sku=reference+"-Q1";
const quote={kind:"rental_sale_quote",quoteId:7,version:1,currency:"USD",totalDueNowCents:4495,conditionalTotalCents:30000,validUntil:new Date(Date.now()+600000).toISOString(),sku};
const caller=appRouter.createCaller({user:{id:9876,role:"user"},req:{headers:{}},res:{}} as never);
const selectRows=(...rows:any[][])=>{const s=vi.fn();for(const row of rows)s.mockReturnValueOnce({from:()=>({where:()=>({limit:async()=>row})})});return s;};
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.mocked(getDb).mockReset()});
describe("Rental checkout protected flow",()=>{
 it("blocks live rental checkout until merchant activation, even when a quote exists",async()=>{
  vi.stubEnv("COCARD_RENTAL_SALE_APPROVED","false");
  const update=vi.fn();
  vi.mocked(getDb).mockResolvedValue({select:selectRows([{id:1,reference,transactionType:"rental",currentStep:"payment",pricingSnapshot:JSON.stringify(quote),cocardProductSku:sku}]),update} as never);
  await expect(caller.transactions.startPaymentMethodSetup({reference,futurePaymentConsent:true})).rejects.toMatchObject({code:"PRECONDITION_FAILED"});
  expect(update).not.toHaveBeenCalled();
 });
 it("creates one sale attempt, independently verifies its exact amount, and advances to agreement review",async()=>{
  for(const [k,v] of Object.entries({COCARD_RENTAL_SALE_APPROVED:"true",COCARD_PAYMENTS_ENABLED:"true",COCARD_INTEGRATION_APPROVED:"true",COCARD_QUERY_SECURITY_KEY:"mock-only",VITE_COCARD_CHECKOUT_KEY:"mock-only"}))vi.stubEnv(k,v);
  const t:any={id:1,reference,transactionType:"rental",currentStep:"payment",status:"payment_pending",paymentStatus:"pending",pricingSnapshot:JSON.stringify(quote),cocardProductSku:sku,cocardCheckoutAttemptToken:null,paymentProviderTransactionId:null};
  const set=vi.fn((updates:any)=>({where:async()=>{Object.assign(t,updates);return [{affectedRows:1}]}}));
  const insert=vi.fn(()=>({values:async()=>[{insertId:1}]}));
  const db={select:selectRows([t],[{...quote,status:"approved",validUntil:new Date(quote.validUntil)}],[{legalApprovedAt:new Date(),legalApprovalReference:"fixture only"}]),update:()=>({set}),insert};
  vi.mocked(getDb).mockResolvedValue(db as never);
  const started=await caller.transactions.startPaymentMethodSetup({reference,futurePaymentConsent:true});
  expect(started).toMatchObject({started:true,paymentType:"sale",amountCents:4495,productSku:sku});
  if(!started.started)throw new Error("Expected mock checkout");
  const transactionId="mock-gateway-123";
  const xml='<response><transaction><transaction_id>'+transactionId+'</transaction_id><currency>USD</currency><condition>complete</condition><product><sku>'+sku+'</sku><quantity>1</quantity></product><action><action_type>sale</action_type><success>1</success><amount>44.95</amount></action></transaction></response>';
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:true,text:async()=>xml}));
  vi.mocked(getDb).mockResolvedValue({...db,select:selectRows([t],[],[])} as never);
  const result=await caller.transactions.recordCoCardCheckoutReturn({reference,checkoutAttemptToken:started.checkoutAttemptToken,gatewayTransactionId:transactionId});
  expect(result).toMatchObject({recorded:true,paymentStatus:"paid"});
  expect(t).toMatchObject({currentStep:"review",status:"agreement_pending",paymentStatus:"paid",paymentProviderTransactionId:transactionId});
  vi.mocked(getDb).mockResolvedValue({...db,select:selectRows([t])} as never);
  await expect(caller.transactions.recordCoCardCheckoutReturn({reference,checkoutAttemptToken:started.checkoutAttemptToken,gatewayTransactionId:transactionId})).resolves.toMatchObject({recorded:true,duplicate:true,paymentStatus:"paid"});
 });
});
