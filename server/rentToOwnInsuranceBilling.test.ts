import { describe, expect, it, vi, beforeEach } from "vitest";
import { eligibleInsuranceDay, insuranceOrderId, DAILY_INSURANCE_CENTS, localBillingDate } from "../shared/rentToOwnBilling";
import { verifiedInsuranceVaultId } from "./rentToOwnDepositVerification";
const post = vi.hoisted(() => vi.fn());
vi.mock("./paymentProvider", () => ({ getPaymentProviderStatus: () => ({ configured: true }), postGateway: post }));
vi.mock("./db", () => ({ getDb: () => null }));
import { chargeInsuranceDay, rentToOwnInsuranceReady } from "./rentToOwnInsuranceBilling";
const date = new Date("2026-12-22T16:00:00Z");
const active = { applicationType: "rent_to_own", status: "approved", insuranceChoice: "needs_insurance", insuranceBillingStatus: "active", insuranceDailyConsentAt: date, insuranceVaultId: "test-vault", depositGatewayTransactionId: "test-auth", insuranceCoverageReference: "test-policy", insuranceCoverageStart: "2026-12-22", insuranceCoverageThrough: "2026-12-24", insuranceBillingTimezone: "America/Chicago" };
describe("rent-to-own daily billing", () => {
  it("charges $25 for each eligible local calendar date only", () => {
    expect(DAILY_INSURANCE_CENTS).toBe(2500);
    expect(eligibleInsuranceDay(active,date)).toBe("2026-12-22");
    expect(eligibleInsuranceDay(active,new Date("2026-12-25T16:00:00Z"))).toBeNull();
    expect(localBillingDate(new Date("2026-12-23T03:00:00Z"),"America/Chicago")).toBe("2026-12-22");
    expect(insuranceOrderId(42,"2026-12-22")).toBe("RTOI-42-20261222");
  });
  it.each([{insuranceChoice:"own_insurance"},{status:"under_review"},{insuranceBillingStatus:"stopped"},{insuranceBillingStatus:"manual_review"},{insuranceDailyConsentAt:null},{insuranceVaultId:null},{depositGatewayTransactionId:null},{insuranceCoverageReference:null},{insuranceCoverageStart:"2026-12-23"}])("does not charge when prerequisites fail: %j", patch => {
    expect(eligibleInsuranceDay({...active,...patch},date)).toBeNull();
  });
  it("requires a verified hold before accepting a vault token", () => {
    const xml = "<transaction><transaction_id>tx99</transaction_id><condition>pending</condition><currency>USD</currency><authorization_code>a1</authorization_code><customer_vault_id>test-vault</customer_vault_id><product><sku>item1</sku><quantity>1</quantity></product><action><amount>300.00</amount><action_type>auth</action_type><success>1</success></action></transaction>";
    expect(verifiedInsuranceVaultId(xml,"tx99","item1")).toBe("test-vault");
    expect(verifiedInsuranceVaultId(xml,"tx99","other")).toBeNull();
  });
  beforeEach(() => { vi.stubEnv("COCARD_RTO_INSURANCE_SECURITY_KEY","fake-sandbox-key"); vi.stubEnv("COCARD_RTO_INSURANCE_ENABLED","true"); post.mockReset(); });
  it("posts a separate merchant-initiated $25 sale, never captures the deposit", async () => {
    post.mockResolvedValue({response:"1",transactionid:"simulated-day-sale"});
    expect(await chargeInsuranceDay({applicationId:42,billingDate:"2026-12-22",vaultId:"test-vault",initialTransactionId:"test-auth"})).toEqual({status:"paid",gatewayTransactionId:"simulated-day-sale"});
    expect(post).toHaveBeenCalledWith(expect.objectContaining({type:"sale",amount:"25.00",currency:"USD",customer_vault_id:"test-vault",initiated_by:"merchant",stored_credential_indicator:"used",initial_transaction_id:"test-auth",orderid:"RTOI-42-20261222"}));
  });
  it("fails closed on disabled or unknown response; distinguishes declines", async () => {
    vi.stubEnv("COCARD_RTO_INSURANCE_ENABLED","false"); expect(rentToOwnInsuranceReady()).toBe(false);
    const req = {applicationId:42,billingDate:"2026-12-22",vaultId:"test-vault",initialTransactionId:"test-auth"};
    expect((await chargeInsuranceDay(req)).status).toBe("uncertain"); expect(post).not.toHaveBeenCalled();
    vi.stubEnv("COCARD_RTO_INSURANCE_ENABLED","true"); post.mockResolvedValueOnce(null).mockResolvedValueOnce({response:"2"});
    expect((await chargeInsuranceDay(req)).status).toBe("uncertain"); expect((await chargeInsuranceDay(req)).status).toBe("declined");
  });
});
