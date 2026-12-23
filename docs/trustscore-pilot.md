# DreamCarz TrustScore pilot

Implements the scoring specification in Dream Carz LLC's December 18, 2026 programmer handoff. This is an authenticated informational pilot, not an underwriting or credit reporting service. The production payment stack currently records checkout authorizations, deposits, insurance, tickets and general wallet records, but does not provide a complete account-anchored weekly base-rental schedule and matching settled payment allocations. Do not use those other transactions as TrustScore inputs.

## Data intake and controls

Operations → Customers → TrustScore reconciliation is restricted to administrators. Look up the customer's exact email or numeric account ID, then upload a complete reconciled JSON report. An approved rent-to-own application and an explicit manual reconciliation attestation are required. The report must come from actual signed rental schedules and settlement/refund records. The import is not a gateway verification or a charge. An incomplete or disputed report pauses calculation; stale reports freeze the score at the last reconciled timestamp and disable review markers. Do not import example or synthetic records into production.

Report format (all amounts in USD integer cents; timestamps ISO 8601 with explicit offset):

* `anchorDate`: actual account rental-week anchor, YYYY-MM-DD, stable across vehicle changes.
* `timezone`: `America/New_York` or `America/Chicago` based on the contractual timezone.
* `reconciledThrough`: instant through which the complete contractual schedule and processor payment history have been reconciled.
* `complete`: true only after full reconciliation, false for an incomplete ledger.
* `obligations`: all base-rental obligations, including unpaid, voided and disputed rows. Each has `id`, `agreementId`, `dueAt`, `amountCents`, `status` (`active`, `void`, `disputed`). Stable global IDs; no personal identifiers.
* `payments`: settled payments with unique `eventId`, `paymentId`, `receivedAt`, `settledAt`, `amountCents`, and `allocations` (each `obligationId`, `amountCents`). IDs must be stable and processor/source namespaced. Only allocable verified rental amounts belong in the report.
* `reversals`: settled returns/refunds, with unique `eventId`, original `paymentId`, `reversedAt`, and `allocations` (`obligationId`, `amountCents` specifying what was reversed).

Retain rows and references across reports. Mark an incorrect obligation void or disputed and add the corrected obligation; retain payment and reversal evidence and make corrections via documented compensating entries. Original import payloads, reviewer IDs, reasons, timestamps, and exact computed snapshots remain immutable. Account-scoped customer output excludes provider IDs and review notes. No points editing, customer write endpoint, SSN, card data, bureau scores, demographic data, wallet/DCP, or approval actions are included.

## Formula

* 50 × the proportion of matured scheduled amount paid on time in the most recent 26 active rental weeks; unpaid amounts remain in the denominator.
* 25 × min(consecutive completed fully on-time weeks, 26) / 26.
* 15 × min(completed fully paid weeks, 52) / 52.
* 10/7/3/0 standing points for current/1–3/4–7/>7 days overdue.

Completed weeks are anchored seven-day local-calendar periods. Genuine pauses without due obligations are skipped and do not add paid weeks. A late payment can advance completed paid history, but not the timely amount/streak. Partial reversals remove affected allocations. The calculation caps each obligation and represents the total as an exact rational value, displaying a value floored to two decimals. Numeric 80/90 and 26-week milestones are staff preview markers only. No automated review or vehicle release. A score of 100 requires at least 52 completed paid weeks.

Customer: `/dashboard/payments` (also linked from main dashboard). Admin: `/dashboard/operations` → Customers. Unit tests: `node --test scripts/trustScore.test.mjs` (Node 22.18+ with native TypeScript stripping or Node 24). The Railway pre-deployment script creates only two new tables; no historical payment rows are modified.

## Remaining production enablement

Build and validate a signed payment-event ingestion and allocation adapter with the actual recurring rental billing service and a complete contractual schedule source. Automate recurring reconciliations, refresh snapshots after payment events and due-date aging; do not infer missing obligations, shift dates or penalize provider outages. Obtain explicit owner/compliance approval and back-test the proposed scoring/ownership model before any decisioning. Implement a separate agreement-specific ownership-credit ledger; no credits are issued in this pilot. Credit bureau reporting, enrollment and dispute-handling require their own provider integration and approval. The current snapshots are created when an administrator reconciles an account, and the read endpoints automatically recalculate a preview from the latest reconciliation.
