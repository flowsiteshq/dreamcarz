import { afterEach, describe, expect, it, vi } from "vitest";
import { creditReportingSimulationRouter } from "./creditReportingSimulationRouter";

const caller = (role?: "admin" | "user") => creditReportingSimulationRouter.createCaller({ user: role ? { id: 123, role } : null, req: {}, res: {} } as never);
afterEach(() => vi.unstubAllEnvs());

describe("Credit reporting simulation isolation", () => {
  it("denies guest and member access", async () => {
    for (const role of [undefined, "user"] as const) {
      await expect(caller(role).run({ scenario: "on_time" })).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(caller(role).readiness()).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
  });
  it("accepts only known scenarios and no real account identifiers", async () => {
    await expect(caller("admin").run({ scenario: "on_time", customerId: 1 } as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller("admin").run({ scenario: "unknown" } as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(await caller("admin").run({ scenario: "on_time" })).toMatchObject({ mode: "simulation", externalTransmission: false, realPaymentChanged: false });
  });
  it("configuration status never exposes keys or enables bureau reporting", async () => {
    vi.stubEnv("COCARD_PAYMENTS_ENABLED","true");
    vi.stubEnv("COCARD_INTEGRATION_APPROVED","true");
    vi.stubEnv("COCARD_QUERY_SECURITY_KEY","example-secret");
    vi.stubEnv("VITE_COCARD_CHECKOUT_KEY","example-public-key");
    vi.stubEnv("COCARD_RTO_DEPOSIT_ENABLED","false");
    vi.stubEnv("COCARD_RTO_INSURANCE_ENABLED","false");
    const result = await caller("admin").readiness();
    expect(result).toEqual({ reportingMode: "simulation", externalReportingEnabled: false, hostedCheckoutConfigured: true, depositConfigured: false, insuranceBillingConfigured: false });
    expect(JSON.stringify(result)).not.toContain("example-");
  });
});
