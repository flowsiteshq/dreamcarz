import { calculateTrustScore, type TrustLedger } from "../shared/trustScore";

export type PaymentAttention = {
  userId: number;
  name: string;
  overdueCents: number;
  dueAt: string | null;
  reconciledThrough: string | null;
  status: "overdue" | "current" | "review";
  timezone: string | null;
  overdueDays: number;
  stale: boolean;
};

// Match the account directory's smoke-test exclusions for both account and profile.
export function isDashboardTestAccount(email: string | null, name: string | null) {
  return /@example\.(test|invalid)$/i.test(email?.trim() ?? "") ||
    /^DreamCarz Auth Smoke Test$/i.test(name?.trim() ?? "");
}

/** The last reconciled report is the only evidence of an unpaid installment.
 * Never turn a stale, incomplete or disputed report into a current demand. */
export function paymentAttention(userId: number, name: string, ledger: TrustLedger | null, asOf: Date): PaymentAttention {
  const score = calculateTrustScore(ledger, asOf, true);
  const coverage = Date.parse(ledger?.reconciledThrough ?? "");
  const stale = score.flags.includes("RECONCILIATION_STALE");
  const row: PaymentAttention = {
    userId, name, status: "review", stale,
    timezone: ledger?.timezone ?? null,
    reconciledThrough: ledger && Number.isFinite(coverage) && coverage <= asOf.getTime() &&
      !score.flags.includes("INVALID_COVERAGE_OR_ANCHOR") ? ledger.reconciledThrough : null,
    overdueCents: 0, overdueDays: 0, dueAt: null,
  };
  if (!ledger || score.flags.length || !row.reconciledThrough || stale) return row;
  if (!score.overdueCents) return { ...row, status: "current" };
  if (!("oldestOverdueAt" in score) || typeof score.oldestOverdueAt !== "string") return row;
  return { ...row, status: "overdue", overdueCents: score.overdueCents,
    overdueDays: score.overdueDays, dueAt: score.oldestOverdueAt };
}
