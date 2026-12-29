import { DrawnSignaturePad, SignedAgreementDownload } from "@/components/DrawnSignaturePad";
import { validDrawnSignature, type DrawnSignature } from "@shared/drawnSignature";
import {eligiblePickupVehicle,pickupMethods,pickupLabels,type PickupMethod} from "@shared/pickupPayments";
import { InstallDreamCarz } from "@/components/InstallDreamCarz";
/* Shared shell layout for all dashboard sidebar pages */
import AccountFrame, { AccountBrand } from "./AccountFrame";
import AIConcierge from "@/components/AIConcierge";
import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Car, CalendarDays, Star, CreditCard, Gift,
  MapPin, Headphones, Settings, ChevronRight, ArrowUp, Sparkles, AlertTriangle, FileText,
  Bell, Trophy, Network, ClipboardCheck, ShieldCheck, BadgeCheck, Gauge
} from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { SettlementStatementPanel } from "@/components/SettlementStatementPanel";
import { HandoffAcknowledgementPanel } from "@/components/HandoffAcknowledgementPanel";
import { CreditBuilderChoice } from "./CreditBuilderChoice";
import { creditBuilderDepositCents } from "@shared/creditBuilder";
import { publishedRentalEstimate, rentalDepositForPlan, readRentalEstimate, rentalMileagePlans, readRentalSaleQuote, rentalQuoteIsPayable, type RentalMileagePlan } from "@shared/rentalCheckout";
import { saveHomepageConciergePrompt } from "@/lib/conciergePromptHandoff";

declare global {
  interface Window {
    CollectCheckout?: {
      redirectToCheckout: (options: {
        lineItems: Array<{ sku: string; quantity: number; lineItemType?: string }>;
        type: "auth" | "sale";
        collectShippingInfo?: boolean;
        customerVault: { addCustomer: boolean };
        successUrl: string;
        cancelUrl: string;
        receipt: { showReceipt: boolean; redirectToSuccessUrl: boolean; sendToCustomer?: boolean };
        checkoutKey?: string;
      }) => Promise<unknown>;
    };
  }
}

let gatewayScript: Promise<void> | undefined;
export function loadCoCardCheckout(scriptUrl: string, checkoutKey: string) {
  if (window.CollectCheckout?.redirectToCheckout) return Promise.resolve();
  if (gatewayScript) return gatewayScript;
  gatewayScript = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      script.remove();
      reject(new Error("Secure checkout could not load. Check your connection and try again."));
    };
    const timeout = window.setTimeout(fail, 15000);
    script.src = scriptUrl;
    script.dataset.checkoutKey = checkoutKey;
    script.dataset.dreamcarzCocard = "true";
    script.async = true;
    script.onload = () => {
      clearTimeout(timeout);
      if (!window.CollectCheckout?.redirectToCheckout) return fail();
      resolve();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  }).finally(() => { gatewayScript = undefined; });
  return gatewayScript;
}

const sidebarLinks = [
  { href: "/dashboard", label: "My Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/vehicles", label: "My Vehicles", icon: Car },
  { href: "/dashboard/reservations", label: "Reservations", icon: CalendarDays },
  { href: "/dashboard/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/dashboard/rental-setup", label: "Rental Setup", icon: ClipboardCheck },
  { href: "/dashboard/rent-to-own-application", label: "Rent-to-Own Application", icon: ClipboardCheck },
  { href: "/dashboard/membership", label: "Membership", icon: Star },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
  { href: "/dashboard/dreamcarz-id", label: "DreamCarz ID", icon: BadgeCheck },
  { href: "/dashboard/transactions", label: "My Records", icon: FileText },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/rewards", label: "Rewards", icon: Gift },
  { href: "/dashboard/report", label: "Report an Issue", icon: AlertTriangle },
  { href: "/dashboard/incidents", label: "Incident Center", icon: ShieldCheck },
  { href: "/dashboard/dream-journey", label: "Dream Journey", icon: Trophy },
  { href: "/dashboard/drive-network", label: "Associate Path", icon: Network },
  { href: "/dashboard/locations", label: "Locations", icon: MapPin },
  { href: "/dashboard/support", label: "Support", icon: Headphones },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const money = (cents: number) => new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"}).format(cents / 100);

function RentalPricingPanel({ reference }: { reference: string }) {
  const [payment,setPayment]=useState<PickupMethod|"card"|null>(null);
  const [selection, setSelection] = useState<RentalMileagePlan | null>(null);
  const [message, setMessage] = useState("");
  const query = trpc.transactions.get.useQuery({ reference }, { refetchOnWindowFocus: true });
  const r = query.data?.transaction, schedule = query.data?.schedule;
  const quote = readRentalSaleQuote(r?.pricingSnapshot);
  const enrollment = trpc.creditBuilder.status.useQuery(undefined, {
    enabled: r?.transactionType === "rental" && r.currentStep === "pricing" && !quote,
    refetchOnWindowFocus: true,
  });
  const save = trpc.transactions.saveRentalPricingPreference.useMutation({
    onSuccess: async result => {
      await Promise.all([query.refetch(), enrollment.refetch()]);
      setMessage(result.pickupMethod ? "Saved. Pay the rental and deposit via "+pickupLabels[result.pickupMethod]+" at pickup once staff confirms the total. No payment has been collected." : "Mileage choice saved. Your separate refundable deposit is " + money(result.refundableDepositCents) + ". DreamCarz will review the final quote.");
    },
    onError: e => setMessage(e.message),
  });
  const advance = trpc.transactions.saveStep.useMutation({onSuccess: async () => { await query.refetch(); }, onError: e => setMessage(e.message)});
  if (!r || r.transactionType !== "rental" || !["pricing","payment"].includes(r.currentStep)) return null;
  const payable = rentalQuoteIsPayable(quote, r.reference, r.cocardProductSku);
  const saved = readRentalEstimate(r.pricingSnapshot);
  const eligible=eligiblePickupVehicle(r.vehicleId) && schedule?.pickupMethod==="pickup" && /\bLanham\b/i.test(schedule.pickupLocation??"") && schedule.handoffStatus!=="cancelled" && r.paymentStatus==="pending";
  const method=eligible ? payment??saved?.pickupMethod??"card" : "card";
  const plan = selection ?? saved?.planId ?? "hundred";
  const enrolled = enrollment.data?.enrolled === true;
  const depositChanged = saved && enrollment.data && saved.refundableDepositCents !== rentalDepositForPlan(saved.planId, enrolled);
  const estimate = schedule?.requestedStartAt && schedule?.requestedEndAt
    ? publishedRentalEstimate(r.vehicleName, plan, new Date(schedule.requestedStartAt), new Date(schedule.requestedEndAt), enrolled)
    : null;
  return <section className="mx-auto mt-8 max-w-6xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
    <p className="text-xs font-bold uppercase tracking-wider text-[#a8832d]">Rental pricing</p>
    <h2 className="mt-2 text-2xl font-bold">{quote ? "Your itemized rental quote" : "Choose your mileage plan"}</h2>
    {quote ? <><div className="mt-4 divide-y divide-gray-100">{query.data?.quoteLines.map(line => <div key={line.id} className="flex justify-between gap-4 py-3 text-sm"><span>{line.label}{line.isConditional ? " (separate / conditional)" : ""}</span><strong>{money(line.amountCents)}</strong></div>)}</div><p className="mt-4 text-2xl font-bold">Rental due now: {money(quote.totalDueNowCents)}</p><p className="mt-1 text-sm text-gray-600">Separate conditional items: {money(quote.conditionalTotalCents)}. Vehicle release requires staff confirmation.</p><p className="mt-2 text-xs text-gray-500">Quote valid until {new Date(quote.validUntil).toLocaleString()}</p>{r.currentStep === "pricing" && <button disabled={!payable || advance.isPending} onClick={() => advance.mutate({reference,currentStep:"payment"})} className="mt-4 rounded-lg bg-black px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">Accept quote & continue</button>}{!payable && <p className="mt-3 text-sm text-red-700">This quote has expired. Contact DreamCarz for an updated quote.</p>}</> : <>
      {r.currentStep === "pricing" && <CreditBuilderChoice applicationType="rental" />}
      {depositChanged && <p role="status" className="mt-3 text-sm font-semibold text-[#890a2a]">Your deposit has changed. Save your mileage choice again for an updated quote.</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {rentalMileagePlans.map(p => (
          <label key={p.id} className={"rounded-lg border p-4 cursor-pointer "+(plan===p.id?"border-black bg-gray-50":"border-gray-200")}>
            <input type="radio" name="rental-mileage" checked={plan===p.id} onChange={()=>{setSelection(p.id); setMessage("");}} className="mr-2"/>
            <strong>{p.label}</strong>
            <p className="mt-2 text-sm text-gray-600">+{money(p.supplementCents)}/day</p>
            <p className="mt-1 text-sm text-gray-700">
              {enrolled && <del className="mr-1 text-gray-500">{money(p.depositCents)}</del>}
              <strong>{money(creditBuilderDepositCents(p.depositCents, enrolled))}</strong> refundable deposit
            </p>
          </label>
        ))}
      </div>
      {estimate && <div className="mt-4 rounded-lg bg-gray-50 p-4">
        <p>Published daily rate: <strong>{money(estimate.dailyRateCents)}</strong></p>
        <p>Requested duration: {estimate.days} day(s)</p>
        <p>Published estimate: <strong>{estimate.chartTotalCents === null ? "Staff quote required for this duration" : money(estimate.chartTotalCents)}</strong></p>
        <p>Separate refundable deposit: <strong>{money(estimate.refundableDepositCents)}</strong>
          {estimate.depositReductionCents > 0 && <span className="ml-1 text-sm text-[#890a2a]">({money(estimate.depositReductionCents)} reduction applied)</span>}
        </p>
        <p className="mt-1 text-xs text-gray-600">Taxes, fees and availability are confirmed in your final quote. The deposit is held separately from the rental payment.</p>
      </div>}
      {eligible && <label className="mt-4 block font-semibold">Rental and refundable deposit
        <select className="mt-2 block w-full rounded-lg border bg-white p-3" value={method} disabled={save.isPending} onChange={e=>{setPayment(e.target.value as PickupMethod|"card");setMessage("")}}>
          <option value="card">Card checkout</option>
          {pickupMethods.map(m=><option key={m} value={m}>{pickupLabels[m]} at pickup</option>)}
        </select>
        {method!=="card" && <span className="block mt-2 text-sm font-normal">Pay in person after staff confirms the vehicle and total. Saving this choice does not transfer funds.</span>}
      </label>}
      <button disabled={!estimate || save.isPending || r.currentStep !== "pricing"} onClick={() => save.mutate({reference,plan,pickupMethod:method==="card"?undefined:method})} className="mt-4 rounded-lg bg-black px-5 py-3 font-semibold text-white disabled:opacity-40">{method==="card"?"Save mileage & request final quote":"Save mileage & pickup payment choice"}</button>
    </>}
    {message && (quote || !depositChanged) && <p role="status" className="mt-3 text-sm text-gray-700">{message}</p>}
  </section>;
}

function PaymentMethodSetupLauncher({ reference }: { reference: string }) {
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState("");
  const provider = trpc.transactions.paymentProviderStatus.useQuery(undefined, { refetchOnWindowFocus: false });
  const transaction = trpc.transactions.get.useQuery({ reference }, { refetchOnWindowFocus: false });
  const start = trpc.transactions.startPaymentMethodSetup.useMutation();
  const r = transaction.data?.transaction;
  if (r?.currentStep !== "payment") return null;
  const rental = r.transactionType === "rental", quote = readRentalSaleQuote(r.pricingSnapshot);
  const status = provider.data;
  const launch = async () => {
    if (!consent) return;
    try {
      setMessage("");
      if (!status?.checkoutKey) throw new Error("Secure checkout is not configured.");
      await loadCoCardCheckout(status.checkoutScriptUrl, status.checkoutKey);
      if (!window.CollectCheckout) throw new Error("Secure checkout is not available.");
      const response = await start.mutateAsync({ reference, futurePaymentConsent: true });
      if (!response.started) { setMessage(response.message); return; }
      const base = new URLSearchParams({ ref: response.reference, cocard_attempt: response.checkoutAttemptToken }).toString();
      const destination = `${window.location.origin}/dashboard/transactions?${base}&cocard_transaction=(TRANSACTION_ID)${rental ? "" : "&cocard_vault=(CUSTOMER_VAULT_ID)"}`;
      await window.CollectCheckout.redirectToCheckout({ lineItems: [{ sku: response.productSku, quantity: 1 }], type: response.paymentType, collectShippingInfo: false, customerVault: { addCustomer: !rental }, successUrl: destination, cancelUrl: `${window.location.origin}/dashboard/transactions?ref=${encodeURIComponent(response.reference)}&cocard_cancelled=true`, receipt: { showReceipt: false, redirectToSuccessUrl: false } });
    } catch (error) { setMessage(error instanceof Error ? error.message : "Checkout could not be opened. Please contact DreamCarz support."); }
    finally { await transaction.refetch(); }
  };
  const ready = Boolean(status?.configured && r.cocardProductSku && (!rental || (status.rentalSaleEnabled && rentalQuoteIsPayable(quote,r.reference,r.cocardProductSku) && !r.cocardCheckoutAttemptToken)));
  return <section className="mx-auto mt-8 max-w-6xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-[#a8832d]">Secure payment</p><h2 className="mt-2 text-2xl font-bold">{rental && quote ? "Pay "+money(quote.totalDueNowCents)+" for your rental" : "Authorize through CoCard"}</h2><p className="mt-3 text-sm text-gray-600">CoCard securely handles your card details. {rental ? "This is a one-time rental payment; any deposit authorization is separate. Your payment must be verified before the electronic agreement and staff-confirmed vehicle release." : "Your authorization must be verified before the transaction continues."}</p>{ready ? <><label className="mt-4 flex gap-3 text-sm"><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/>{rental ? "I authorize the exact one-time rental payment displayed above." : "I authorize secure payment-method setup."}</label><button disabled={!consent||start.isPending} onClick={()=>void launch()} className="mt-4 rounded-lg bg-black px-5 py-3 font-semibold text-white disabled:opacity-40">{start.isPending?"Preparing…":rental?"Pay securely":"Continue securely"}</button></> : <p className="mt-4 text-sm text-gray-600">{rental && r.cocardCheckoutAttemptToken ? "A checkout attempt is already on file. Do not pay again. Contact DreamCarz if verification is delayed." : "Your approved quote and merchant activation must be ready before checkout."}</p>}{message&&<p role="status" className="mt-3 text-sm text-gray-600">{message}</p>}</section>;
}

function RentalConditionReportPanel({ reference }: { reference: string }) {
  const [odometerReading, setOdometerReading] = useState("");
  const [fuelLevel, setFuelLevel] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const transaction = trpc.transactions.get.useQuery({ reference }, { refetchOnWindowFocus: false });
  const submit = trpc.transactions.submitConditionReport.useMutation({ onSuccess: () => transaction.refetch() });
  const uploadEvidence = trpc.transactions.uploadConditionEvidence.useMutation({ onSuccess: () => transaction.refetch() });
  const getRecordLink = trpc.transactions.getRecordLink.useMutation();
  const record = transaction.data?.transaction;
  const stage = record?.currentStep === "pickup" ? "pickup" as const : "return" as const;
  const eligible = record?.transactionType === "rental" && (record.currentStep === "pickup" || record.currentStep === "active_rental" || record.currentStep === "return");
  if (!eligible) return null;
  const evidenceViews = [
    ["front", "Front exterior"],
    ["rear", "Rear exterior"],
    ["driver_side", "Driver side"],
    ["passenger_side", "Passenger side"],
    ["interior", "Interior"],
    ["odometer", "Odometer"],
  ] as const;
  const stageEvidence = (transaction.data?.conditionEvidence ?? []).filter(item => item.stage === stage);
  const storedViews = new Set(stageEvidence.map(item => item.view));
  const uploadFile = async (view: typeof evidenceViews[number][0], file?: File) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) { setMessage("Each condition image must be 6 MB or smaller."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setMessage("Use a JPEG, PNG, or WebP image."); return; }
    try {
      setMessage("");
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("The image could not be read."));
        reader.readAsDataURL(file);
      });
      await uploadEvidence.mutateAsync({ reference, stage, view, filename: file.name, contentType: file.type as "image/jpeg" | "image/png" | "image/webp", base64: dataUrl.split(",")[1] ?? "" });
      setMessage(`${evidenceViews.find(item => item[0] === view)?.[1]} saved securely.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "The condition image could not be saved. Please try again."); }
  };
  const save = async () => {
    const parsedOdometer = odometerReading.trim() ? Number(odometerReading) : undefined;
    if (parsedOdometer !== undefined && (!Number.isInteger(parsedOdometer) || parsedOdometer < 0)) { setMessage("Enter a valid non-negative whole-number odometer reading."); return; }
    try {
      setMessage("");
      await submit.mutateAsync({ reference, stage, odometerReading: parsedOdometer, fuelLevel: fuelLevel || undefined, notes: notes || undefined });
      setOdometerReading(""); setFuelLevel(""); setNotes("");
      setMessage(`${stage === "pickup" ? "Pickup" : "Return"} condition report submitted for DreamCarz review.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "The condition report could not be saved. Please try again."); }
  };
  const openEvidence = async (id: number) => {
    try {
      setMessage("");
      const record = await getRecordLink.mutateAsync({ recordType: "condition_evidence", id });
      window.open(record.url, "_blank", "noopener,noreferrer");
    } catch (error) { setMessage(error instanceof Error ? error.message : "This secure condition image could not be opened. Please try again."); }
  };
  return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-[#f7f5f0] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">{stage} condition record</p><h2 className="mt-2 font-display text-xl font-bold">{stage === "pickup" ? "Document the vehicle at handoff" : "Document the vehicle at return"}</h2><p className="mt-2 max-w-3xl text-xs leading-5 text-gray-600">Add six labeled vehicle views, then record mileage, fuel level, and notes. Evidence is private to the transaction and is reviewed by DreamCarz; it is not a final damage or settlement determination.</p><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{evidenceViews.map(([view, label]) => <label key={view} className="border border-gray-200 bg-white p-3 text-xs font-semibold text-black"><span className="block">{label}</span><span className={`mt-1 block text-[10px] ${storedViews.has(view) ? "text-emerald-700" : "text-gray-500"}`}>{storedViews.has(view) ? "Saved securely" : "Required"}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadEvidence.isPending} onChange={event => void uploadFile(view, event.currentTarget.files?.[0])} className="mt-2 block w-full text-[10px] font-normal text-gray-600 file:mr-2 file:border-0 file:bg-black file:px-2 file:py-1 file:text-[10px] file:font-semibold file:text-white" /></label>)}</div>{stageEvidence.length > 0 && <div className="mt-4 border-y border-[#ded8cf] py-3"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#a8832d]">Saved private evidence</p><div className="mt-2 flex flex-wrap gap-2">{stageEvidence.map(item => <button key={item.id} type="button" disabled={getRecordLink.isPending} onClick={() => void openEvidence(item.id)} className="border border-black bg-white px-3 py-2 text-[11px] font-semibold text-black disabled:opacity-50">Open {item.view?.replaceAll("_", " ")} securely</button>)}</div></div>}<div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-xs font-semibold text-gray-700">Odometer reading <input value={odometerReading} onChange={event => setOdometerReading(event.target.value)} inputMode="numeric" className="h-10 border border-gray-300 bg-white px-3 text-sm font-normal text-black" /></label><label className="grid gap-1 text-xs font-semibold text-gray-700">Fuel level <input value={fuelLevel} onChange={event => setFuelLevel(event.target.value)} placeholder="Example: Full" className="h-10 border border-gray-300 bg-white px-3 text-sm font-normal text-black" /></label></div><label className="mt-3 grid gap-1 text-xs font-semibold text-gray-700">Condition notes <textarea value={notes} onChange={event => setNotes(event.target.value)} maxLength={2000} rows={3} placeholder="Note any observed condition concerns" className="border border-gray-300 bg-white p-3 text-sm font-normal text-black" /></label><button type="button" disabled={submit.isPending || storedViews.size < evidenceViews.length} onClick={() => void save()} className="mt-4 inline-flex h-10 items-center bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{submit.isPending ? "Saving report…" : `Submit ${stage} report`}</button>{storedViews.size < evidenceViews.length && <p className="mt-2 text-[10px] text-gray-500">All six evidence views are required before this report can be submitted.</p>}{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;
}

function TransactionDetailsPanel({ reference }: { reference: string }) {
  const transaction = trpc.transactions.get.useQuery({ reference }, { refetchOnWindowFocus: false });
  const [notes, setNotes] = useState("");
  const [insurer, setInsurer] = useState("");
  const [policyLastFour, setPolicyLastFour] = useState("");
  const [coverageExpiresOn, setCoverageExpiresOn] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverEmail, setDriverEmail] = useState("");
  const [tradeInDescription, setTradeInDescription] = useState("");
  const [hasTradeIn, setHasTradeIn] = useState(false);
  const [paymentPath, setPaymentPath] = useState<"cash" | "finance">("cash");
  const [message, setMessage] = useState("");
  const eligibility = trpc.transactions.saveEligibility.useMutation({ onSuccess: () => transaction.refetch() });
  const insurance = trpc.transactions.saveInsurance.useMutation({ onSuccess: () => transaction.refetch() });
  const additionalDriver = trpc.transactions.addAdditionalDriver.useMutation({ onSuccess: () => transaction.refetch() });
  const tradeIn = trpc.transactions.saveTradeIn.useMutation({ onSuccess: () => transaction.refetch() });
  const purchasePath = trpc.transactions.savePurchasePaymentPath.useMutation({ onSuccess: () => transaction.refetch() });
  const record = transaction.data?.transaction;
  const step = record?.currentStep;
  const eligible = ["eligibility", "insurance", "additional_drivers", "trade_in", "payment_path", "financing"].includes(step || "");
  if (!eligible) return null;

  const clearMessage = () => setMessage("");
  const reportError = (error: unknown) => setMessage(error instanceof Error ? error.message : "This transaction detail could not be saved. Please try again.");
  const fieldClass = "mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-sm font-normal text-black outline-none focus:border-black";

  if (step === "eligibility") return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-[#f7f5f0] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Eligibility review</p><h2 className="mt-2 font-display text-xl font-bold">Confirm your application information.</h2><p className="mt-2 text-xs leading-5 text-gray-600">DreamCarz will review eligibility separately; this attestation does not approve a vehicle or override identity, insurance, or agreement requirements.</p><label className="mt-4 flex gap-2 text-xs leading-5 text-gray-700"><input id="eligibility-attestation" type="checkbox" className="mt-0.5 accent-black" />I confirm that the information I provided is accurate to the best of my knowledge.</label><label className="mt-3 grid gap-1 text-xs font-semibold text-gray-700">Optional review note<textarea value={notes} onChange={event => setNotes(event.target.value)} maxLength={1000} rows={3} className="border border-gray-300 bg-white p-3 text-sm font-normal text-black" /></label><button type="button" disabled={eligibility.isPending} onClick={async () => { const checkbox = document.getElementById("eligibility-attestation") as HTMLInputElement | null; if (!checkbox?.checked) { setMessage("Please confirm the accuracy attestation before saving."); return; } try { clearMessage(); await eligibility.mutateAsync({ reference, attestsInformationAccurate: true, notes: notes || undefined }); setMessage("Eligibility information saved for DreamCarz review."); } catch (error) { reportError(error); } }} className="mt-4 h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{eligibility.isPending ? "Saving…" : "Save eligibility details"}</button>{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;

  if (step === "insurance") return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-[#f7f5f0] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Insurance & protection</p><h2 className="mt-2 font-display text-xl font-bold">Save limited policy details for review.</h2><p className="mt-2 text-xs leading-5 text-gray-600">Do not enter a full policy number. DreamCarz stores only the insurer, last four policy characters, and coverage-expiry date pending verification.</p><div className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-xs font-semibold text-gray-700">Insurer<input value={insurer} onChange={event => setInsurer(event.target.value)} className={fieldClass} /></label><label className="text-xs font-semibold text-gray-700">Policy last four<input value={policyLastFour} onChange={event => setPolicyLastFour(event.target.value.toUpperCase())} maxLength={4} className={fieldClass} /></label><label className="text-xs font-semibold text-gray-700">Coverage expires<input value={coverageExpiresOn} onChange={event => setCoverageExpiresOn(event.target.value)} type="date" className={fieldClass} /></label></div><label className="mt-4 flex gap-2 text-xs leading-5 text-gray-700"><input id="insurance-consent" type="checkbox" className="mt-0.5 accent-black" />I consent to DreamCarz reviewing these limited insurance details for this transaction.</label><button type="button" disabled={insurance.isPending} onClick={async () => { const consent = document.getElementById("insurance-consent") as HTMLInputElement | null; if (!consent?.checked) { setMessage("Please consent to the limited insurance review before saving."); return; } try { clearMessage(); await insurance.mutateAsync({ reference, insurer, policyLastFour, coverageExpiresOn, insuranceReviewConsent: true }); setMessage("Insurance details saved for review."); } catch (error) { reportError(error); } }} className="mt-4 h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{insurance.isPending ? "Saving…" : "Save insurance details"}</button>{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;

  if (step === "additional_drivers") return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-[#f7f5f0] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Additional drivers</p><h2 className="mt-2 font-display text-xl font-bold">Add a driver for separate review.</h2><p className="mt-2 text-xs leading-5 text-gray-600">An added driver is not authorized to operate the vehicle until DreamCarz completes their separate eligibility and identity review.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-gray-700">Full legal name<input value={driverName} onChange={event => setDriverName(event.target.value)} className={fieldClass} /></label><label className="text-xs font-semibold text-gray-700">Email (optional)<input value={driverEmail} onChange={event => setDriverEmail(event.target.value)} type="email" className={fieldClass} /></label></div><button type="button" disabled={additionalDriver.isPending} onClick={async () => { try { clearMessage(); await additionalDriver.mutateAsync({ reference, fullName: driverName, email: driverEmail || undefined }); setDriverName(""); setDriverEmail(""); setMessage("Additional driver saved as pending review."); } catch (error) { reportError(error); } }} className="mt-4 h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{additionalDriver.isPending ? "Saving…" : "Add driver"}</button>{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;

  if (step === "trade_in") return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-[#f7f5f0] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Optional trade-in</p><h2 className="mt-2 font-display text-xl font-bold">Tell us whether you have a trade-in.</h2><p className="mt-2 text-xs leading-5 text-gray-600">DreamCarz does not calculate or promise trade-in value here. An appraisal, if offered, remains subject to separate inspection and terms.</p><label className="mt-4 flex gap-2 text-xs font-semibold text-gray-700"><input checked={hasTradeIn} onChange={event => setHasTradeIn(event.target.checked)} type="checkbox" className="accent-black" />I have a vehicle to discuss as a trade-in.</label>{hasTradeIn && <label className="mt-3 grid gap-1 text-xs font-semibold text-gray-700">Vehicle description<input value={tradeInDescription} onChange={event => setTradeInDescription(event.target.value)} placeholder="Year, make, model" className={fieldClass} /></label>}<button type="button" disabled={tradeIn.isPending} onClick={async () => { try { clearMessage(); await tradeIn.mutateAsync({ reference, hasTradeIn, vehicleDescription: tradeInDescription || undefined }); setMessage("Trade-in preference saved for DreamCarz review."); } catch (error) { reportError(error); } }} className="mt-4 h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{tradeIn.isPending ? "Saving…" : "Save trade-in preference"}</button>{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;

  return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-[#f7f5f0] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Purchase path</p><h2 className="mt-2 font-display text-xl font-bold">Select cash or financing review.</h2><p className="mt-2 text-xs leading-5 text-gray-600">DreamCarz does not collect credit credentials in this app. Financing requests require your authorization and are routed only to a configured provider or manual-review process.</p><div className="mt-4 flex gap-4 text-xs font-semibold text-gray-700"><label><input checked={paymentPath === "cash"} onChange={() => setPaymentPath("cash")} type="radio" name="purchase-payment-path" className="mr-2 accent-black" />Cash</label><label><input checked={paymentPath === "finance"} onChange={() => setPaymentPath("finance")} type="radio" name="purchase-payment-path" className="mr-2 accent-black" />Finance</label></div>{paymentPath === "finance" && <label className="mt-4 flex gap-2 text-xs leading-5 text-gray-700"><input id="credit-authorization" type="checkbox" className="mt-0.5 accent-black" />I authorize DreamCarz to route my financing request for a separate provider or manual-review process. This does not submit a credit application in this app.</label>}<button type="button" disabled={purchasePath.isPending} onClick={async () => { const authorized = paymentPath === "cash" || Boolean((document.getElementById("credit-authorization") as HTMLInputElement | null)?.checked); if (!authorized) { setMessage("Explicit authorization is required before selecting financing review."); return; } try { clearMessage(); await purchasePath.mutateAsync({ reference, paymentPath, creditAuthorization: paymentPath === "finance" ? true : undefined }); setMessage(paymentPath === "finance" ? "Financing preference saved for provider or manual review." : "Cash purchase preference saved for DreamCarz review."); } catch (error) { reportError(error); } }} className="mt-4 h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{purchasePath.isPending ? "Saving…" : "Save purchase path"}</button>{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;
}

function NativeAgreementPanel({ reference }: { reference: string }) {
  const transaction = trpc.transactions.get.useQuery({ reference }, { refetchOnWindowFocus: false });
  const agreement = trpc.transactions.getNativeAgreement.useQuery({ reference }, { refetchOnWindowFocus: false });
  const [signerName, setSignerName] = useState("");
  const [signature,setSignature]=useState<DrawnSignature>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [signatureConsent, setSignatureConsent] = useState(false);
  const [message, setMessage] = useState("");
  const prepare = trpc.transactions.prepareNativeAgreement.useMutation({ onSuccess: async () => { await agreement.refetch(); await transaction.refetch(); } });
  const sign = trpc.transactions.signNativeAgreement.useMutation({ onSuccess: async () => { await agreement.refetch(); await transaction.refetch(); } });
  useEffect(()=>{setSignature([]);setAcknowledged(false);setSignatureConsent(false)},[agreement.data?.documentToken]);
  const record = transaction.data?.transaction;
  if (!record || !["review", "agreement", "confirmation"].includes(record.currentStep)) return null;
  const activeAgreement = agreement.data;
  const prepareAgreement = async () => {
    try { setMessage(""); await prepare.mutateAsync({ reference }); setMessage("Your agreement is ready to review and sign."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "DreamCarz could not prepare an agreement at this time."); }
  };
  const signAgreement = async () => {
    if (!activeAgreement?.documentToken || !validDrawnSignature(signature) || !acknowledged || !signatureConsent) { setMessage("Confirm the acknowledgement and electronic-signature consent before signing."); return; }
    try { setMessage(""); await sign.mutateAsync({ reference, agreementId: activeAgreement.id, signerName, signature, documentToken:activeAgreement.documentToken, acknowledgesAgreement: true, electronicSignatureConsent: true }); setMessage("Your signed agreement is stored in My Records and has been routed to DreamCarz for final review."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "DreamCarz could not record the signature at this time."); }
  };
  return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-[#f7f5f0] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">DreamCarz agreement</p><h2 className="mt-2 font-display text-xl font-bold">Review and sign your agreement.</h2>{!activeAgreement && <><p className="mt-2 max-w-3xl text-xs leading-5 text-gray-600">{record.transactionType === "rental" ? "Review your Dream Carz LLC rental agreement, itemized charges and addendum before signing." : "Prepare your agreement to review the terms before signing."}</p><button type="button" disabled={prepare.isPending || record.currentStep !== "review"} onClick={() => void prepareAgreement()} className="mt-4 h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{prepare.isPending ? "Preparing…" : "Prepare agreement"}</button></>}{activeAgreement && <><div className="mt-4 max-h-80 overflow-y-auto border border-gray-300 bg-white p-4"><p className="text-xs font-bold text-black">{activeAgreement.agreementType} agreement · version {activeAgreement.version}</p><pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-5 text-gray-700">{activeAgreement.contentSnapshot}</pre></div>{activeAgreement.status === "awaiting_signature" ? <div className="mt-4 space-y-3"><label className="grid gap-1 text-xs font-semibold text-gray-700">Type your full legal name<input value={signerName} onChange={event => setSignerName(event.target.value)} maxLength={160} className="h-10 border border-gray-300 bg-white px-3 text-sm font-normal text-black outline-none focus:border-black" /></label><DrawnSignaturePad value={signature} onChange={setSignature} disabled={sign.isPending}/><label className="flex gap-2 text-xs leading-5 text-gray-700"><input checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)} type="checkbox" className="mt-0.5 accent-black" />I have reviewed this version of the agreement and intend to sign it electronically.</label><label className="flex gap-2 text-xs leading-5 text-gray-700"><input checked={signatureConsent} onChange={event => setSignatureConsent(event.target.checked)} type="checkbox" className="mt-0.5 accent-black" />I consent to DreamCarz recording my drawn signature, acknowledgement timestamp, and integrity record for this transaction.</label><button type="button" disabled={sign.isPending || signerName.trim().length < 2 || !validDrawnSignature(signature) || !acknowledged || !signatureConsent || !activeAgreement.documentToken} onClick={() => void signAgreement()} className="h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{sign.isPending ? "Recording signature…" : "Sign agreement"}</button></div> : <p className="mt-4 text-xs leading-5 text-gray-600">Agreement status: <span className="font-semibold capitalize text-black">{activeAgreement.status.replaceAll("_", " ")}</span>. A signed copy is available in My Records when generated.</p>}{activeAgreement.status === "signed" && <SignedAgreementDownload id={activeAgreement.id}/>}</>}{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;
}

function TransactionStepAdvance({ reference }: { reference: string }) {
  const transaction = trpc.transactions.get.useQuery({ reference }, { refetchOnWindowFocus: false });
  const advance = trpc.transactions.saveStep.useMutation({ onSuccess: () => transaction.refetch() });
  const [message, setMessage] = useState("");
  const record = transaction.data?.transaction;
  if (!record) return null;
  const rentalNext: Record<string, [string, string]> = {
    eligibility: ["insurance", "Continue to insurance"], insurance: ["additional_drivers", "Continue to additional drivers"], additional_drivers: ["membership", "Continue to membership review"], membership: ["pricing", "Continue to pricing review"],
  };
  const purchaseNext: Record<string, [string, string]> = {
    trade_in: ["payment_path", "Continue to cash or finance"], payment_path: [record.purchasePaymentPath === "finance" ? "financing" : "down_payment", record.purchasePaymentPath === "finance" ? "Continue to financing review" : "Continue to down payment"], down_payment: ["insurance", "Continue to insurance"], insurance: ["review", "Continue to review"],
  };
  const next = (record.transactionType === "rental" ? rentalNext : purchaseNext)[record.currentStep];
  if (!next) return null;
  const continueJourney = async () => {
    try { setMessage(""); await advance.mutateAsync({ reference, currentStep: next[0] }); setMessage("Progress saved. The next transaction stage is now ready."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "This stage cannot be advanced yet."); }
  };
  return <section className="mx-auto mt-8 max-w-6xl border border-[#d8d1c4] bg-white p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Transaction progression</p><p className="mt-2 text-xs leading-5 text-gray-600">Continue only after completing the current stage. DreamCarz validates required saved records before progress is updated.</p><button type="button" disabled={advance.isPending} onClick={() => void continueJourney()} className="mt-4 inline-flex h-10 items-center bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{advance.isPending ? "Saving progress…" : next[1]}</button>{message && <p className="mt-3 text-xs leading-5 text-gray-600">{message}</p>}</section>;
}

interface DashboardShellProps {
  children: React.ReactNode;
  title?: string;
}

export default function DashboardShell({ children, title }: DashboardShellProps) {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const dreamcarzId = trpc.dreamcarzId.overview.useQuery(undefined, { enabled: isAuthenticated, refetchOnWindowFocus: false });
  const notifications = trpc.communications.listMine.useQuery(undefined, { enabled: isAuthenticated, refetchOnWindowFocus: true, refetchInterval: 60000 });
  const unreadCount = notifications.data?.notifications.filter(notice => !notice.readAt).length ?? 0;
  const [location, navigate] = useLocation();
  const [aiInput, setAiInput] = useState("");
  const utils = trpc.useUtils();
  const transactionReference = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("ref");
  const withdrawal = trpc.transactions.withdrawIdentityConsent.useMutation({
    onSuccess: async () => {
      if (!transactionReference) return;
      await utils.transactions.get.invalidate({ reference: transactionReference });
    },
  });
  const deletionRequest = trpc.transactions.requestIdentityRecordDeletion.useMutation({
    onSuccess: async () => {
      if (!transactionReference) return;
      await utils.transactions.get.invalidate({ reference: transactionReference });
    },
  });

  const withdrawIdentityConsent = async (consentType: "identity_document" | "identity_biometric") => {
    if (!transactionReference || !window.confirm("Withdraw this consent? Identity verification will pause and the transaction will require DreamCarz manual review.")) return;
    withdrawal.mutate({ reference: transactionReference, consentType });
  };

  const requestIdentityDeletion = async () => {
    if (!transactionReference || !window.confirm("Request review for deletion of identity records? DreamCarz will pause this transaction and evaluate applicable retention obligations before deleting any secure records.")) return;
    deletionRequest.mutate({ reference: transactionReference });
  };

  const submitConciergePrompt = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!saveHomepageConciergePrompt(aiInput)) return;
    setAiInput("");
    navigate("/concierge");
  };

  const firstName = user?.name?.split(" ")[0] || "Member";
  const membershipName = dreamcarzId.data?.membership?.plan.name ?? null;
  const profileStatus = dreamcarzId.data?.profile?.profileStatus ?? "incomplete";
  const headerStatus = membershipName ? `${membershipName} member` : profileStatus === "manual_review" ? "Identity review" : `Profile ${profileStatus.replaceAll("_", " ")}`;
  const operatingRoles = dreamcarzId.data?.roles ?? [];
  const operatingLinks = [
    ...(operatingRoles.includes("associate") || operatingRoles.includes("administrator") ? [{ href: "/associates", label: "Associate Workspace", icon: Network }] : []),
    ...(operatingRoles.includes("fleet_partner") || operatingRoles.includes("administrator") ? [{ href: "/dashboard/fleet-partner", label: "Fleet Partner Portal", icon: Car }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin Panel", icon: ShieldCheck }, { href: "/dashboard/command-center", label: "Command Center", icon: Gauge }, { href: "/dashboard/operations", label: "Operations", icon: ShieldCheck }] : []),
  ];
  const isDashboardHome = location === "/dashboard";

  if (loading) {
    return (
      <div className="dc-account dc-account-gate" aria-label="Loading account" role="status">
        <div className="w-8 h-8 rounded-full border-2 border-black border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="dc-account dc-account-gate">
        <section className="dc-account-card">
          <AccountBrand />
          <h1>Member <em>dashboard</em></h1>
          <p>Sign in to see your vehicles, appointments and account details.</p>
          <Link href="/login" className="dc-account-action">Sign in</Link>
          <Link href="/" className="mt-4 block text-sm font-semibold">Back to home</Link>
        </section>
      </main>
    );
  }

  const renderLink = ({ href, icon: Icon, label }: typeof sidebarLinks[number]) => (
    <Link key={href} href={href} aria-current={location === href ? "page" : undefined}>
      <Icon size={17} aria-hidden />{label}
    </Link>
  );
  const memberSince = dreamcarzId.data?.membership?.startsAt;
  const accountStatus = memberSince ? `${headerStatus} since ${new Date(memberSince).getFullYear()}` : headerStatus;

  return (
    <AccountFrame
      title={title || `Welcome back, ${firstName}`}
      section={location}
      name={user?.name || "Member"}
      status={accountStatus}
      onLogout={() => void logout()}
      unread={unreadCount}
      toolbar={
        <form onSubmit={submitConciergePrompt} className="dc-account-search" data-home={isDashboardHome}>
          <Sparkles size={16} aria-hidden />
          <input
            type="text"
            value={aiInput}
            onChange={event => setAiInput(event.target.value)}
            placeholder="Ask DreamCarz anything..."
            aria-label="Ask DreamCarz"
          />
          <button type="submit" aria-label="Send to DreamCarz Concierge" disabled={!aiInput.trim()}>
            <ArrowUp size={16} />
          </button>
        </form>
      }
      navigation={
        <>
          {sidebarLinks.slice(0, 1).map(renderLink)}
          <InstallDreamCarz />
          {operatingLinks.length > 0 && <><p>Workspaces</p>{operatingLinks.map(renderLink)}</>}
          <p>Driving</p>
          {sidebarLinks.slice(1, 6).map(renderLink)}
          <p>My account</p>
          {sidebarLinks.slice(6, 12).map(renderLink)}
          <p>Services</p>
          {sidebarLinks.slice(12).map(renderLink)}
          <div className="dc-account-rewards">
            <Link href="/dashboard/rewards">DreamCarz Value <ChevronRight size={14} /></Link>
            <p>Review eligible activity. Eligibility, release, redemption and availability rules apply.</p>
          </div>
        </>
      }
    >
        <main className="dc-account-content">
          {children}
          {location.startsWith("/dashboard/transactions") && transactionReference && <details className="mx-auto mt-8 max-w-3xl border-t border-gray-200 pt-5"><summary className="cursor-pointer text-sm font-semibold">Privacy options</summary><p className="mt-3 text-xs leading-5 text-gray-500">Need to change your mind about identity processing? Withdrawing consent pauses this transaction and routes it to manual review. You may also request record deletion; DreamCarz will first evaluate applicable legal and retention obligations.</p><div className="mt-3 flex flex-wrap gap-3"><button type="button" disabled={withdrawal.isPending} onClick={() => void withdrawIdentityConsent("identity_document")} className="text-xs font-semibold underline underline-offset-4 disabled:opacity-50">Withdraw license-document consent</button><button type="button" disabled={withdrawal.isPending} onClick={() => void withdrawIdentityConsent("identity_biometric")} className="text-xs font-semibold underline underline-offset-4 disabled:opacity-50">Withdraw biometric consent</button><button type="button" disabled={deletionRequest.isPending} onClick={() => void requestIdentityDeletion()} className="text-xs font-semibold underline underline-offset-4 disabled:opacity-50">Request identity-record deletion</button></div>{withdrawal.error && <p className="mt-3 text-xs text-red-600">{withdrawal.error.message}</p>}{deletionRequest.error && <p className="mt-3 text-xs text-red-600">{deletionRequest.error.message}</p>}</details>}
          {location.startsWith("/dashboard/transactions") && transactionReference && <RentalPricingPanel key={transactionReference} reference={transactionReference} />}
          {location.startsWith("/dashboard/transactions") && transactionReference && <PaymentMethodSetupLauncher reference={transactionReference} />}
          {location.startsWith("/dashboard/transactions") && transactionReference && <RentalConditionReportPanel reference={transactionReference} />}
          {location.startsWith("/dashboard/transactions") && transactionReference && <HandoffAcknowledgementPanel reference={transactionReference} />}
          {location.startsWith("/dashboard/transactions") && transactionReference && <TransactionDetailsPanel reference={transactionReference} />}
          {location.startsWith("/dashboard/transactions") && transactionReference && <TransactionStepAdvance reference={transactionReference} />}
          {location.startsWith("/dashboard/transactions") && transactionReference && <NativeAgreementPanel reference={transactionReference} />}
          {location.startsWith("/dashboard/transactions") && transactionReference && <SettlementStatementPanel reference={transactionReference} />}
        </main>
        <AIConcierge />
    </AccountFrame>
  );
}
