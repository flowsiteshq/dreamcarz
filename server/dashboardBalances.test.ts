import assert from "node:assert/strict";
import { it } from "vitest";
import { calculateTrustScore, type TrustLedger } from "../shared/trustScore";
import { isDashboardTestAccount, paymentAttention } from "./dashboardBalances";

const asOf = new Date("2026-12-31T15:00:00Z");
const through = "2026-12-31T14:00:00Z";
const earlier = "2026-12-30T20:00:00-05:00";
const obligation = (id: string, dueAt: string) => ({
  id, agreementId: "contract", dueAt, amountCents: 15000, status: "active" as const,
});
function fixture(): TrustLedger {
  return {
    anchorDate: "2026-12-01", complete: true, timezone: "America/New_York", reconciledThrough: through,
    obligations: [
      obligation("later", "2026-12-31T09:00:00Z"), obligation("earlier", earlier),
      obligation("at-cutoff", through), obligation("future", "2027-01-01T10:00:00Z"),
      { ...obligation("voided", "2026-12-01T11:00:00Z"), status: "void" },
    ],
    payments: [{
      eventId: "evt1", paymentId: "p1", receivedAt: "2026-12-30T12:00:00Z",
      settledAt: "2026-12-30T13:00:00Z", amountCents: 22000,
      allocations: [{ obligationId: "earlier", amountCents: 15000 }, { obligationId: "later", amountCents: 7000 }],
    }],
    reversals: [{
      eventId: "evt2", paymentId: "p1", reversedAt: "2026-12-31T08:00:00Z",
      allocations: [{ obligationId: "earlier", amountCents: 2500 }],
    }],
  };
}
const summary = (ledger: TrustLedger | null, now = asOf) => paymentAttention(42, "Driver", ledger, now);

it("uses the oldest still-unpaid instant, partial settlements, reversals and local days", () => {
  assert.deepEqual(summary(fixture()), {
    userId: 42, name: "Driver", overdueCents: 10500, overdueDays: 1, status: "overdue",
    dueAt: "2026-12-31T01:00:00.000Z", reconciledThrough: through, timezone: "America/New_York", stale: false,
  });
});

it("moves the oldest date forward after settlement and excludes future or void installments", () => {
  const ledger = fixture();
  ledger.reversals = [];
  assert.equal(summary(ledger).dueAt, "2026-12-31T09:00:00.000Z");
  assert.equal(summary(ledger).overdueCents, 8000);
  ledger.payments[0].amountCents = 30000;
  ledger.payments[0].allocations[1].amountCents = 15000;
  assert.equal(summary(ledger).status, "current");
  assert.equal(summary(ledger).dueAt, null);
  assert.equal(summary(ledger).overdueCents, 0);
});

it("keeps stale, missing, disputed, invalid and incomplete reports out of overdue counts", () => {
  const disputed = fixture();
  disputed.obligations[0].status = "disputed";
  const invalid = fixture();
  invalid.reversals[0].allocations[0].amountCents = 16000;
  for (const entry of [summary(null), summary(disputed), summary(invalid), summary({ ...fixture(), complete: false }),
    summary(fixture(), new Date("2027-01-01T14:00:01Z")), summary(fixture(), new Date("2026-12-31T13:00:00Z"))]) {
    assert.equal(entry.status, "review");
    assert.equal(entry.dueAt, null);
    assert.equal(entry.overdueCents, 0);
  }
  assert.equal(summary(fixture(), new Date("2027-01-01T14:00:01Z")).stale, true);
  assert.equal(summary(fixture(), new Date("2027-01-01T14:00:00Z")).status, "overdue");
});

it("keeps dashboard-only details out of the original score result", () => {
  const score = calculateTrustScore(fixture(), asOf);
  assert.equal("oldestOverdueAt" in score, false);
  assert.equal(score.overdueCents, summary(fixture()).overdueCents);
});

it("excludes recognized test accounts without rejecting ordinary customers", () => {
  assert.equal(isDashboardTestAccount("fake@example.test", null), true);
  assert.equal(isDashboardTestAccount("fake@EXAMPLE.INVALID", null), true);
  assert.equal(isDashboardTestAccount(null, "DreamCarz Auth Smoke Test"), true);
  assert.equal(isDashboardTestAccount(null, "Driver"), false);
});
