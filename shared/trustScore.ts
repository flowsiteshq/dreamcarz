/** Dream Carz LLC programmer handoff, 2026-12-18, proposed pilot model.
 * This module calculates informational progress only; never authorizes credit.
 * All amounts are integer USD cents and all instants include an offset.
 */
export const TRUST_SCORE_VERSION = "dc-trustscore-2026-12-18-pilot-v1";
export type TrustObligation = { id: string; agreementId: string; dueAt: string; amountCents: number; status: "active" | "void" | "disputed" };
export type TrustAllocation = { obligationId: string; amountCents: number };
export type TrustPayment = { eventId: string; paymentId: string; receivedAt: string; settledAt: string; amountCents: number; allocations: TrustAllocation[] };
export type TrustReversal = { eventId: string; paymentId: string; reversedAt: string; allocations: TrustAllocation[] };
export type TrustLedger = { anchorDate: string; timezone: string; reconciledThrough: string; complete: boolean; obligations: TrustObligation[]; payments: TrustPayment[]; reversals: TrustReversal[] };
export const TRUST_SCORE_TIMEZONES = ["America/New_York", "America/Chicago"] as const;
const dayMs = 86400000;
const dayIndex = (s: string) => Date.parse(s + "T00:00:00Z") / dayMs;
export function isTrustDate(s: string) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(dayIndex(s)) && new Date(dayIndex(s) * dayMs).toISOString().slice(0, 10) === s; }
function localDay(instant: number, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(instant);
  const get = (type: string) => parts.find(part => part.type === type)?.value;
  return dayIndex(`${get("year")}-${get("month")}-${get("day")}`);
}
const dateString = (n: number) => new Date(n * dayMs).toISOString().slice(0,10);
const validMoney = (n: number) => Number.isSafeInteger(n) && n > 0 && n <= 100_000_000;
const instant = (s: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s) && isTrustDate(s.slice(0,10)) ? Date.parse(s) : NaN;

/** Reject uncertain data rather than guessing which payment or week belongs to whom. */
export function validateTrustLedger(ledger: TrustLedger, now = new Date()) {
  const errors: string[] = [];
  const obligations = new Map<string, TrustObligation>();
  const paymentIds = new Map<string, TrustPayment>();
  const eventIds = new Set<string>();
  const obligationKeys = new Set<string>();
  const paymentKeys = new Set<string>();
  const coverage = instant(ledger.reconciledThrough);
  const anchor = dayIndex(ledger.anchorDate);
  const timezoneValid = (TRUST_SCORE_TIMEZONES as readonly string[]).includes(ledger.timezone);
  if (!isTrustDate(ledger.anchorDate) || !timezoneValid || !Number.isFinite(coverage) || coverage > now.getTime() || (timezoneValid && Number.isFinite(coverage) && anchor > localDay(coverage, ledger.timezone))) errors.push("INVALID_COVERAGE_OR_ANCHOR");
  if (!ledger.complete) errors.push("INCOMPLETE_SCHEDULE_OR_RECONCILIATION");
  for (const row of ledger.obligations) {
    const due = instant(row.dueAt);
    if (!row.id || !row.agreementId || obligationKeys.has(row.id.toLowerCase()) || !validMoney(row.amountCents) || !Number.isFinite(due) || (timezoneValid && Number.isFinite(due) && localDay(due, ledger.timezone) < anchor)) errors.push("INVALID_OR_DUPLICATE_OBLIGATION");
    obligationKeys.add(row.id.toLowerCase());
    obligations.set(row.id, row);
    if (row.status === "disputed") errors.push("DISPUTED_OBLIGATION");
  }
  const allocated = new Map<string, number>();
  for (const payment of ledger.payments) {
    const received = instant(payment.receivedAt), settled = instant(payment.settledAt);
    if (!payment.eventId || !payment.paymentId || eventIds.has(payment.eventId.toLowerCase()) || paymentKeys.has(payment.paymentId.toLowerCase()) || !validMoney(payment.amountCents) || !Number.isFinite(received) || !Number.isFinite(settled) || received > settled || settled > coverage) errors.push("INVALID_OR_DUPLICATE_PAYMENT");
    eventIds.add(payment.eventId.toLowerCase()); paymentKeys.add(payment.paymentId.toLowerCase()); paymentIds.set(payment.paymentId, payment);
    let sum = 0;
    const seen = new Set<string>();
    for (const allocation of payment.allocations) {
      if (!obligations.has(allocation.obligationId) || seen.has(allocation.obligationId) || !validMoney(allocation.amountCents)) errors.push("INVALID_PAYMENT_ALLOCATION");
      seen.add(allocation.obligationId); sum += allocation.amountCents;
      allocated.set(JSON.stringify([payment.paymentId, allocation.obligationId]), allocation.amountCents);
    }
    if (sum > payment.amountCents || sum === 0) errors.push("PAYMENT_ALLOCATION_EXCEEDS_RECEIPT");
  }
  const reversed = new Map<string, number>();
  for (const reversal of ledger.reversals) {
    const payment = paymentIds.get(reversal.paymentId), at = instant(reversal.reversedAt);
    if (!reversal.eventId || eventIds.has(reversal.eventId.toLowerCase()) || !payment || !Number.isFinite(at) || at > coverage || (payment && at < instant(payment.settledAt)) || !reversal.allocations.length) errors.push("INVALID_OR_DUPLICATE_REVERSAL");
    eventIds.add(reversal.eventId.toLowerCase());
    const seen = new Set<string>();
    for (const allocation of reversal.allocations) {
      const key = JSON.stringify([reversal.paymentId, allocation.obligationId]);
      const total = (reversed.get(key) ?? 0) + allocation.amountCents;
      if (seen.has(allocation.obligationId) || !validMoney(allocation.amountCents) || total > (allocated.get(key) ?? 0)) errors.push("REVERSAL_EXCEEDS_ALLOCATION");
      seen.add(allocation.obligationId); reversed.set(key, total);
    }
  }
  return Array.from(new Set(errors));
}

export function calculateTrustScore(ledger: TrustLedger | null, now = new Date(), includePaymentDetail = false) {
  const empty = { version: TRUST_SCORE_VERSION, score: null as number | null, exact: null as { numerator: string; denominator: string } | null, band: "Building history", paidWeeks: 0, streak: 0, onTimePercent: null as number | null, overdueDays: 0, overdueCents: 0, components: { onTime: 0, consistency: 0, history: 0, standing: 0 }, dueCents: 0, onTimeCents: 0, recentWeeks: 0, history: [] as { weekStart: string; dueCents: number; paidCents: number; onTimeCents: number; completed: boolean }[], flags: [] as string[], asOf: now.toISOString(), reconciledThrough: ledger?.reconciledThrough ?? null, reviewMilestones: { eighty: false, ninety: false, twentySixPaidWeeks: false, ownershipReviewPreview: false } };
  if (!ledger) return { ...empty, flags: ["NO_RECONCILED_RENTAL_LEDGER"] };
  const flags = validateTrustLedger(ledger, now);
  if (flags.length) return { ...empty, flags };
  const coverage = instant(ledger.reconciledThrough);
  // Never punish a member for an outage or an unreconciled period. Freeze to the
  // verified coverage instant; mark stale so neither the score nor milestones
  // can be treated as current. No automated approval exists in this pilot.
  if (now.getTime() - coverage > dayMs) flags.push("RECONCILIATION_STALE");
  const anchor = dayIndex(ledger.anchorDate), today = localDay(coverage, ledger.timezone);
  const reversalTotals = new Map<string, number>();
  for (const r of ledger.reversals) for (const a of r.allocations) {
    const key = JSON.stringify([r.paymentId, a.obligationId]);
    reversalTotals.set(key, (reversalTotals.get(key) ?? 0) + a.amountCents);
  }
  const rows = new Map<string, { due: number; paid: number; onTime: number }>();
  for (const o of ledger.obligations) if (o.status === "active") rows.set(o.id, { due: instant(o.dueAt), paid: 0, onTime: 0 });
  for (const p of ledger.payments) for (const a of p.allocations) {
    const row = rows.get(a.obligationId); if (!row) continue;
    const net = a.amountCents - (reversalTotals.get(JSON.stringify([p.paymentId, a.obligationId])) ?? 0);
    row.paid += net;
    if (instant(p.receivedAt) <= row.due) row.onTime += net;
  }
  const weeks = new Map<number, { due: number; paid: number; onTime: number; futureDue: boolean }>();
  let overdueCents = 0, overdueDays = 0, oldestDue = Infinity;
  for (const o of ledger.obligations) {
    const row = rows.get(o.id); if (!row) continue;
    const dueDay = localDay(row.due, ledger.timezone), week = Math.floor((dueDay - anchor) / 7);
    const w = weeks.get(week) ?? { due: 0, paid: 0, onTime: 0, futureDue: false };
    weeks.set(week, w);
    if (row.due > coverage) { w.futureDue = true; continue; }
    const paid = Math.min(row.paid, o.amountCents), onTime = Math.min(row.onTime, o.amountCents, paid);
    w.due += o.amountCents; w.paid += paid; w.onTime += onTime;
    if (paid < o.amountCents && row.due < coverage) {
      oldestDue = Math.min(oldestDue, row.due);
      overdueCents += o.amountCents - paid; overdueDays = Math.max(overdueDays, Math.max(1, today - dueDay));
    }
  }
  const active = Array.from(weeks.entries()).filter(([, w]) => w.due > 0).sort(([a], [b]) => a - b);
  const completeWeek = ([week, w]: typeof active[number]) => anchor + (week + 1) * 7 <= today && !w.futureDue;
  const paidWeeks = active.filter(entry => completeWeek(entry) && entry[1].paid === entry[1].due).length;
  let streak = 0;
  // Pauses (weeks without due obligations) don't count or break the streak.
  // An in-progress week can break a streak once a due obligation is not on time,
  // but adds no completed week until the contractual week ends.
  for (const entry of [...active].reverse()) {
    const [, w] = entry;
    if (w.onTime !== w.due) break;
    if (completeWeek(entry)) streak++;
  }
  const recent = active.slice(-26);
  const dueCents = recent.reduce((n, [, w]) => n + w.due, 0), onTimeCents = recent.reduce((n, [, w]) => n + w.onTime, 0);
  const history = [...active].reverse().slice(0, 52).map(entry => ({ weekStart: dateString(anchor + entry[0] * 7), dueCents: entry[1].due, paidCents: entry[1].paid, onTimeCents: entry[1].onTime, completed: completeWeek(entry) }));
  // Keep the default customer response and stored score snapshots unchanged.
  const base = { ...empty, asOf: ledger.reconciledThrough, paidWeeks, streak, overdueCents, overdueDays, dueCents, onTimeCents, recentWeeks: recent.length, history, flags,
    ...(includePaymentDetail && Number.isFinite(oldestDue) ? { oldestOverdueAt: new Date(oldestDue).toISOString() } : {}) };
  if (!dueCents) return { ...base, flags: [...flags, "NO_MATURED_OBLIGATIONS"] };
  const standing = overdueDays === 0 ? 10 : overdueDays <= 3 ? 7 : overdueDays <= 7 ? 3 : 0;
  // Common denominator 52 * due: exact thresholds and floor for presentation.
  const due = BigInt(dueCents), onTime = BigInt(onTimeCents), cappedStreak = BigInt(Math.min(streak, 26)), cappedHistory = BigInt(Math.min(paidWeeks, 52));
  const denominator = due * BigInt(52);
  const numerator = BigInt(50) * onTime * BigInt(52) + BigInt(50) * cappedStreak * due + BigInt(15) * cappedHistory * due + BigInt(standing) * denominator;
  const reaches = (n: number) => numerator >= BigInt(n) * denominator;
  const score = Number(numerator * BigInt(100) / denominator) / 100;
  const band = reaches(100) ? "Elite Customer" : reaches(95) ? "Premier Customer" : reaches(90) ? "Ownership Ready — review only" : reaches(70) ? "Preferred Customer" : reaches(50) ? "Credit Builder" : "Fresh Start";
  const floor2 = (n: number) => Math.floor(n * 100) / 100;
  const current = flags.length === 0;
  return { ...base, score, exact: { numerator: numerator.toString(), denominator: denominator.toString() }, band, onTimePercent: Number(onTime * BigInt(10000) / due) / 100,
    components: { onTime: floor2(50 * onTimeCents / dueCents), consistency: floor2(25 * Number(cappedStreak) / 26), history: floor2(15 * Number(cappedHistory) / 52), standing },
    reviewMilestones: { eighty: current && reaches(80), ninety: current && reaches(90), twentySixPaidWeeks: current && paidWeeks >= 26, ownershipReviewPreview: current && reaches(90) && paidWeeks >= 26 && onTime * BigInt(10) >= due * BigInt(9) && streak >= 4 && overdueCents === 0 } };
}

export type TrustScoreResult = ReturnType<typeof calculateTrustScore>;
