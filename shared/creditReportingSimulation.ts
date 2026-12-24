/**
 * Standalone test harness. This is deliberately not Metro 2, not BureauRelay's
 * API, and never receives real customer identifiers or touches a payment ledger.
 */
export const simulationScenarios = ["on_time", "partial", "late", "unpaid", "reversed", "disputed", "duplicate", "provider_unavailable"] as const;
export type SimulationScenario = typeof simulationScenarios[number];

type Fixture = { due: number; settled: number; reversed: number; daysLate: number; disputed: boolean; duplicate: boolean; unavailable: boolean };
const fixtures: Record<SimulationScenario, Fixture> = {
  on_time: { due: 25000, settled: 25000, reversed: 0, daysLate: 0, disputed: false, duplicate: false, unavailable: false },
  partial: { due: 25000, settled: 10000, reversed: 0, daysLate: 0, disputed: false, duplicate: false, unavailable: false },
  late: { due: 25000, settled: 25000, reversed: 0, daysLate: 8, disputed: false, duplicate: false, unavailable: false },
  unpaid: { due: 25000, settled: 0, reversed: 0, daysLate: 8, disputed: false, duplicate: false, unavailable: false },
  reversed: { due: 25000, settled: 25000, reversed: 25000, daysLate: 0, disputed: false, duplicate: false, unavailable: false },
  disputed: { due: 25000, settled: 25000, reversed: 0, daysLate: 0, disputed: true, duplicate: false, unavailable: false },
  duplicate: { due: 25000, settled: 25000, reversed: 0, daysLate: 0, disputed: false, duplicate: true, unavailable: false },
  provider_unavailable: { due: 25000, settled: 25000, reversed: 0, daysLate: 0, disputed: false, duplicate: false, unavailable: true },
};

type LocalRecord = {
  accountReference: "TEST-ACCOUNT-001"; period: "2026-11"; currency: "USD";
  obligationCents: number; settledCents: number; reversedCents: number;
  netPaidCents: number; remainingCents: number; paymentState: string;
};
type MockDelivery = "mock_accepted" | "duplicate_suppressed" | "retry_required";
function createMockAdapter(unavailable: boolean) {
  const accepted = new Set<string>();
  return {
    send(record: LocalRecord): MockDelivery {
      const key = JSON.stringify([record.accountReference, record.period, record.paymentState, record.netPaidCents]);
      if (accepted.has(key)) return "duplicate_suppressed";
      if (unavailable) return "retry_required";
      accepted.add(key);
      return "mock_accepted";
    },
  };
}

export function simulateCreditReporting(scenario: SimulationScenario) {
  const f = fixtures[scenario];
  if (![f.due, f.settled, f.reversed].every(Number.isSafeInteger) || f.due <= 0 ||
      f.settled < 0 || f.reversed < 0 || f.reversed > f.settled) throw new Error("Invalid synthetic payment fixture");
  const net = f.settled - f.reversed;
  const remaining = Math.max(0, f.due - net);
  const paymentState = f.disputed ? "disputed" : f.reversed ? "reversed" : net === 0 ? "unpaid" : remaining ? "partial" : f.daysLate ? "late" : "on_time";
  const record: LocalRecord = { accountReference: "TEST-ACCOUNT-001", period: "2026-11", currency: "USD", obligationCents: f.due, settledCents: f.settled, reversedCents: f.reversed, netPaidCents: net, remainingCents: remaining, paymentState };
  const adapter = createMockAdapter(f.unavailable);
  let state: MockDelivery | "held_for_review" = f.disputed ? "held_for_review" : adapter.send(record);
  // The duplicate fixture actually exercises a repeated mock delivery.
  if (f.duplicate && state === "mock_accepted") state = adapter.send(record);
  return {
    mode: "simulation" as const,
    reportFormat: "internal_fixture_v1" as const,
    scenario,
    externalTransmission: false as const,
    realPaymentChanged: false as const,
    record,
    state,
    steps: [
      { name: "Synthetic rental obligation", status: "completed" },
      { name: "Reconcile sample settlement and reversals", status: "completed" },
      { name: "Check duplicate and disputed records", status: f.disputed ? "review" : state === "duplicate_suppressed" ? "suppressed" : "completed" },
      { name: "Local mock reporting adapter", status: state },
      { name: "External bureau submission", status: "blocked_pending_approval" },
    ],
  };
}
