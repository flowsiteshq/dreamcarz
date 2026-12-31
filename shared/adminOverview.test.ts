import { describe, expect, it } from "vitest";
import { outstandingReturn, paymentFollowUp, reviewableApplication } from "./adminOverview";

const now = new Date("2026-12-31T18:00:00Z");
const rental = {
  transactionType: "rental", status: "active_rental", activeRentalStatus: "active",
  conditionStatus: "pickup_complete", returnStatus: "pending", handoffStatus: "completed",
  end: new Date(+now - 1),
};

describe("Dashboard vehicle returns", () => {
  it("separates late, next 24 hours and later returns, including an extended schedule", () => {
    const due = (offset: number) => outstandingReturn({ ...rental, end: new Date(+now + offset) }, now);
    expect(due(-1)).toBe("overdue");
    expect(due(0)).toBe("soon");
    expect(due(86_399_999)).toBe("soon");
    expect(due(86_400_000)).toBe("active");
    expect(outstandingReturn({ ...rental, status: "return_pending" }, now)).toBe("overdue");
  });

  it("keeps missing or invalid dates out of overdue counts", () => {
    for (const end of [null, new Date(NaN)]) {
      expect(outstandingReturn({ ...rental, end }, now)).toBe("unscheduled");
    }
  });

  it("excludes bookings, purchases, cancelled handoffs and cars already returned", () => {
    for (const change of [
      { transactionType: "purchase" }, { status: "ready_for_pickup" }, { status: "canceled" },
      { status: "settlement_pending" }, { status: "completed" }, { handoffStatus: "cancelled" },
      { status: "return_pending", conditionStatus: "return_complete" },
      { returnStatus: "inspected" }, { returnStatus: "complete" }, { activeRentalStatus: "ended" },
    ]) {
      expect(outstandingReturn({ ...rental, ...change }, now)).toBeNull();
    }
  });
});

describe("Dashboard follow-up", () => {
  const draft = { status: "initiated", currentStep: "vehicle", paymentStatus: "pending" };
  const quote = { validUntil: new Date(+now + 60_000).toISOString() };

  it("does not count an unfinished draft as money due", () => {
    expect(paymentFollowUp(draft, null, now)).toBeNull();
    expect(paymentFollowUp({ ...draft, currentStep: "payment" }, null, now)).toBe("Awaiting payment");
    expect(paymentFollowUp({ ...draft, status: "payment_pending" }, null, now)).toBe("Awaiting payment");
    expect(paymentFollowUp(draft, quote, now)).toBe("Awaiting payment");
    expect(paymentFollowUp(draft, { validUntil: now.toISOString() }, now)).toBe("Quote expired");
  });

  it("prioritizes failed and unverified payments and ignores closed transactions", () => {
    expect(paymentFollowUp({ ...draft, paymentStatus: "failed" }, quote, now)).toBe("Payment failed");
    expect(paymentFollowUp({ ...draft, paymentStatus: "manual_review" }, quote, now)).toBe("Verify payment");
    for (const status of ["completed", "declined", "canceled"]) {
      expect(paymentFollowUp({ ...draft, status, paymentStatus: "failed" }, quote, now)).toBeNull();
    }
    for (const paymentStatus of ["paid", "authorized", "refunded", "not_required"]) {
      expect(paymentFollowUp({ ...draft, paymentStatus }, quote, now)).toBeNull();
    }
  });

  it("matches signed applications eligible for review, including required document evidence", () => {
    const app = { status: "submitted", agreementStatus: "signed", signed: 1 };
    for (const status of ["submitted", "under_review", "needs_attention"]) {
      expect(reviewableApplication({ ...app, status })).toBe(true);
    }
    for (const status of ["in_progress", "approved", "declined"]) {
      expect(reviewableApplication({ ...app, status })).toBe(false);
    }
    expect(reviewableApplication({ ...app, agreementStatus: "awaiting_signature" })).toBe(false);
    expect(reviewableApplication({ ...app, signed: 0 })).toBe(false);
    expect(reviewableApplication({ ...app, signed: null })).toBe(false);
  });
});
