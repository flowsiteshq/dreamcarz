type ReturnRecord = {
  transactionType:string; status:string; conditionStatus:string; returnStatus:string;
  activeRentalStatus:string; handoffStatus:string|null; end:Date|null;
};

// Use only the authoritative schedule (including approved extensions). A requested
// date on a rent-to-own application is an estimate, not a return deadline.
export function outstandingReturn(row:ReturnRecord, now:Date) {
  if (row.transactionType !== "rental" || !["active_rental","return_pending"].includes(row.status) ||
      row.conditionStatus === "return_complete" || ["inspected","complete"].includes(row.returnStatus) ||
      row.activeRentalStatus === "ended" || row.handoffStatus === "cancelled") return null;
  if (!row.end || !Number.isFinite(+row.end)) return "unscheduled";
  const remaining = +row.end - +now;
  if (remaining < 0) return "overdue";
  return remaining < 86_400_000 ? "soon" : "active";
}

export function paymentFollowUp(
  row:{status:string; currentStep:string; paymentStatus:string}, quote:{validUntil:string}|null, now:Date
) {
  if (["completed","declined","canceled"].includes(row.status)) return null;
  if (row.paymentStatus === "failed") return "Payment failed";
  if (row.paymentStatus === "manual_review") return "Verify payment";
  if (row.paymentStatus !== "pending") return null;
  if (quote && Date.parse(quote.validUntil) <= +now) return "Quote expired";
  if (quote || row.status === "payment_pending" || row.currentStep === "payment") return "Awaiting payment";
  return null;
}

export function reviewableApplication(row:{status:string;agreementStatus:string;signed:number|null}) {
  return row.agreementStatus === "signed" && Number(row.signed) === 1 &&
    ["submitted","under_review","needs_attention"].includes(row.status);
}
