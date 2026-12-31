import { eq, inArray, sql } from "drizzle-orm";
import {
  vehicleTransactions as t, transactionSchedules as s, rentalApplications as a,
  reservationRequests as r, vehiclePassports as v, rentToOwnInsuranceCharges as insurance,
} from "../drizzle/schema";
import type { getDb } from "./db";
import { readApplicationRentalPlan } from "../shared/applicationRentalPlan";
import { readRentalSaleQuote } from "../shared/rentalCheckout";
import { outstandingReturn, paymentFollowUp, reviewableApplication } from "../shared/adminOverview";

type Account = {
  id: number; name: string | null; email: string | null; test: boolean; staff: boolean;
  converted: boolean; createdAt: Date;
  transactions: Array<{ reference: string; vehicleName: string; status: string; transactionType: string; updatedAt: Date }>;
};

export async function loadAdminOverview(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, accounts: Account[]) {
  const now = new Date();
  const people = new Map(accounts.filter(p => !p.staff && !p.test).map(p => [p.id, p]));
  const who = (id: number) => people.get(id)?.name?.trim() || people.get(id)?.email || 'Account #' + id;
  // No identity documents, payment credentials, lead notes or full applications go to the overview.
  const [transactions, applications, reservations, fleet, insuranceIssues] = await Promise.all([
    db.select({
      reference: t.reference, userId: t.userId, transactionType: t.transactionType, vehicle: t.vehicleName,
      status: t.status, currentStep: t.currentStep, pickupStatus: t.pickupStatus,
      paymentStatus: t.paymentStatus, pricingSnapshot: t.pricingSnapshot, updatedAt: t.updatedAt,
      activeRentalStatus: t.activeRentalStatus, conditionStatus: t.conditionStatus, returnStatus: t.returnStatus,
      handoffStatus: s.handoffStatus, end: s.requestedEndAt,
    }).from(t).leftJoin(s, eq(t.id, s.transactionId))
      .where(sql`${t.status} NOT IN ('canceled','declined','completed')`).orderBy(t.id),
    db.select({
      id: a.id, userId: a.userId, type: a.applicationType, status: a.status, submittedAt: a.submittedAt,
      updatedAt: a.updatedAt, reviewedAt: a.reviewedAt, agreementStatus: a.agreementStatus,
      signed: sql<number>`(${a.agreementSignedAt} IS NOT NULL AND CHAR_LENGTH(${a.agreementSignedDocumentKey}) > 0)`,
      plan: a.rentalPlanSnapshot, depositMethod: a.pickupDepositMethod,
      depositCents: a.depositAmountCents, depositReceived: a.pickupDepositReceivedAt,
    }).from(a).where(inArray(a.status, ["submitted","under_review","needs_attention","approved","declined"])),
    db.select({id:r.id, userId:r.userId, vehicle:r.vehicleName, status:r.status, submittedAt:r.createdAt})
      .from(r).where(inArray(r.status, ["submitted","under_review","change_requested"])),
    db.select({state:v.readinessStatus}).from(v),
    db.select({applicationId:insurance.applicationId, date:insurance.billingDate, status:insurance.status, cents:insurance.amountCents})
      .from(insurance).where(inArray(insurance.status, ["declined","uncertain"])),
  ]);

  const rentals = [];
  const payments = [];
  const reviews = [];
  const knownApps = new Map(applications.filter(item => people.has(item.userId)).map(item => [item.id,item]));
  const approved = new Map<number, {id:number; vehicle:string; type:string; at:Date}>();
  for (const item of transactions) {
    if (!people.has(item.userId)) continue;
    const common = { userId:item.userId, name:who(item.userId), reference:item.reference, vehicle:item.vehicle };
    const state = outstandingReturn(item, now);
    if (state) rentals.push({...common, state, end:item.end, payment:item.paymentStatus});
    const quote = readRentalSaleQuote(item.pricingSnapshot);
    const attention = paymentFollowUp(item, quote, now);
    if (attention) payments.push({...common, status:attention, at:item.updatedAt,
      cents:attention === "Awaiting payment" && quote ? quote.totalDueNowCents : null});
    if (["manual_review","verification_pending","eligibility_review"].includes(item.status) && !attention) {
      reviews.push({...common, status:item.status, at:item.updatedAt});
    }
  }
  const requests = [];
  const pickup = [];
  for (const item of knownApps.values()) {
    const vehicle = readApplicationRentalPlan(item.plan)?.vehicleName || "";
    if (item.status === "approved") {
      const at = item.reviewedAt ?? item.updatedAt;
      if ((approved.get(item.userId)?.at.getTime() ?? -1) < at.getTime())
        approved.set(item.userId,{id:item.id, vehicle, type:item.type, at});
    }
    const summary = {id:item.id, userId:item.userId, name:who(item.userId), type:item.type, status:item.status,
      vehicle, at:item.submittedAt ?? item.updatedAt, review:reviewableApplication(item)};
    requests.push(summary);
    if (item.type === "rent_to_own" && item.depositMethod && !item.depositReceived && item.depositCents &&
        ["submitted","under_review","approved"].includes(item.status)) {
      pickup.push({...summary, cents:item.depositCents});
    }
  }
  const issues = insuranceIssues.flatMap(charge => {
    const app = knownApps.get(charge.applicationId);
    return app ? [{...charge, userId:app.userId, name:who(app.userId)}] : [];
  });
  const bookings = reservations.filter(b=>people.has(b.userId)).map(b=>({...b,name:who(b.userId)}));
  const accountsByDate = [...people.values()].sort((l,r)=>+r.createdAt - +l.createdAt || r.id-l.id);
  const profiles = accountsByDate.map(account=>{
    const approval=approved.get(account.id);
    const transaction=account.transactions[0];
    const useApproval=approval && (!transaction || approval.at > transaction.updatedAt);
    return {
      userId:account.id, name:who(account.id), joined:account.createdAt, customer:account.converted || !!approval,
      directory:account.converted && !useApproval, applicationId:useApproval ? approval.id : undefined, reference:transaction?.reference,
      vehicle:useApproval ? approval.vehicle : transaction?.vehicleName,
      type:useApproval ? approval.type : transaction?.transactionType,
      status:useApproval ? "approved" : transaction?.status ?? (account.converted ? "converted" : "registered"),
    };
  });
  const count = (...states:string[]) => fleet.filter(p=>states.includes(p.state)).length;
  return {
    asOf:now, recent:profiles.filter(p=>p.customer).slice(0,50),
    newCount:profiles.filter(p=>+p.joined >= +now - 7*86400000 && p.joined <= now).length,
    signups:profiles.filter(p=>+p.joined >= +now - 7*86400000 && p.joined <= now),
    requests:requests.sort((l,r)=>+r.at-+l.at), bookings, reviews, rentals, pickup, payments, issues,
    fleet:{total:fleet.length,available:count("available"),reserved:count("reserved"),active:count("active_rental"),
      service:count("inspection_due","maintenance_due","out_of_service")},
  };
}
