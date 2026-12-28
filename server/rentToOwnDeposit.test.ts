import { afterEach, describe, expect, it, vi } from "vitest";
import { rtoDailyInsuranceConsent, rtoDepositConsent } from "../shared/rentalOnboarding";
import { isVerifiedRentToOwnHold, verifiedInsuranceVaultId } from "./rentToOwnDepositVerification";
import { createRentToOwnDepositProduct, verifyRentToOwnHold } from "./rentToOwnDeposit";

const post = vi.hoisted(() => vi.fn());
vi.mock("./paymentProvider", () => ({ getPaymentProviderStatus: () => ({ configured: true }), postGateway: post }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  post.mockReset();
});

const xml = `<nm_response><transaction><transaction_id>1234567</transaction_id><condition>pending</condition><currency>USD</currency><authorization_code>ABC123</authorization_code><product><sku>RTO123ABC</sku><quantity>1.0000</quantity></product><action><amount>300.00</amount><action_type>auth</action_type><success>1</success></action></transaction></nm_response>`;

describe("rent-to-own security hold", () => {
  it("requires a pending successful $300 authorization for the unique checkout item", () => {
    expect(isVerifiedRentToOwnHold(xml, "1234567", "RTO123ABC")).toBe(true);
    expect(isVerifiedRentToOwnHold(xml, "1234567", "RTO123ABC", 20000)).toBe(false);
  });
  it.each([20000, 30000])("matches consent, gateway product and verification for %i cents", async cents => {
    const dollars = (cents / 100).toFixed(2);
    expect(rtoDepositConsent(cents)).toContain(`$${cents / 100} temporary card hold`);
    expect(rtoDailyInsuranceConsent(cents)).toContain(`$${cents / 100} temporary authorization`);
    expect(rtoDailyInsuranceConsent(cents)).toContain("$25 USD");
    vi.stubEnv("COCARD_RTO_DEPOSIT_ENABLED", "true");
    vi.stubEnv("COCARD_RTO_DEPOSIT_PRODUCT_SECURITY_KEY", "fake-product-key");
    vi.stubEnv("COCARD_QUERY_SECURITY_KEY", "fake-query-key");
    post.mockResolvedValue({ response: "1" });
    expect(await createRentToOwnDepositProduct("RTO123ABC", cents)).toBe(true);
    expect(post).toHaveBeenCalledWith(expect.objectContaining({
      products: "add_product", product_sku: "RTO123ABC", product_cost: dollars,
      product_description: expect.stringContaining(`$${cents / 100} `),
      product_currency: "USD", product_discount_amount: "0.00",
    }));
    const reply = xml.replace("300.00", dollars).replace("</transaction>", "<customer_vault_id>test-vault</customer_vault_id></transaction>");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(reply)));
    await expect(verifyRentToOwnHold("1234567", "RTO123ABC", cents)).resolves.toEqual({ verified: true, vaultId: "test-vault" });
    const wrongCents = cents === 20000 ? 30000 : 20000;
    await expect(verifyRentToOwnHold("1234567", "RTO123ABC", wrongCents)).resolves.toEqual({ verified: false, vaultId: null });
    expect(verifiedInsuranceVaultId(reply, "1234567", "RTO123ABC", wrongCents)).toBeNull();
  });
  it("does not create or verify a product for an unapproved amount", async () => {
    vi.stubEnv("COCARD_RTO_DEPOSIT_ENABLED", "true");
    vi.stubEnv("COCARD_RTO_DEPOSIT_PRODUCT_SECURITY_KEY", "fake-product-key");
    expect(await createRentToOwnDepositProduct("RTO123ABC", 10000)).toBe(false);
    expect(post).not.toHaveBeenCalled();
    expect(isVerifiedRentToOwnHold(xml.replace("300.00", "100.00"), "1234567", "RTO123ABC", 10000)).toBe(false);
  });
  it.each([
    xml.replace("300.00", "200.00"), xml.replace("300.00", "300.0001"), xml.replace("300.00", "3e2"),
    xml.replace("<condition>", "<test_mode>true</test_mode><condition>"),
    xml.replace("300.00", "299.00"), xml.replace("auth</action_type>", "sale</action_type>"),
    xml.replace("pending", "complete"), xml.replace("USD", "EUR"),
    xml.replace("RTO123ABC", "OTHER"), xml.replace("1.0000", "2.0000"),
    xml.replace("<success>1", "<success>0"),
    xml.replace("</transaction>", "<action><action_type>capture</action_type><success>1</success></action></transaction>"),
  ])("rejects an invalid gateway return", invalid => {
    expect(isVerifiedRentToOwnHold(invalid, "1234567", "RTO123ABC")).toBe(false);
  });
});
