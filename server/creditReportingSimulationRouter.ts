import { z } from "zod";
import { adminProcedure, router } from "./_core/trpc";
import { simulationScenarios, simulateCreditReporting } from "../shared/creditReportingSimulation";
import { getPaymentProviderStatus } from "./paymentProvider";
import { rentToOwnDepositReady } from "./rentToOwnDeposit";
import { rentToOwnInsuranceReady } from "./rentToOwnInsuranceBilling";

export const creditReportingSimulationRouter = router({
  readiness: adminProcedure.query(() => ({
    reportingMode: "simulation" as const,
    externalReportingEnabled: false as const,
    hostedCheckoutConfigured: getPaymentProviderStatus().configured,
    depositConfigured: rentToOwnDepositReady(),
    insuranceBillingConfigured: rentToOwnInsuranceReady(),
  })),
  run: adminProcedure.input(z.object({ scenario: z.enum(simulationScenarios) }).strict()).mutation(({ input }) => simulateCreditReporting(input.scenario)),
});
