import assert from "node:assert/strict";
import { test } from "node:test";
import { simulationScenarios, simulateCreditReporting } from "../shared/creditReportingSimulation.ts";

test("all eight fixture scenarios are isolated from real payments and bureau submissions", () => {
  for (const scenario of simulationScenarios) {
    const result = simulateCreditReporting(scenario);
    assert.equal(result.mode, "simulation");
    assert.equal(result.externalTransmission, false);
    assert.equal(result.realPaymentChanged, false);
    assert.equal(result.record.accountReference, "TEST-ACCOUNT-001");
    assert.equal(result.steps.at(-1).status, "blocked_pending_approval");
    assert.equal(result.record.netPaidCents, result.record.settledCents - result.record.reversedCents);
    assert.equal(result.record.remainingCents, Math.max(0, result.record.obligationCents - result.record.netPaidCents));
  }
});

test("payment scenarios distinguish settled, outstanding and reversed amounts", () => {
  assert.equal(simulateCreditReporting("on_time").record.remainingCents, 0);
  assert.equal(simulateCreditReporting("partial").record.remainingCents, 15000);
  assert.equal(simulateCreditReporting("late").record.paymentState, "late");
  assert.equal(simulateCreditReporting("unpaid").record.netPaidCents, 0);
  assert.equal(simulateCreditReporting("reversed").record.remainingCents, 25000);
});

test("simulated disputes, duplicate deliveries and outages never produce mock acceptance", () => {
  assert.equal(simulateCreditReporting("disputed").state, "held_for_review");
  assert.equal(simulateCreditReporting("duplicate").state, "duplicate_suppressed");
  assert.equal(simulateCreditReporting("provider_unavailable").state, "retry_required");
});
