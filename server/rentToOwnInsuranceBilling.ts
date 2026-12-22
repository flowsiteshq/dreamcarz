import { and, eq, lt, inArray, or } from "drizzle-orm";
import { getDb } from "./db";
import { rentalApplications, rentToOwnInsuranceCharges } from "../drizzle/schema";
import { DAILY_INSURANCE_CENTS, eligibleInsuranceDay, insuranceOrderId } from "../shared/rentToOwnBilling";
import { getPaymentProviderStatus, postGateway } from "./paymentProvider";

function billingKey() {
  return process.env.COCARD_RTO_INSURANCE_SECURITY_KEY ||
    (process.env.COCARD_RTO_USE_EXISTING_KEY === "true" ? process.env.COCARD_QUERY_SECURITY_KEY : undefined);
}

export function rentToOwnInsuranceReady() {
  return process.env.COCARD_RTO_INSURANCE_ENABLED === "true" &&
    Boolean(billingKey()) && getPaymentProviderStatus().configured;
}

export async function chargeInsuranceDay(input: { applicationId: number; billingDate: string; vaultId: string; initialTransactionId: string }) {
  const key = billingKey();
  if (!key || !rentToOwnInsuranceReady()) return { status: "uncertain" as const, gatewayTransactionId: null };
  const result = await postGateway({
    security_key: key,
    type: "sale",
    amount: "25.00",
    currency: "USD",
    customer_vault_id: input.vaultId,
    initiated_by: "merchant",
    stored_credential_indicator: "used",
    initial_transaction_id: input.initialTransactionId,
    orderid: insuranceOrderId(input.applicationId, input.billingDate),
    order_description: "DreamCarz daily confirmed insurance coverage",
  });
  const gatewayTransactionId = result?.transactionid?.slice(0, 160) || null;
  if (result?.response === "1" && gatewayTransactionId) return { status: "paid" as const, gatewayTransactionId };
  if (result?.response === "2") return { status: "declined" as const, gatewayTransactionId };
  return { status: "uncertain" as const, gatewayTransactionId };
}

let running = false;
let scheduled = false;

/** No back-billing or automatic retries. Unique day ledger is claimed before any gateway call. */
export async function runRentToOwnInsuranceBilling(now = new Date()) {
  if (running || !rentToOwnInsuranceReady()) return;
  running = true;
  try {
    const db = await getDb();
    if (!db) return;
    const rows = await db.select().from(rentalApplications).where(and(eq(rentalApplications.applicationType, "rent_to_own"), eq(rentalApplications.insuranceBillingStatus, "active")));
    for (const row of rows) {
      const date = eligibleInsuranceDay(row, now);
      if (!date) continue;
      const unresolved = await db.select({ id: rentToOwnInsuranceCharges.id }).from(rentToOwnInsuranceCharges).where(and(eq(rentToOwnInsuranceCharges.applicationId, row.id), or(inArray(rentToOwnInsuranceCharges.status, ["declined", "uncertain"]), and(eq(rentToOwnInsuranceCharges.status, "processing"), lt(rentToOwnInsuranceCharges.billingDate, date))))).limit(1);
      if (unresolved.length) {
        await db.update(rentalApplications).set({ insuranceBillingStatus: "manual_review" }).where(and(eq(rentalApplications.id, row.id), eq(rentalApplications.insuranceBillingStatus, "active")));
        continue;
      }
      try {
        // An insert collision or a prior interrupted attempt must never re-charge.
        await db.insert(rentToOwnInsuranceCharges).values({ applicationId: row.id, billingDate: date, amountCents: DAILY_INSURANCE_CENTS, status: "processing" });
      } catch { continue; }
      const current = (await db.select().from(rentalApplications).where(eq(rentalApplications.id, row.id)).limit(1))[0];
      const dayKey = and(eq(rentToOwnInsuranceCharges.applicationId, row.id), eq(rentToOwnInsuranceCharges.billingDate, date));
      if (!current || eligibleInsuranceDay(current, new Date()) !== date || !current.insuranceVaultId || !current.depositGatewayTransactionId) {
        await db.update(rentToOwnInsuranceCharges).set({ status: "skipped" }).where(dayKey);
        continue;
      }
      const outcome = await chargeInsuranceDay({ applicationId: row.id, billingDate: date, vaultId: current.insuranceVaultId, initialTransactionId: current.depositGatewayTransactionId });
      await db.update(rentToOwnInsuranceCharges).set(outcome).where(dayKey);
      if (outcome.status !== "paid") {
        // Do not automatically retry or keep charging after a declined/unknown outcome.
        await db.update(rentalApplications).set({ insuranceBillingStatus: "manual_review" }).where(and(eq(rentalApplications.id, row.id), eq(rentalApplications.insuranceBillingStatus, "active")));
      }
    }
  } catch {
    console.error("[RTO insurance billing] Worker stopped; inspect protected billing ledger before retry.");
  } finally { running = false; }
}

export function startRentToOwnInsuranceWorker() {
  if (scheduled || !rentToOwnInsuranceReady()) return;
  scheduled = true;
  setInterval(() => void runRentToOwnInsuranceBilling(), 5 * 60_000).unref();
  void runRentToOwnInsuranceBilling();
}
