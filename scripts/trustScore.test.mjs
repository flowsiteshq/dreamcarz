import test from "node:test";
import assert from "node:assert/strict";
import { calculateTrustScore, validateTrustLedger } from "../shared/trustScore.ts";

const day = 86400000;
const start = Date.parse("2025-01-06T15:00:00Z");
const at = offset => new Date(start + offset * day).toISOString();
function ledger(weeks) {
  const obligations = [], payments = [];
  for (let w = 0; w < weeks; w++) {
    obligations.push({ id: `o${w}`, agreementId: "a1", amountCents: 30000, dueAt: at(w * 7), status: "active" });
    payments.push({ eventId: `e${w}`, paymentId: `p${w}`, receivedAt: at(w * 7), settledAt: at(w * 7 + 1), amountCents: 30000, allocations: [{ obligationId: `o${w}`, amountCents: 30000 }] });
  }
  return { anchorDate: "2025-01-06", timezone: "America/New_York", reconciledThrough: at(weeks * 7), complete: true, obligations, payments, reversals: [] };
}
const score = l => calculateTrustScore(l, new Date(l.reconciledThrough));
for (const [weeks, expected] of [[4, 65], [8, 70], [13, 76.25], [26, 92.5], [39, 96.25], [52, 100], [60, 100]]) {
  test(`Charles's perfect ${weeks}-week trajectory: ${expected}`, () => assert.equal(score(ledger(weeks)).score, expected));
}
test("absent history is N/A, never zero or a fabricated score", () => assert.equal(calculateTrustScore(null).score, null));
test("no due obligations is N/A", () => assert.equal(score(ledger(0)).score, null));
test("unpaid matured obligations stay in denominator and break streak", () => {
  const l = ledger(4); l.payments.pop(); const r = score(l);
  assert.equal(r.onTimePercent, 75); assert.equal(r.paidWeeks, 3); assert.equal(r.streak, 0); assert.equal(r.overdueCents, 30000); assert.equal(r.overdueDays, 7); assert.equal(r.components.standing, 3);
});
test("late receipt increases paid history, not timely amount", () => {
  const l = ledger(4); l.payments[3].receivedAt = at(22); l.payments[3].settledAt = at(23); const r = score(l);
  assert.equal(r.onTimePercent, 75); assert.equal(r.paidWeeks, 4); assert.equal(r.streak, 0); assert.equal(r.overdueCents, 0);
});
test("receipt time, not posting date, determines timeliness", () => assert.equal(score(ledger(4)).onTimePercent, 100));
test("partial reversal removes paid and on-time allocations", () => {
  const l = ledger(4); l.reversals.push({eventId:"refund1",paymentId:"p3",reversedAt:at(27),allocations:[{obligationId:"o3",amountCents:15000}]}); const r=score(l);
  assert.equal(r.onTimePercent,87.5); assert.equal(r.paidWeeks,3); assert.equal(r.overdueCents,15000); assert.equal(r.streak,0);
});
test("duplicate event identity rejects the report", () => {
  const l=ledger(4); l.payments[1].eventId=l.payments[0].eventId; assert.ok(validateTrustLedger(l,new Date(l.reconciledThrough)).includes("INVALID_OR_DUPLICATE_PAYMENT")); assert.equal(score(l).score,null);
});
test("duplicate processor payment identity rejects the report", () => {
  const l=ledger(4); l.payments[1].paymentId=l.payments[0].paymentId; assert.equal(score(l).score,null);
});
test("excess reversal and excess allocation reject the report",()=>{
  const l=ledger(1); l.reversals.push({eventId:"reversal",paymentId:"p0",reversedAt:at(2),allocations:[{obligationId:"o0", amountCents:30001}]}); assert.equal(score(l).score,null);
  const x=ledger(1); x.payments[0].allocations[0].amountCents=30001; assert.equal(score(x).score,null);
});
test("missing and disputed data freeze calculation",()=>{
  const l=ledger(1); l.complete=false; assert.equal(score(l).score,null); l.complete=true; l.obligations[0].status="disputed"; assert.equal(score(l).score,null);
});
test("future obligations and ongoing weeks do not advance paid weeks",()=>{
  const l=ledger(4); l.obligations.push({id:"future",agreementId:"a1",dueAt:at(30),amountCents:30000,status:"active"}); const r=score(l); assert.equal(r.paidWeeks,4); assert.equal(r.dueCents,120000);
  l.obligations.push({id:"current",agreementId:"a2",dueAt:at(28),amountCents:30000,status:"active"}); assert.equal(score(l).paidWeeks,4);
});
test("multiple daily obligations in one week count exactly once",()=>{
  const l=ledger(1); l.obligations.push({id:"daily",agreementId:"a2",dueAt:at(2),amountCents:100,status:"active"}); l.payments.push({eventId:"daily-event",paymentId:"daily-pay",receivedAt:at(2),settledAt:at(3),amountCents:100,allocations:[{obligationId:"daily",amountCents:100}]}); assert.equal(score(l).paidWeeks,1);
});
test("genuine pause does not add paid weeks or break streak",()=>{
  const l=ledger(4); l.obligations.splice(1,1); l.payments.splice(1,1); assert.equal(score(l).paidWeeks,3); assert.equal(score(l).streak,3);
});
test("score milestones use exact value and six-month gate",()=>{
  assert.equal(score(ledger(25)).reviewMilestones.ownershipReviewPreview,false); assert.equal(score(ledger(26)).reviewMilestones.ownershipReviewPreview,true);
});
test("stale data freezes results and disables all milestone gates",()=>{
  const l=ledger(26); const r=calculateTrustScore(l,new Date(Date.parse(l.reconciledThrough)+2*day)); assert.equal(r.score,92.5); assert.equal(r.reviewMilestones.ownershipReviewPreview,false); assert.ok(r.flags.includes("RECONCILIATION_STALE"));
});
test("overpayment cannot inflate per-obligation credit or total score",()=>{
  const l=ledger(52); l.payments[0].amountCents=60000; l.payments[0].allocations[0].amountCents=60000; assert.equal(score(l).score,100);
});
