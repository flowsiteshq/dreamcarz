import {eligiblePickupVehicle,pickupMethods,pickupLabels,type PickupMethod,pickupReference,methodLabel} from "@shared/pickupPayments";
import { rentalDepositForPlan, rentalQuoteSku, readRentalSaleQuote, readRentalEstimate } from "@shared/rentalCheckout";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type QuoteLineDraft = {
  lineType: "base_rental" | "membership_discount" | "tax" | "fee" | "protection" | "deposit_authorization" | "credit" | "purchase_price" | "trade_in_credit" | "down_payment" | "other";
  label: string;
  amount: string;
  isConditional: boolean;
};

const blankQuoteLine: QuoteLineDraft = { lineType: "other", label: "", amount: "", isConditional: false };

function formattedCurrency(cents?: number | null) {
  return typeof cents === "number" ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100) : "Not calculated";
}

export function TransactionQuoteManager({ detail }: { detail: any }) {
  const t = detail.transaction;
  if (t.transactionType === "rental" && pickupMethods.some(m=>t.paymentProvider==="manual_"+m)) {
    const agreement = detail.agreements?.[0];
    const ready = t.paymentStatus === "paid" && t.currentStep === "agreement" &&
      t.agreementStatus === "awaiting_signature" && agreement?.status === "awaiting_signature" && agreement.contentSnapshot;
    return <section className="mt-5 space-y-2 border border-[#ded8cf] bg-white p-4 text-xs leading-5">
      <h3 className="font-semibold">{methodLabel(t.paymentProvider.slice(7))} payment and agreement · {t.reference}</h3>
      <p>{t.contactName} · {detail.customerEmail} · {t.vehicleName}</p>
      <p>{methodLabel(t.paymentProvider.slice(7))} {t.paymentStatus} · Agreement {t.agreementStatus.replaceAll("_", " ")} · {agreement?.version}</p>
      {agreement?.contentSnapshot && <details>
        <summary className="cursor-pointer font-semibold">View agreement summary</summary>
        <pre className="mt-2 whitespace-pre-wrap break-words font-sans">{agreement.contentSnapshot.slice(0, 1200)}</pre>
      </details>}
      {ready && <a className="block font-semibold underline" href={"/dashboard/transactions?ref=" + encodeURIComponent(t.reference)}>Customer signing link</a>}
    </section>;
  }
  const estimate = t.transactionType === "rental" && readRentalEstimate(t.pricingSnapshot);
  if (estimate && t.currentStep === "pricing" && t.paymentStatus === "pending" && !detail.quotes?.length &&
      estimate.refundableDepositCents !== rentalDepositForPlan(estimate.planId)) {
    return <p role="status" className="mt-4 text-sm font-medium text-amber-800">The saved deposit has changed. Ask the renter to save their mileage choice again, then refresh this transaction before issuing a quote or recording a payment.</p>;
  }
  const canRecord = estimate && t.currentStep === "pricing" && t.paymentStatus === "pending" &&
    ["manual_review", "payment_pending"].includes(t.status) && t.agreementStatus === "draft" &&
    !detail.quotes?.length && !detail.agreements?.length && !t.cocardCheckoutAttemptToken && !t.paymentProviderTransactionId &&
    detail.schedule?.pickupMethod === "pickup" && /\bLanham\b/i.test(detail.schedule?.pickupLocation ?? "");
  // A fresh draft prevents a previous estimate's amount from surviving a refetch.
  return <>
    {canRecord && <CashRental key={JSON.stringify([t.reference, t.pricingSnapshot, detail.schedule, t.contactName, t.contactEmail, t.insuranceStatus])} detail={detail} estimate={estimate} />}
    {!(estimate && estimate.pickupMethod) && <QuoteDraft key={JSON.stringify([t.reference, t.pricingSnapshot])} detail={detail} />}
  </>;
}

const cashFields = [
  ["dailyRateCents", "Daily rental rate"],
  ["waiverDailyCents", "Collision waiver per day"],
  ["taxCents", "Total tax"],
  ["depositReceivedCents", "Deposit received"],
  ["totalPaidCents", "Total received"],
] as const;
type DepositTreatment = "review" | "credit";

function cashCents(value: string) {
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) return NaN;
  const [dollars, cents = ""] = value.split(".");
  return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
}

function CashRental({ detail, estimate }: { detail: any; estimate: NonNullable<ReturnType<typeof readRentalEstimate>> }) {
  const t = detail.transaction;
  const s = detail.schedule;
  const utils = trpc.useUtils();
  const [method,setMethod]=useState<PickupMethod>(estimate.pickupMethod??"cash");
  const [receipt,setReceipt]=useState("");
  const eligible=eligiblePickupVehicle(t.vehicleId);
  const [values, setValues] = useState({ dailyRateCents: "", waiverDailyCents: "", taxCents: "", depositReceivedCents: "", totalPaidCents: "" });
  const [treatment, setTreatment] = useState<DepositTreatment | "">("");
  const [confirmed, setConfirmed] = useState(false);
  const record = trpc.operations.recordManualCashRentalPayment.useMutation({
    onSuccess: () => Promise.all([
      utils.operations.transactionDetail.invalidate({ reference: t.reference }),
      utils.operations.transactionConsole.invalidate(),
    ]).then(() => undefined),
  });
  const start = new Date(s?.requestedStartAt ?? NaN);
  const end = new Date(s?.requestedEndAt ?? NaN);
  const location = s?.pickupMethod === "pickup" ? s.pickupLocation : s?.pickupMethod === "delivery" ? s.deliveryAddress : null;
  if (!(start < end) || !location) return <p className="mt-4 text-xs">A complete rental schedule is required to record a pickup payment.</p>;
  const startAt = start.toISOString(), endAt = end.toISOString();
  let insurer = "";
  try {
    const saved = JSON.parse(t.insuranceDetails ?? "{}");
    if (typeof saved?.insurer === "string") insurer = saved.insurer;
  } catch { /* Leave missing insurance information unconfirmed. */ }
  const [dailyRateCents, waiverDailyCents, taxCents, depositReceivedCents, totalPaidCents] = cashFields.map(([key]) => cashCents(values[key]));
  const total = (dailyRateCents + waiverDailyCents) * estimate.days + taxCents + depositReceivedCents;
  const difference = depositReceivedCents - estimate.refundableDepositCents;
  const depositTreatment = difference === 0 ? "exact" : treatment;
  const valid = (!eligible || !!pickupReference(receipt)) && dailyRateCents > 0 && waiverDailyCents > 0 && total === totalPaidCents && difference >= 0 && !!depositTreatment;
  const submit = () => {
    if (!valid || !confirmed || !depositTreatment || record.isPending || record.isSuccess) return;
    record.mutate({ method,receipt:eligible?receipt:undefined,reference: t.reference, expectedSnapshot: t.pricingSnapshot, startAt, endAt, dailyRateCents,
      waiverDailyCents, taxCents, depositReceivedCents, totalPaidCents, depositTreatment, confirmed: true });
  };
  return <details className="mt-5 border border-[#ded8cf] bg-white p-4 text-xs leading-5 text-black">
    <summary className="cursor-pointer text-sm font-bold">Pickup payment and agreement</summary>
    {eligible && <div className="my-3 space-y-2">
      <label className="block">Rental and deposit received via
        <select className="block border p-2" value={method} disabled={!!estimate.pickupMethod||record.isPending} onChange={e=>{setMethod(e.target.value as PickupMethod);setReceipt("");setConfirmed(false)}}>
          {pickupMethods.map(m=><option key={m} value={m}>{pickupLabels[m]}</option>)}
        </select>
      </label>
      <label className="block">Verified receipt reference (5–64 letters, digits, hyphens or underscores)
        <input className="block border p-2" maxLength={64} value={receipt} onChange={e=>{setReceipt(e.target.value);setConfirmed(false)}}/>
      </label>
      Verify the business account or cash drawer before recording funds.
    </div>}
    <div className="mt-3 space-y-1">
      <p className="font-semibold">{t.contactName} · {t.vehicleName} · {t.reference}</p>
      <p>Rental contact {t.contactEmail} · Portal account {detail.customerEmail}</p>
      <p>{startAt} to {endAt} (UTC) · {s.pickupMethod} · {location}</p>
      <p>{estimate.planLabel} · {estimate.days} days · Estimated {formattedCurrency(estimate.dailyRateCents)}/day · Base {formattedCurrency(estimate.chartTotalCents)}</p>
      <p>Estimated deposit {formattedCurrency(estimate.refundableDepositCents)}</p>
      <p>Insurer on file {insurer || "unspecified"} · Insurance {t.insuranceStatus} · Payment {t.paymentStatus} · Agreement {t.agreementStatus}</p>
    </div>
    <fieldset className="mt-4 space-y-3" disabled={record.isPending || record.isSuccess}>
      <legend className="font-semibold">Enter the amounts already received in USD</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cashFields.map(([key, label]) => <label key={key}>{label}
          <input className="block w-full border border-gray-300 bg-white p-2 text-sm" inputMode="decimal" autoComplete="off" required
            value={values[key]} onChange={event => {
              setValues({ ...values, [key]: event.target.value });
              if (key === "depositReceivedCents") setTreatment("");
              setConfirmed(false);
            }}/>
        </label>)}
      </div>
      {Number.isFinite(total) && <p className="font-bold">Itemized total {formattedCurrency(total)} {Number.isFinite(totalPaidCents) && total !== totalPaidCents && "· Check the payment total"}</p>}
      {Number.isFinite(dailyRateCents) && dailyRateCents !== estimate.dailyRateCents && <p className="text-amber-800">The entered rate differs from the saved daily estimate.</p>}
      {difference < 0 && <p className="text-red-700">The deposit received falls below the saved deposit.</p>}
      {difference > 0 && <label className="block">How should the {formattedCurrency(difference)} deposit difference be recorded?
        <select required className="block w-full border border-gray-300 bg-white p-2" value={treatment} onChange={event => {
          setTreatment(event.target.value as DepositTreatment | "");
          setConfirmed(false);
        }}>
          <option value="">Select how to record the difference</option>
          <option value="review">Record the deposit received and flag the difference for staff review</option>
          <option value="credit">Use the estimated deposit and credit the excess to the customer</option>
        </select>
      </label>}
      <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={confirmed} disabled={!valid} onChange={event => setConfirmed(event.target.checked)}/>
        I confirm the funds received via {pickupLabels[method]}, the itemized rates, any deposit difference and staff approval of the DreamCarz insurance arrangement for signing.
      </label>
      <p>This prepares the agreement for the renter’s signature. No card charge, card hold or vehicle release will occur.</p>
      <button type="button" className="bg-black px-4 py-2 font-semibold text-white disabled:opacity-50" disabled={!confirmed || !valid} onClick={submit}>
        {record.isPending ? "Recording payment…" : "Record payment and prepare agreement"}
      </button>
      {record.error && <p role="alert" className="text-red-700">{record.error.message}</p>}
      {record.isSuccess && <p role="status">Payment recorded. Refresh to view the agreement.</p>}
    </fieldset>
  </details>;
}

function QuoteDraft({ detail }: { detail: any }) {
  const utils = trpc.useUtils();
  const rental = detail.transaction.transactionType === "rental";
  const [confirmed, setConfirmed] = useState(false);
  const [lines, setLines] = useState<QuoteLineDraft[]>(() => {
    const e = rental && readRentalEstimate(detail.transaction.pricingSnapshot);
    if (e) return [
      { lineType:"base_rental", label:"Rental · "+e.planLabel, amount:e.chartTotalCents == null ? "" : String(e.chartTotalCents/100), isConditional:false },
      { lineType:"deposit_authorization", label:"Refundable deposit (separate authorization)", amount:String(e.refundableDepositCents/100), isConditional:true },
    ];
    return [blankQuoteLine];
  });
  const [sku, setSku] = useState(rental ? rentalQuoteSku(detail.transaction.reference, Math.max(0,...(detail.quotes??[]).map((q:any)=>q.version))+1) : detail.transaction.cocardProductSku || "");
  const [validUntil, setValidUntil] = useState("");
  const [formError, setFormError] = useState("");
  const createQuote = trpc.operations.createTransactionQuote.useMutation({
    onSuccess: () => {
      utils.operations.transactionDetail.invalidate({ reference: detail.transaction.reference });
      setLines([blankQuoteLine]);
      setFormError("");
    },
  });
  const quotes = detail.quotes ?? [];
  if (rental ? detail.transaction.currentStep !== "pricing" : !["pricing", "payment", "review"].includes(detail.transaction.currentStep)) return null;

  const updateLine = (index: number, patch: Partial<QuoteLineDraft>) => setLines(current => current.map((line, lineIndex) => lineIndex === index ? { ...line, ...patch } : line));
  const submit = () => {
    const prepared = lines.map(line => ({ ...line, amountCents: Math.round(Number(line.amount) * 100) }));
    if (prepared.some(line => !line.label.trim() || !Number.isFinite(line.amountCents))) {
      setFormError("Enter a clear label and a valid dollar amount for every quote line.");
      return;
    }
    if (rental && (!confirmed || !validUntil)) { setFormError("Confirm the final amount and vehicle availability, and set the quote expiration."); return; }
    if (!sku.trim()) {
      setFormError("Enter the exact approved CoCard Product Manager SKU before issuing a customer quote.");
      return;
    }
    setFormError("");
    createQuote.mutate({
      reference: detail.transaction.reference,
      cocardProductSku: sku.trim(),
      rentalQuoteApproval: rental && confirmed ? true : undefined,
      validUntil: validUntil ? new Date(validUntil) : undefined,
      lines: prepared.map(({ lineType, label, amountCents, isConditional }) => ({ lineType, label: label.trim(), amountCents, isConditional })),
    });
  };

  return <section className="mt-5 border border-[#ded8cf] bg-[#faf9f6] p-4">
    <p className="text-[10px] font-bold uppercase tracking-wider text-[#a46c18]">Versioned quote</p>
    <p className="mt-2 text-xs leading-5 text-gray-600">Create an approved review artifact from verified business terms only. This does not create a charge or promise vehicle availability.</p>
    {quotes.length ? <div className="mt-4 space-y-2">{quotes.map((quote: any) => <article key={quote.id} className="border border-gray-200 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-black">Quote v{quote.version} · {quote.status}</p><p className="text-xs font-semibold text-black">Due now: {formattedCurrency(quote.totalDueNowCents)}</p></div>
      {quote.conditionalTotalCents ? <p className="mt-1 text-[10px] text-gray-500">Conditional items: {formattedCurrency(quote.conditionalTotalCents)}</p> : null}
      <div className="mt-2 border-t border-gray-100 pt-2">{quote.lines?.map((line: any) => <p key={line.id} className="flex justify-between gap-3 text-[10px] leading-5 text-gray-600"><span>{line.label}{line.isConditional ? " · conditional" : ""}</span><span>{formattedCurrency(line.amountCents)}</span></p>)}</div>
    </article>)}</div> : <p className="mt-4 text-[11px] text-gray-500">No approved quote has been recorded for this transaction.</p>}
    {rental && readRentalSaleQuote(detail.transaction.pricingSnapshot) ? <p className="mt-4 text-xs text-gray-600">This rental quote is locked. Reconcile it before issuing any replacement.</p> : <div className="mt-5 border-t border-gray-200 pt-4"><p className="text-[11px] font-bold text-black">Issue a new version</p><div className="mt-3 space-y-3">{lines.map((line, index) => <div key={index} className="grid gap-2 sm:grid-cols-[155px_1fr_110px_auto_auto]">
      <select value={line.lineType} onChange={event => updateLine(index, { lineType: event.target.value as QuoteLineDraft["lineType"] })} className="h-9 border border-gray-300 bg-white px-2 text-[11px] text-black"><option value="base_rental">Base rental</option><option value="purchase_price">Purchase price</option><option value="deposit_authorization">Deposit authorization</option><option value="down_payment">Down payment</option><option value="membership_discount">Membership discount</option><option value="trade_in_credit">Trade-in credit</option><option value="tax">Tax</option><option value="fee">Fee</option><option value="protection">Protection</option><option value="credit">Credit</option><option value="other">Other</option></select>
      <input value={line.label} onChange={event => updateLine(index, { label: event.target.value })} placeholder="Verified line description" className="h-9 border border-gray-300 bg-white px-2 text-[11px] text-black" />
      <input value={line.amount} onChange={event => updateLine(index, { amount: event.target.value })} placeholder="0.00" inputMode="decimal" className="h-9 border border-gray-300 bg-white px-2 text-[11px] text-black" />
      <label className="flex h-9 items-center gap-1 text-[10px] text-gray-600"><input checked={line.isConditional} onChange={event => updateLine(index, { isConditional: event.target.checked })} type="checkbox" className="accent-black" />Conditional</label>
      <button type="button" disabled={lines.length === 1} onClick={() => setLines(current => current.filter((_, lineIndex) => lineIndex !== index))} className="text-[10px] font-semibold text-red-600 disabled:opacity-30">Remove</button>
    </div>)}</div>
    <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" onClick={() => setLines(current => [...current, { ...blankQuoteLine }])} className="text-[11px] font-semibold underline underline-offset-4">Add line</button><label className="text-[11px] font-semibold text-gray-600">Valid until <input value={validUntil} onChange={event => setValidUntil(event.target.value)} type="datetime-local" className="ml-2 h-9 border border-gray-300 bg-white px-2 text-[11px] font-normal text-black" /></label></div>
    <label className="mt-3 block text-[11px] font-semibold text-gray-600">Exact approved CoCard Product Manager SKU <input required value={sku} onChange={event => setSku(event.target.value)} placeholder="Required exact pre-existing merchant product SKU" className="mt-1 h-9 w-full border border-gray-300 bg-white px-3 text-[11px] font-normal text-black" /></label>
    {rental && <div className="mt-4 space-y-2 text-xs"><p className="font-bold">Sale total: {formattedCurrency(lines.filter(l=>!l.isConditional).reduce((sum,l)=>sum+Math.round(Number(l.amount)*100),0))}</p><label className="flex items-start gap-2"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I confirmed availability, final itemized charges including taxes/fees, and created the unique CoCard product at this exact sale total. Any deposit is a separate authorization.</label></div>}<button type="button" disabled={createQuote.isPending || (rental && !confirmed)} onClick={submit} className="mt-3 h-9 bg-black px-3 text-[11px] font-semibold text-white disabled:opacity-50">{createQuote.isPending ? "Issuing quote…" : "Issue approved quote"}</button>
    {formError && <p className="mt-2 text-[11px] text-red-600">{formError}</p>}{createQuote.error && <p className="mt-2 text-[11px] text-red-600">{createQuote.error.message}</p>}
    </div>}
  </section>;
}

export function RentalDepositReview({detail}:{detail:any}) {
  const [gatewayTransactionId,setGatewayTransactionId]=useState("");
  const verify=trpc.operations.verifyRentalDeposit.useMutation();
  const quote=readRentalSaleQuote(detail.transaction.pricingSnapshot);
  if(detail.transaction.transactionType!=="rental" || detail.transaction.paymentStatus!=="paid" || !quote || quote.conditionalTotalCents<=0) return null;
  return <section className="mt-5 rounded-lg border p-4"><h3 className="font-semibold">Separate refundable deposit</h3><p className="mt-2 text-xs">Use the customer's separate authorized CoCard hold for {formattedCurrency(quote.conditionalTotalCents)} with SKU {quote.sku}-DEPOSIT. Never enter card data here. The system verifies the hold, not a sale, before releasing the vehicle.</p><label className="mt-3 block text-xs">CoCard transaction ID<input className="mt-1 block w-full border p-2" value={gatewayTransactionId} onChange={e=>setGatewayTransactionId(e.target.value)}/></label><button className="mt-3 rounded bg-black px-3 py-2 text-xs font-semibold text-white disabled:opacity-50" disabled={verify.isPending||!gatewayTransactionId.trim()} onClick={()=>verify.mutate({reference:detail.transaction.reference,gatewayTransactionId:gatewayTransactionId.trim()})}>Verify deposit hold</button>{verify.data?.verified&&<p className="mt-2 text-xs text-green-700">Deposit hold verified.</p>}{verify.error&&<p className="mt-2 text-xs text-red-700">{verify.error.message}</p>}</section>;
}
