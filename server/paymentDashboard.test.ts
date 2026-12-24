import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ getDb: vi.fn() }));
import { getDb } from "./db";
import { appRouter } from "./routers";

const caller = (id?: number) => appRouter.createCaller({ user: id === undefined ? null : { id, role: "user" }, req: { headers: {} }, res: {} } as never);
afterEach(() => { vi.unstubAllEnvs(); vi.mocked(getDb).mockReset(); });

describe("Account-owned payment dashboard", () => {
  it("requires authentication and fails closed if records are unavailable", async () => {
    await expect(caller().transactions.paymentDashboard()).rejects.toMatchObject({code:"UNAUTHORIZED"});
    expect(getDb).not.toHaveBeenCalled();
    vi.mocked(getDb).mockResolvedValue(null);
    await expect(caller(123).transactions.paymentDashboard()).rejects.toMatchObject({code:"SERVICE_UNAVAILABLE"});
  });
  it("lists payment records without exposing merchant product SKUs or creating payments", async () => {
    vi.stubEnv("COCARD_PAYMENTS_ENABLED","true");
    vi.stubEnv("COCARD_INTEGRATION_APPROVED","true");
    vi.stubEnv("COCARD_QUERY_SECURITY_KEY","example-secret");
    vi.stubEnv("COCARD_RENTAL_SALE_APPROVED","true");
    vi.stubEnv("VITE_COCARD_CHECKOUT_KEY","example-key");
    const row = { reference:"DC-TEST-123", vehicleName:"Test vehicle", transactionType:"rental", status:"payment_pending", currentStep:"payment", paymentStatus:"pending", productSku:"DC-TEST-123-Q1", pricingSnapshot:JSON.stringify({kind:"rental_sale_quote",quoteId:1,version:1,currency:"USD",totalDueNowCents:3995,conditionalTotalCents:30000,validUntil:new Date(Date.now()+3600000).toISOString(),sku:"DC-TEST-123-Q1"}), updatedAt:new Date() };
    const where = vi.fn().mockReturnValueOnce({ orderBy: () => ({limit: async () => [row, {...row, reference:"DC-TEST-124",paymentStatus:"authorized"}]}) }).mockReturnValueOnce({limit:async () => []});
    const select = vi.fn(() => ({from: () => ({where})}));
    const insert = vi.fn(), update = vi.fn();
    vi.mocked(getDb).mockResolvedValue({select,insert,update} as never);
    const result = await caller(123).transactions.paymentDashboard();
    expect(where).toHaveBeenCalledTimes(2);
    expect(result.transactions[0]).toMatchObject({reference:"DC-TEST-123", canContinueCheckout:true});
    expect(result.transactions[1]).toMatchObject({reference:"DC-TEST-124", canContinueCheckout:false});
    expect(result.reportingStatus).toBe("pending_approval");
    expect(JSON.stringify(result)).not.toContain("DC-TEST-123-Q1");
    expect(insert).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});
