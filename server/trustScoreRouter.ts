import { createHash } from "node:crypto";
import { eq, and, desc, inArray, isNull, max, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { customerProfiles, rentalApplications, trustScoreImports, trustScoreSourceRefs, userRoleAssignments, users } from "../drizzle/schema";
import { isDashboardTestAccount, paymentAttention, type PaymentAttention } from "./dashboardBalances";
import { calculateTrustScore, validateTrustLedger, TRUST_SCORE_TIMEZONES, type TrustLedger, type TrustScoreResult } from "../shared/trustScore";
import { adminProcedure, protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";

const ref = z.string().trim().min(1).max(160).regex(/^[\w.:-]+$/);
const timestamp = z.string().min(20).max(35);
const cents = z.number().int().min(1).max(100_000_000);
const allocation = z.object({ obligationId: ref, amountCents: cents }).strict();
const ledgerSchema = z.object({
  anchorDate: z.string().length(10), timezone: z.enum(TRUST_SCORE_TIMEZONES), reconciledThrough: timestamp, complete: z.boolean(),
  obligations: z.array(z.object({ id: ref, agreementId: ref, dueAt: timestamp, amountCents: cents, status: z.enum(["active", "void", "disputed"]) }).strict()).max(3000),
  payments: z.array(z.object({ eventId: ref, paymentId: ref, receivedAt: timestamp, settledAt: timestamp, amountCents: cents, allocations: z.array(allocation).min(1).max(100) }).strict()).max(3000),
  reversals: z.array(z.object({ eventId: ref, paymentId: ref, reversedAt: timestamp, allocations: z.array(allocation).min(1).max(100) }).strict()).max(3000),
}).strict();
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
async function requireDb() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "TrustScore records are temporarily unavailable." });
  return db;
}

async function getPreview(userId: number, admin = false) {
  const db = await requireDb();
  const [latest] = await db.select().from(trustScoreImports).where(eq(trustScoreImports.userId, userId)).orderBy(desc(trustScoreImports.id)).limit(1);
  const imports = await db.select({ id: trustScoreImports.id, snapshot: trustScoreImports.snapshot, createdAt: trustScoreImports.createdAt }).from(trustScoreImports).where(eq(trustScoreImports.userId, userId)).orderBy(desc(trustScoreImports.id)).limit(26);
  const ledger = latest ? ledgerSchema.parse(JSON.parse(latest.payload)) : null;
  const result = calculateTrustScore(ledger);
  // Do not expose processor references, agreement identifiers, or admin notes to the customer.
  return { mode: "informational_pilot" as const, score: result, latestId: latest?.id ?? null,
    history: imports.map(row => { const snapshot = JSON.parse(row.snapshot) as TrustScoreResult; return { id: row.id, date: row.createdAt, asOf: snapshot.asOf, score: snapshot.score, version: snapshot.version }; }),
    ownershipCredits: { status: "not_configured" as const, balanceCents: null },
    reconciliation: admin && latest ? { sourceReference: latest.sourceReference, reason: latest.reason, reviewerId: latest.reviewedByUserId, importedAt: latest.createdAt } : null };
}

export const trustScoreRouter = router({
  mine: protectedProcedure.query(({ ctx }) => getPreview(ctx.user.id)),
  paymentAttention: adminProcedure.query(async ({ ctx }) => {
    ctx.res.setHeader("Cache-Control", "private, no-store");
    const db = await requireDb();
    // Use the same latest-by-id rule as inspect. Join once per account so that
    // prior imports and multiple role assignments cannot multiply balances.
    const latest = db.select({ userId: trustScoreImports.userId, reportId: max(trustScoreImports.id).as("reportId") })
      .from(trustScoreImports).groupBy(trustScoreImports.userId).as("latestReport");
    const reports = await db.select({
      userId: users.id, name: users.name, email: users.email, payload: trustScoreImports.payload,
      profileName: customerProfiles.fullName, profileEmail: customerProfiles.email,
    }).from(latest)
      .innerJoin(trustScoreImports, eq(trustScoreImports.id, latest.reportId))
      .innerJoin(users, eq(users.id, latest.userId))
      .leftJoin(customerProfiles, eq(customerProfiles.userId, users.id))
      .leftJoin(userRoleAssignments, and(eq(userRoleAssignments.userId, users.id),
        isNull(userRoleAssignments.revokedAt), inArray(userRoleAssignments.role, ["administrator", "manager", "operations", "support"])))
      .where(and(eq(users.role, "user"), isNull(userRoleAssignments.id)));
    const asOf = new Date();
    const rows: PaymentAttention[] = [];
    for (const report of reports) {
      if (isDashboardTestAccount(report.email, report.name) || isDashboardTestAccount(report.profileEmail, report.profileName)) continue;
      const name = report.profileName?.trim() || report.name?.trim() || `Customer #${report.userId}`;
      let ledger: TrustLedger | null = null;
      try {
        const parsed = ledgerSchema.safeParse(JSON.parse(report.payload));
        if (parsed.success) ledger = parsed.data;
      } catch {
        // Keep a corrupt latest import visible for review without returning raw evidence.
      }
      rows.push(paymentAttention(report.userId, name, ledger, asOf));
    }
    const order = { overdue: 0, review: 1, current: 2 };
    rows.sort((a, b) => order[a.status] - order[b.status] ||
      (a.dueAt ?? "").localeCompare(b.dueAt ?? "") || a.userId - b.userId);
    return { asOf, rows };
  }),
  inspect: adminProcedure.input(z.object({ identifier: z.string().trim().min(1).max(320) })).query(async ({ input }) => {
    const db = await requireDb();
    const identifier = input.identifier;
    const numeric = /^\d+$/.test(identifier) ? Number(identifier) : null;
    if (numeric !== null && (!Number.isSafeInteger(numeric) || numeric <= 0 || numeric > 2147483647)) throw new TRPCError({ code: "BAD_REQUEST", message: "Enter a valid customer account ID." });
    if (numeric === null && !z.string().email().safeParse(identifier).success) throw new TRPCError({ code: "BAD_REQUEST", message: "Enter the customer's exact email or account ID." });
    const matches = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(numeric !== null ? eq(users.id, numeric) : sql`LOWER(${users.email}) = ${identifier.toLowerCase()}`).limit(2);
    if (!matches.length) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found." });
    if (matches.length !== 1) throw new TRPCError({ code: "CONFLICT", message: "Multiple accounts use that email. Look up by customer ID instead." });
    const user = matches[0];
    const [application] = await db.select({ id: rentalApplications.id, status: rentalApplications.status }).from(rentalApplications).where(and(eq(rentalApplications.userId, user.id), eq(rentalApplications.applicationType, "rent_to_own"))).limit(1);
    return { ...await getPreview(user.id, true), customer: user, application: application ?? null };
  }),
  // A privileged reconciliation import only. This is not a payment, webhook,
  // approval, or staff override of the score. The submitted report must be
  // checked against signed agreements and processor records by operations.
  reconcile: adminProcedure.input(z.object({
    userId: z.number().int().positive(), expectedLatestId: z.number().int().positive().nullable(),
    sourceReference: ref, reason: z.string().trim().min(5).max(500),
    confirmed: z.literal(true), ledger: ledgerSchema,
  }).strict()).mutation(async ({ ctx, input }) => {
    const db = await requireDb();
    const ledger: TrustLedger = input.ledger;
    const now = new Date();
    const flags = validateTrustLedger(ledger, now);
    const invalid = flags.filter(flag => !["INCOMPLETE_SCHEDULE_OR_RECONCILIATION", "DISPUTED_OBLIGATION"].includes(flag));
    if (invalid.length) throw new TRPCError({ code: "BAD_REQUEST", message: `Reconciliation rejected: ${invalid.join(", ")}.` });
    const payload = JSON.stringify(ledger);
    if (Buffer.byteLength(payload, "utf8") > 2_000_000) throw new TRPCError({ code: "BAD_REQUEST", message: "Reconciliation report is too large." });
    const snapshot = calculateTrustScore(ledger, now);
    const reportDigest = digest(payload);
    const keys = Array.from(new Set([
      ...ledger.obligations.map(item => `obligation:${item.id}`),
      ...ledger.payments.flatMap(item => [`event:${item.eventId}`, `payment:${item.paymentId}`]),
      ...ledger.reversals.map(item => `event:${item.eventId}`),
    ].map(value => digest(value.toLowerCase())))).sort();
    return db.transaction(async tx => {
      const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).for("update");
      if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found." });
      const [application] = await tx.select({ id: rentalApplications.id, status: rentalApplications.status }).from(rentalApplications).where(and(eq(rentalApplications.userId, input.userId), eq(rentalApplications.applicationType, "rent_to_own"))).limit(1);
      if (!application || application.status !== "approved") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "A reviewed, approved rent-to-own application is required before importing a rental ledger." });
      const [latest] = await tx.select({ id: trustScoreImports.id, reportDigest: trustScoreImports.reportDigest, payload: trustScoreImports.payload }).from(trustScoreImports).where(eq(trustScoreImports.userId, input.userId)).orderBy(desc(trustScoreImports.id)).limit(1);
      if (latest?.reportDigest === reportDigest) return { id: latest.id, duplicate: true };
      if ((latest?.id ?? null) !== input.expectedLatestId) throw new TRPCError({ code: "CONFLICT", message: "A newer reconciliation exists. Reload before importing." });
      if (latest) {
        const previous = ledgerSchema.parse(JSON.parse(latest.payload));
        if (Date.parse(ledger.reconciledThrough) < Date.parse(previous.reconciledThrough)) throw new TRPCError({ code: "BAD_REQUEST", message: "Reconciliation coverage cannot move backwards." });
        if (ledger.anchorDate !== previous.anchorDate || ledger.timezone !== previous.timezone) throw new TRPCError({ code: "BAD_REQUEST", message: "Account rental-week anchor and timezone cannot be changed in the pilot." });
        // Corrections are explicit: do not silently remove previously recorded
        // obligations, payments, or reversals when submitting a full report.
        const obligations = new Set(ledger.obligations.map(o => o.id));
        const payments = new Map(ledger.payments.map(p => [p.paymentId, JSON.stringify(p)]));
        const reversals = new Map(ledger.reversals.map(r => [r.eventId, JSON.stringify(r)]));
        if (previous.obligations.some(o => !obligations.has(o.id)) || previous.payments.some(p => payments.get(p.paymentId) !== JSON.stringify(p)) || previous.reversals.some(r => reversals.get(r.eventId) !== JSON.stringify(r))) throw new TRPCError({ code: "BAD_REQUEST", message: "Retain original obligations (void or dispute them), payments and reversals. Add documented corrections without silently replacing payment history." });
      }
      // Claim globally unique source keys, including against other accounts.
      // Sorted, bounded batches reduce transaction overhead and lock inversions.
      for (let offset = 0; offset < keys.length; offset += 100) {
        const batch = keys.slice(offset, offset + 100);
        await tx.insert(trustScoreSourceRefs).values(batch.map(key => ({ sourceHash: key, userId: input.userId }))).onDuplicateKeyUpdate({ set: { sourceHash: sql`sourceHash` } });
        const claimed = await tx.select({ userId: trustScoreSourceRefs.userId }).from(trustScoreSourceRefs).where(inArray(trustScoreSourceRefs.sourceHash, batch));
        if (claimed.length !== batch.length || claimed.some(row => row.userId !== input.userId)) throw new TRPCError({ code: "CONFLICT", message: "A source record is already associated with another account. Reconcile the original record before proceeding." });
      }
      const inserted = await tx.insert(trustScoreImports).values({ userId: input.userId, applicationId: application.id, reportDigest, sourceReference: input.sourceReference, reason: input.reason, payload, snapshot: JSON.stringify(snapshot), reviewedByUserId: ctx.user.id });
      return { id: Number(inserted[0].insertId), duplicate: false };
    });
  }),
});
