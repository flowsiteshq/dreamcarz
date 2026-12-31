import { readApplicationRentalPlan, rentalPlanMoney } from "@shared/applicationRentalPlan";
import { SignedAgreementDownload } from "@/components/DrawnSignaturePad";
import {isPickupMethod,methodLabel,pickupReference} from "@shared/pickupPayments";
import { CreditReportingSimulationPanel } from "@/components/CreditReportingSimulationPanel";
import { AdminTrustScorePanel } from "@/components/TrustScorePanel";
import { FleetTicketInventory } from "@/components/FleetTicketInventory";
import DashboardShell from "@/components/DashboardShell";
import { ConditionInspectionButton } from "@/components/ConditionInspection";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ClipboardCheck, CalendarCheck, Check, AlertTriangle, X, RefreshCw, ShieldCheck, FileText, Search, ArrowRight, Car, Users, Settings2, Wrench, BadgeDollarSign, Handshake } from "lucide-react";
import { useMemo, useState } from "react";
import { TransactionQuoteManager, RentalDepositReview } from "@/components/TransactionQuoteManager";
import { VehiclePassportManager } from "@/components/VehiclePassportManager";
import { FleetIncidentQueue } from "@/components/FleetIncidentQueue";
import { VehicleServiceLog } from "@/components/VehicleServiceLog";
import { MaintenanceCompletionControl } from "@/components/MaintenanceCompletionControl";
import { HandoffManager } from "@/components/HandoffManager";
import { PricingRuleManager } from "@/components/PricingRuleManager";
import { SubscriptionRateCardManager } from "@/components/SubscriptionRateCardManager";
import { RentalExtensionQueue } from "@/components/RentalExtensionQueue";
import { SettlementManager } from "@/components/SettlementManager";
import { EligibilityPolicyManager } from "@/components/EligibilityPolicyManager";
import { EligibilityReviewControl } from "@/components/EligibilityReviewControl";
import { SupportRequestQueue } from "@/components/SupportRequestQueue";
import { ReturnProcessingQueue } from "@/components/ReturnProcessingQueue";
import { LaunchReadiness } from "@/components/LaunchReadiness";
import { FleetPartnerAssignmentManager } from "@/components/FleetPartnerAssignmentManager";
import { DcpPolicyManager } from "@/components/DcpPolicyManager";
import { FleetOperationsCalendar } from "@/components/FleetOperationsCalendar";
import { FleetReadinessBoard } from "@/components/FleetReadinessBoard";
import { CustomerManagementPanel } from "@/components/CustomerManagementPanel";
import { AdministratorUserRoleManager } from "@/components/AdministratorUserRoleManager";
import { AdministratorCommunicationHistory } from "@/components/AdministratorCommunicationHistory";
import { AdministratorServiceNotice } from "@/components/AdministratorServiceNotice";
import { AdministratorAdditionalDriverReview } from "@/components/AdministratorAdditionalDriverReview";
import { MetaLeadAdsManager } from "@/components/MetaLeadAdsManager";
import { AppointmentManager } from "@/components/AppointmentManager";

function formatDate(value?: Date | string | null) {
  return value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Not submitted";
}

function maskedReference(value?: string | null) {
  return value ? `Recorded ••••${value.slice(-8)}` : "Not recorded";
}

type CommandCenterModule = {
  id: string;
  label: string;
  summary: string;
  detail: string;
  count?: number;
  icon: typeof Car;
};

function AdminCommandCenter({ navigateTo, applicationsAwaitingReview, reservationRequestsAwaitingReview, transactionCount, transactionExceptions }: { navigateTo: (id: string) => void; applicationsAwaitingReview: number; reservationRequestsAwaitingReview: number; transactionCount: number; transactionExceptions: number }) {
  const modules: CommandCenterModule[] = [
    { id: "admin-fleet", label: "Fleet", summary: "Vehicles, service, returns", detail: "Vehicle passports, service records, incidents, handoff, and return readiness.", icon: Car },
    { id: "admin-tickets", label: "Tickets", summary: "Citations and charge status", detail: "Capture tickets, match rentals, and review collection.", icon: FileText },
    { id: "admin-partners", label: "Partner Directory", summary: "Partner locations & assignments", detail: "Manage directory listings and fleet partner access.", icon: Handshake },
    { id: "admin-customers", label: "Customers", summary: "Accounts & communications", detail: "Review customer accounts and communication history.", icon: Users },
    { id: "admin-rentals", label: "Rentals & sales", summary: "Transaction console", detail: "Review rental and purchase records, signed agreements, and transaction documents.", count: transactionCount, icon: ClipboardCheck },
    { id: "admin-dcp", label: "DCP & pricing", summary: "Program governance", detail: "Approved plan and pricing-rule management. DCP monetary conversion and redemption stay unconfigured until program rules are approved.", icon: BadgeDollarSign },
    { id: "admin-reviews", label: "Review queue", summary: "Manual decisions", detail: "Identity, eligibility, reservation, and support exceptions remain human-reviewed.", count: applicationsAwaitingReview + reservationRequestsAwaitingReview + transactionExceptions, icon: ClipboardCheck },
    { id: "admin-operations", label: "Operations", summary: "Delivery & settlement", detail: "Handoff, extension, incident, settlement, and partner operations.", icon: Wrench },
    { id: "admin-roles", label: "Users & roles", summary: "Access administration", detail: "Manage operational roles and review immutable access-change history.", icon: Users },
  ];

  return <section className="border border-[#ded8cf] bg-[#fbfaf7] p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B8860B]">Administrator command center</p><h2 className="mt-1 text-2xl font-bold text-black" style={{ fontFamily: "var(--font-display)" }}>Run DreamCarz from one place.</h2><p className="mt-1 max-w-3xl text-[12px] leading-5 text-gray-500">A single control surface for fleet, customer, DCP governance, review, and operations. Provider actions, financial collection, and approval decisions remain separately controlled.</p></div><span className="inline-flex items-center gap-2 border border-gray-300 bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-gray-600"><Settings2 size={13} /> Administrator only</span></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">{modules.map(module => { const Icon = module.icon; return <button key={module.id} type="button" onClick={() => navigateTo(module.id)} className="group min-h-[164px] border border-gray-200 bg-white p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-black"><div className="flex items-center justify-between gap-2"><span className="flex h-8 w-8 items-center justify-center bg-black text-[#d3a63f]"><Icon size={15} /></span>{typeof module.count === "number" && <span className="text-xl font-bold text-black">{module.count}</span>}</div><p className="mt-5 text-[12px] font-bold text-black">{module.label}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#a46c18]">{module.summary}</p><p className="mt-3 text-[10px] leading-4 text-gray-500">{module.detail}</p></button>; })}</div>
  </section>;
}

function AdminTransactionEvidence({ detail }: { detail: any }) {
  const paymentEvents = detail.events.filter((event: any) => event.eventType.startsWith("payment") || event.eventType.startsWith("checkout") || event.eventType.includes("cocard"));
  return <section className="mt-5 grid gap-4 border-t border-gray-200 pt-5 lg:grid-cols-2"><div className="border border-gray-200 bg-[#fbfaf7] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Payment evidence</p><p className="mt-2 text-sm font-semibold capitalize text-black">{detail.transaction.paymentStatus.replaceAll("_", " ")}</p><div className="mt-3 space-y-1 text-[11px] leading-5 text-gray-600"><p>Provider: <span className="font-semibold text-black">{detail.transaction.paymentProvider || "Not configured"}</span></p><p>Gateway transaction: {maskedReference(detail.transaction.paymentProviderTransactionId)}</p><p>Authorization reference: {maskedReference(detail.transaction.paymentProviderAuthorizationId)}</p><p>Customer-vault reference: {maskedReference(detail.transaction.paymentProviderCustomerVaultId)}</p><p>Approved product SKU: {detail.transaction.cocardProductSku || "Not recorded"}</p></div><div className="mt-4 border-t border-gray-200 pt-3">{paymentEvents.length ? paymentEvents.map((event: any) => <p key={event.id} className="text-[10px] leading-5 text-gray-500">{event.eventType.replaceAll("_", " ")} · {formatDate(event.createdAt)} · {event.actorType}</p>) : <p className="text-[10px] leading-5 text-gray-400">No payment provider events have been recorded. Raw card data, customer billing data, client secrets, and webhook payloads are never displayed here.</p>}</div></div><div className="border border-gray-200 bg-[#fbfaf7] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Vehicle condition reports</p><div className="mt-3 space-y-3">{detail.conditionReports.length ? detail.conditionReports.map((report: any) => <article key={report.id} className="border border-gray-200 bg-white p-3"><div className="flex items-center justify-between gap-2"><p className="text-[11px] font-bold capitalize text-black">{report.stage} · {report.status}</p><p className="text-[10px] text-gray-500">{formatDate(report.createdAt)}</p></div><div className="mt-2 grid gap-1 text-[10px] leading-5 text-gray-600 sm:grid-cols-2"><p>Odometer: {report.odometerReading ?? "Not recorded"}</p><p>Fuel: {report.fuelLevel || "Not recorded"}</p></div>{report.notes && <p className="mt-2 text-[11px] leading-5 text-gray-600">{report.notes}</p>}{report.hasEvidence && <p className="mt-2 text-[10px] font-semibold text-gray-500">Secure photo evidence is referenced in this report.</p>}</article>) : <p className="text-[11px] leading-5 text-gray-400">No pickup or return condition reports have been submitted.</p>}</div></div></section>;
}

function NativeSignatureEvidence({ detail }: { detail: any }) {
  const nativeAgreements = detail.agreements.filter((agreement: any) => agreement.signingMethod === "native_attestation");
  if (!nativeAgreements.length) return null;
  return <section className="mt-5 border border-gray-200 bg-[#fbfaf7] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Native signature evidence</p><div className="mt-3 grid gap-3 md:grid-cols-2">{nativeAgreements.map((agreement: any) => <article key={agreement.id} className="border border-gray-200 bg-white p-3"><p className="text-[11px] font-bold capitalize text-black">{agreement.agreementType} · {agreement.version}</p><p className="mt-1 text-[10px] text-gray-600">Status: {agreement.status.replaceAll("_", " ")}</p><p className="mt-1 text-[10px] text-gray-600">Signer: {agreement.signerName || "Not signed"}</p><p className="mt-1 text-[10px] text-gray-600">Acknowledged: {formatDate(agreement.signerAcknowledgedAt)}</p><p className="mt-1 text-[10px] text-gray-600">Signed: {formatDate(agreement.signedAt)}</p><p className="mt-1 break-all text-[10px] text-gray-500">Integrity record: {agreement.signatureHash ? `••••${agreement.signatureHash.slice(-12)}` : "Not recorded"}</p></article>)}</div></section>;
}

function TransactionPricingApproval({ detail }: { detail: any }) {
  const utils = trpc.useUtils();
  const [pricingSummary, setPricingSummary] = useState(detail.transaction.pricingSnapshot || "");
  const [cocardProductSku, setCocardProductSku] = useState(detail.transaction.cocardProductSku || "");
  const savePricing = trpc.operations.setTransactionPricing.useMutation({ onSuccess: () => utils.operations.transactionDetail.invalidate({ reference: detail.transaction.reference }) });
  if (detail.transaction.currentStep !== "pricing") return null;
  return <section className="mt-5 border border-[#d8d1c4] bg-[#f7f5f0] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[#a46c18]">Pricing approval required</p><p className="mt-2 text-xs leading-5 text-gray-600">Enter only the verified transaction-specific rate, deposit, approved fee treatment, and any timing terms supplied by DreamCarz. This field does not calculate or invent charges.</p><textarea value={pricingSummary} onChange={event => setPricingSummary(event.target.value)} rows={4} placeholder="Record the approved vehicle-specific pricing summary here." className="mt-3 w-full border border-gray-300 bg-white p-3 text-xs leading-5 text-black outline-none focus:border-black" /><label className="mt-3 block text-[11px] font-semibold uppercase tracking-wide text-gray-600">CoCard Product Manager SKU<input value={cocardProductSku} onChange={event => setCocardProductSku(event.target.value)} placeholder="Exact merchant product SKU, if checkout is needed" className="mt-1 h-9 w-full border border-gray-300 bg-white px-3 text-xs text-black outline-none focus:border-black" /></label><p className="mt-2 text-[11px] leading-5 text-gray-500">Hosted CoCard checkout can use only a pre-existing merchant product SKU. Leave this blank only while payment setup is intentionally pending.</p><button type="button" disabled={savePricing.isPending || pricingSummary.trim().length < 5} onClick={() => savePricing.mutate({ reference: detail.transaction.reference, pricingSummary, cocardProductSku: cocardProductSku.trim() || undefined })} className="mt-3 h-9 bg-black px-3 text-[11px] font-semibold text-white disabled:opacity-50">{savePricing.isPending ? "Saving…" : "Record approved pricing"}</button>{savePricing.error && <p className="mt-2 text-[11px] text-red-600">{savePricing.error.message}</p>}</section>;
}

function NativeAgreementTemplateManager() {
  const { user } = useAuth();
  const templates = trpc.transactions.listAgreementTemplates.useQuery(undefined, { enabled: user?.role === "admin", refetchOnWindowFocus: false });
  const [agreementType, setAgreementType] = useState<"rental" | "purchase">("rental");
  const [version, setVersion] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [jurisdiction, setJurisdiction] = useState("Maryland");
  const [approvalReference, setApprovalReference] = useState("");
  const [legalReviewNotes, setLegalReviewNotes] = useState("");
  const [legalApprovalConfirmed, setLegalApprovalConfirmed] = useState(false);
  const activeRental = templates.data?.find(row => row.agreementType === "rental" && row.isActive);
  const sourceNeedsReview = /\[\[\s*REVIEW\s*:/i.test(content);
  const createTemplate = trpc.transactions.createAgreementTemplate.useMutation({ onSuccess: () => { templates.refetch(); setVersion(""); setTitle(""); setContent(""); setApprovalReference(""); setLegalApprovalConfirmed(false); } });
  if (user?.role !== "admin") return null;
  const submit = async () => {
    if (!legalApprovalConfirmed) return;
    await createTemplate.mutateAsync({ agreementType, version, title, content, jurisdiction, legalApprovalReference: approvalReference, legalReviewNotes: legalReviewNotes || undefined, legallyApproved: true, activate: true });
  };
  return <section className="mt-6 border border-[#ded8cf] bg-[#faf9f6] p-5 sm:p-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B8860B]">Native document controls</p><h3 className="mt-1 text-[16px] font-bold text-black">Agreement template manager</h3><p className="mt-1 max-w-3xl text-[12px] leading-5 text-gray-500">Existing signed agreements keep their original terms.</p></div>
    <div className="mt-4 rounded-lg border border-[#ded8cf] bg-white p-4">
      <p className="text-sm font-bold">Rental checkout and signing</p>
      <p className="mt-1 text-sm">{templates.isLoading ? "Checking agreement…" : templates.isError ? "Could not load agreements." : activeRental ? activeRental.title + " · " + activeRental.version + " · Active" : "No active rental agreement."}</p>
      {activeRental?.version === "charles-rental-2026.12-1" && <><p className="mt-2 text-xs">Dream Carz LLC business approval · Charles’s rental agreement and addendum. No further approval is needed for this version.</p><details className="mt-3"><summary>View agreement and addendum</summary><pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words text-sm">{activeRental.content}</pre></details></>}
    </div>
    <details className="mt-4"><summary>Create a different template</summary><div className="mt-5 grid gap-3 sm:grid-cols-4"><label className="text-[11px] font-semibold text-gray-600">Document type<select value={agreementType} onChange={event => setAgreementType(event.target.value as "rental" | "purchase")} className="mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-sm text-black"><option value="rental">Rental agreement</option><option value="purchase">Purchase agreement</option></select></label><label className="text-[11px] font-semibold text-gray-600">Immutable version<input value={version} onChange={event => setVersion(event.target.value)} placeholder="e.g., rental-2026.1" className="mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-sm font-normal text-black" /></label><label className="text-[11px] font-semibold text-gray-600">Document title<input value={title} onChange={event => setTitle(event.target.value)} placeholder="DreamCarz Rental Agreement" className="mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-sm font-normal text-black" /></label><label className="text-[11px] font-semibold text-gray-600">Jurisdiction<input value={jurisdiction} onChange={event => setJurisdiction(event.target.value)} placeholder="Maryland" className="mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-sm font-normal text-black" /></label></div><label className="mt-3 grid gap-1 text-[11px] font-semibold text-gray-600">Counsel approval reference<input value={approvalReference} onChange={event => setApprovalReference(event.target.value)} placeholder="Matter, version, or written approval reference" className="h-10 border border-gray-300 bg-white px-3 text-sm font-normal text-black" /></label><label className="mt-3 grid gap-1 text-[11px] font-semibold text-gray-600">Counsel review notes (optional)<textarea value={legalReviewNotes} onChange={event => setLegalReviewNotes(event.target.value)} rows={3} placeholder="Record the scope of counsel review, disclosure requirements, or exceptions. Do not paste customer data." className="border border-gray-300 bg-white p-3 text-sm font-normal leading-5 text-black" /></label><label className="mt-3 grid gap-1 text-[11px] font-semibold text-gray-600">Approved document content<textarea value={content} onChange={event => setContent(event.target.value)} rows={8} placeholder="Use {{CUSTOMER_NAME}}, {{VEHICLE_NAME}}, {{TRANSACTION_REFERENCE}}, and {{RENTAL_SCHEDULE}} for controlled transaction fields." className="border border-gray-300 bg-white p-3 text-sm font-normal leading-5 text-black" /></label><label className="mt-3 flex gap-2 text-[11px] leading-5 text-gray-600"><input checked={legalApprovalConfirmed} onChange={event => setLegalApprovalConfirmed(event.target.checked)} type="checkbox" className="mt-0.5 accent-black" />I confirm counsel has approved this exact language and the documented DreamCarz entity, jurisdiction, version, and signing workflow.</label><button type="button" disabled={createTemplate.isPending || !legalApprovalConfirmed || sourceNeedsReview || content.trim().length < 40} onClick={() => void submit()} className="mt-4 h-10 bg-black px-4 text-xs font-semibold text-white disabled:opacity-50">{createTemplate.isPending ? "Saving template…" : "Activate approved template"}</button>{createTemplate.error && <p className="mt-3 text-xs text-red-600">{createTemplate.error.message}</p>}</details><div className="mt-5 space-y-2 border-t border-gray-200 pt-4">{templates.data?.map(template => <div key={template.id} className="flex flex-wrap items-center justify-between gap-3 border border-gray-200 bg-white p-3"><div><p className="text-[12px] font-bold text-black">{template.title} <span className="font-normal text-gray-500">· {template.version}</span></p><p className="mt-1 text-[10px] text-gray-500">{template.agreementType} · {template.jurisdiction || "Jurisdiction not recorded"} · approval: {template.version === "charles-rental-2026.12-1" ? "Dream Carz LLC" : template.legalApprovalReference || "not recorded"}</p>{template.legalReviewNotes && <p className="mt-1 text-[10px] text-gray-500">Counsel note recorded</p>}</div><span className={template.isActive ? "bg-black px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white" : "border border-gray-300 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-gray-500"}>{template.isActive ? "Active" : "Archived"}</span></div>)}{!templates.isLoading && !templates.data?.length && <p className="text-[11px] text-gray-400">No approved native agreement template exists yet.</p>}</div></section>;
}

function PickupDepositReview({app}:{app:{id:number;status:string;pickupDepositMethod:string|null;pickupDepositVehicle:string|null;depositAmountCents:number|null;pickupDepositReceivedAt:Date|string|null}}) {
  const utils=trpc.useUtils();
  const [reference,setReference]=useState("");
  const [confirmed,setConfirmed]=useState(false);
  const record=trpc.operations.confirmPickupDeposit.useMutation({onSuccess:()=>utils.operations.getQueue.invalidate()});
  const {pickupDepositMethod:method,pickupDepositVehicle:vehicle,depositAmountCents:amount}=app;
  if(!isPickupMethod(method)||!amount||!vehicle) return null;
  return <section className="my-3 space-y-2 rounded-lg border p-4 text-sm">
    <p className="font-semibold">Deposit · ${amount/100} · {methodLabel(method)} · {vehicle.replaceAll("-"," ")}</p>
    {app.pickupDepositReceivedAt || record.isSuccess ? <strong>Deposit received</strong> : <>
      <p>Due at pickup. Verify this vehicle and the funds in the business account or cash drawer before release. A screenshot is insufficient.</p>
      {["submitted","under_review","approved"].includes(app.status) && <>
        <label className="block">Receipt reference only (5–64 letters, digits, underscores or hyphens)
          <input className="block border p-2" maxLength={64} value={reference} onChange={e=>{setReference(e.target.value);setConfirmed(false)}}/>
        </label>
        <label className="block"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I verified receipt of ${amount/100} by {methodLabel(method)} for this application.</label>
        <button type="button" className="rounded bg-black p-2 text-white disabled:opacity-40" disabled={!confirmed||!pickupReference(reference)||record.isPending}
          onClick={()=>record.mutate({id:app.id,method,vehicle,amount,receipt:reference,verified:true})}>Record deposit received</button>
        {record.error && <p role="alert">{record.error.message}</p>}
      </>}
    </>}
  </section>;
}

function RentToOwnInsuranceControls({ application, refresh }: { application: { id: number; status: string; insuranceBillingStatus: string; insuranceDailyConsentAt: unknown; insurancePaymentReady: unknown; insuranceCoverageThrough: string | null; pickupLocation: string | null }; refresh: () => void }) {
  const [reference, setReference] = useState("");
  const [through, setThrough] = useState(application.insuranceCoverageThrough || "");
  const [timezone, setTimezone] = useState<"America/Chicago" | "America/New_York">(/houston|texas/i.test(application.pickupLocation || "") ? "America/Chicago" : "America/New_York");
  const [confirmed, setConfirmed] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const provider = trpc.rentalOnboarding.depositProviderStatus.useQuery();
  const history = trpc.operations.rentToOwnInsuranceHistory.useQuery({ id: application.id }, { enabled: historyOpen });
  const activate = trpc.operations.activateRentToOwnInsurance.useMutation({ onSuccess: () => { setConfirmed(false); refresh(); } });
  const stop = trpc.operations.stopRentToOwnInsurance.useMutation({ onSuccess: refresh });
  const ready = provider.data?.insuranceReady && application.status === "approved" && Boolean(application.insurancePaymentReady) && Boolean(application.insuranceDailyConsentAt) && application.insuranceBillingStatus !== "manual_review";
  return <div className="mt-3 space-y-3 rounded-xl border border-gray-200 p-3 text-xs">
    <p className="font-bold text-black">$25/day insurance · {application.insuranceBillingStatus.replaceAll("_", " ")}</p>
    <p>Consent: {application.insuranceDailyConsentAt ? "Recorded" : "Pending"} · Secure payment: {application.insurancePaymentReady ? "Ready" : "Pending"} · Coverage through: {application.insuranceCoverageThrough || "Not confirmed"}</p>
    {!provider.data?.insuranceReady && <p className="text-amber-800">Automated billing disabled pending payment configuration and verification.</p>}
    {ready && <div className="space-y-2"><label className="block">Coverage confirmation reference (internal, no sensitive data)<input className="mt-1 w-full rounded-lg border p-2" value={reference} onChange={e => setReference(e.target.value)} /></label><label className="block">Confirmed coverage ends<input type="date" className="ml-2 rounded-lg border p-2" value={through} onChange={e => setThrough(e.target.value)} /></label><label>Pickup timezone<select className="ml-2 rounded-lg border p-2" value={timezone} onChange={e => setTimezone(e.target.value as typeof timezone)}><option value="America/Chicago">Central</option><option value="America/New_York">Eastern</option></select></label><label className="flex gap-2"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />I confirm active coverage and vehicle pickup; billing may begin today.</label><button type="button" disabled={!confirmed || reference.trim().length < 3 || !through || activate.isPending} onClick={() => activate.mutate({ id: application.id, coverageReference: reference, throughDate: through, timezone, confirmCoverageAndPickup: true })} className="rounded-full bg-black px-4 py-2 text-white disabled:opacity-40">Activate / update daily billing</button></div>}
    {(application.insuranceBillingStatus === "active" || application.insuranceBillingStatus === "manual_review") && <button type="button" disabled={stop.isPending} onClick={() => stop.mutate({ id: application.id })} className="rounded-full border border-red-300 px-4 py-2 text-red-700">Stop future charges (return / replacement / coverage end)</button>}
    {(activate.error || stop.error) && <p role="alert" className="text-red-700">{activate.error?.message || stop.error?.message}</p>}
    <button type="button" className="block underline" onClick={() => setHistoryOpen(!historyOpen)}>{historyOpen ? "Hide" : "View"} daily billing history</button>
    {historyOpen && (history.isLoading ? <p>Loading…</p> : history.isError ? <p>Unable to load history.</p> : history.data?.length ? history.data.map(item => <p key={item.id}>{item.billingDate} · ${(item.amountCents / 100).toFixed(2)} · {item.status}</p>) : <p>No billing attempts.</p>)}
  </div>;
}

export function AdminOperationsContent({ section, onNavigate, dashboardFocus }: {
  section?: string;
  onNavigate?: (section: string) => void;
  dashboardFocus?: {
    reference?: string;
    customerId?: number;
    ledgerUserId?: number;
    applicationId?: number;
    reservationId?: number;
  };
} = {}) {
  const activeSection = section ?? "admin-operations";
  const navigateTo = onNavigate ?? ((id: string) => window.location.assign(`/admin?section=${id.slice(6)}`));
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const queueQuery = trpc.operations.getQueue.useQuery(undefined, { enabled: user?.role === "admin" && (!section || ["admin-reviews", "admin-maintenance"].includes(activeSection)), refetchOnWindowFocus: false });
  const reviewApplication = trpc.operations.reviewApplication.useMutation({ onSuccess: () => utils.operations.getQueue.invalidate() });
  const reviewReservation = trpc.operations.reviewReservation.useMutation({ onSuccess: () => utils.operations.getQueue.invalidate() });
  const reviewServiceReport = trpc.operations.reviewServiceReport.useMutation({ onSuccess: () => utils.operations.getQueue.invalidate() });
  const partnerQuery = trpc.partners.adminList.useQuery(undefined, { enabled: user?.role === "admin" && activeSection === "admin-partners" });
  const setPartnerActive = trpc.partners.setActive.useMutation({ onSuccess: () => partnerQuery.refetch() });
  const [applicationNotes, setApplicationNotes] = useState<Record<number, string>>({});
  const [reservationNotes, setReservationNotes] = useState<Record<number, string>>({});
  const [showAllReviews, setShowAllReviews] = useState(false);
  const applicationId = showAllReviews ? undefined : dashboardFocus?.applicationId;
  const reservationId = showAllReviews ? undefined : dashboardFocus?.reservationId;
  const initialReference = activeSection === "admin-rentals" ? dashboardFocus?.reference : undefined;
  const [transactionSearch, setTransactionSearch] = useState(initialReference ?? "");
  const [selectedTransactionReference, setSelectedTransactionReference] = useState<string | null>(initialReference ?? null);
  const focusedTransaction = !!initialReference && initialReference === selectedTransactionReference;
  function changeTransactionSearch(query: string) {
    setTransactionSearch(query);
    setSelectedTransactionReference(null);
  }
  const transactionConsoleInput = useMemo(() => ({ query: transactionSearch.trim() || undefined }), [transactionSearch]);
  const transactionConsole = trpc.operations.transactionConsole.useQuery(transactionConsoleInput, { enabled: user?.role === "admin" && (!section || activeSection === "admin-rentals"), refetchOnWindowFocus: false });
  const transactionDetailInput = useMemo(() => ({ reference: selectedTransactionReference || "transaction-unselected" }), [selectedTransactionReference]);
  const transactionDetail = trpc.operations.transactionDetail.useQuery(transactionDetailInput, { enabled: user?.role === "admin" && activeSection === "admin-rentals" && Boolean(selectedTransactionReference), refetchOnWindowFocus: false });
  const updateTransactionStatus = trpc.operations.updateTransactionStatus.useMutation({ onSuccess: () => { utils.operations.transactionConsole.invalidate(); transactionDetail.refetch(); } });
  const openTransactionRecord = trpc.operations.getTransactionRecordLink.useMutation({ onSuccess: result => window.open(result.url, "_blank", "noopener,noreferrer") });

  if (user?.role !== "admin") {
    return <div className="rounded-3xl border border-gray-100 bg-white p-8 text-center"><ShieldCheck className="mx-auto mb-3 text-gray-300" size={28} /><h2 className="text-xl font-bold text-black" style={{ fontFamily: "var(--font-display)" }}>Administrator access required</h2><p className="mt-2 text-[13px] text-gray-400">This workspace is available only to DreamCarz administrators.</p></div>;
  }

  const applications = (queueQuery.data?.applications ?? []).filter(item => applicationId == null || item.id === applicationId);
  const reservations = (queueQuery.data?.reservations ?? []).filter(item => reservationId == null || item.id === reservationId);
  const serviceReports = queueQuery.data?.serviceReports ?? [];
  const applicationsAwaitingReview = applications.filter(item => item.agreementStatus==="signed" && item.hasSignedAgreement && ["submitted", "under_review", "needs_attention"].includes(item.status)).length;
  const reservationRequestsAwaitingReview = reservations.filter(item => ["submitted", "under_review", "change_requested"].includes(item.status)).length;
  const transactionRows = transactionConsole.data ?? [];
  const transactionExceptions = transactionRows.filter(item => ["manual_review", "verification_pending", "eligibility_review"].includes(item.status)).length;
  const selectedTransaction = transactionDetail.data?.transaction.reference === selectedTransactionReference
    ? transactionDetail.data : undefined;
  const directory = <CustomerManagementPanel initialUserId={dashboardFocus?.customerId} onReviewTransactions={query => {
    changeTransactionSearch(query);
    navigateTo("admin-rentals");
  }} />;
  const ledger = <AdminTrustScorePanel initialUserId={dashboardFocus?.ledgerUserId} />;

  return (
    <div className="space-y-6">
        {!section && (<AdminCommandCenter navigateTo={navigateTo} applicationsAwaitingReview={applicationsAwaitingReview} reservationRequestsAwaitingReview={reservationRequestsAwaitingReview} transactionCount={transactionRows.length} transactionExceptions={transactionExceptions} />)}


        {activeSection === "admin-customers" && (
          <section id="admin-customers" className="space-y-6 border border-[#ded8cf] bg-[#faf9f6] p-5 sm:p-6">
            {dashboardFocus?.ledgerUserId != null && ledger}
            {dashboardFocus?.customerId != null && directory}
            <CreditReportingSimulationPanel />
            {dashboardFocus?.ledgerUserId == null && ledger}
            {dashboardFocus?.customerId == null && directory}
            <AdministratorServiceNotice />
            <AdministratorCommunicationHistory />
          </section>
        )}
        {activeSection === "admin-roles" && <AdministratorUserRoleManager />}
        {activeSection === "admin-appointments" && <AppointmentManager />}
        {activeSection === "admin-rentals" && (
        <section id="admin-rentals" className="border border-[#ded8cf] bg-[#faf9f6] p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex items-center gap-2"><FileText size={17} className="text-[#B8860B]" /><h3 className="text-[16px] font-bold text-black">Transaction console</h3></div><p className="mt-1 text-[12px] text-gray-500">Private rental and purchase records, provider states, manual-review exceptions, and the immutable activity trail.</p></div><div className="border border-gray-200 bg-white px-3 py-2"><label className="flex items-center gap-2"><Search size={14} className="text-gray-400" /><input value={transactionSearch} onChange={event => changeTransactionSearch(event.target.value)} placeholder="Search reference, vehicle, customer…" className="w-52 bg-transparent text-[12px] outline-none" /></label></div></div>
          {focusedTransaction ? (
            <button type="button" className="mt-4 text-sm font-semibold underline" onClick={() => changeTransactionSearch("")}>Show all transactions</button>
          ) : <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="border border-gray-200 bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Open transactions</p><p className="mt-1 text-2xl font-bold text-black">{transactionRows.length}</p></div><div className="border border-gray-200 bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Manual exceptions</p><p className="mt-1 text-2xl font-bold text-[#a46c18]">{transactionExceptions}</p></div><div className="border border-gray-200 bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Provider integrations</p><p className="mt-1 text-xs font-semibold text-black">Configuration-gated</p></div></div>
          <div className="mt-5 overflow-x-auto border border-gray-200 bg-white"><table className="min-w-[860px] w-full text-left"><thead className="border-b border-gray-200 bg-[#f4f1eb]"><tr className="text-[10px] uppercase tracking-wider text-gray-500"><th className="px-4 py-3">Reference / customer</th><th className="px-4 py-3">Vehicle</th><th className="px-4 py-3">Lifecycle</th><th className="px-4 py-3">Verification</th><th className="px-4 py-3">Payment / agreement</th><th className="px-4 py-3"></th></tr></thead><tbody>{transactionRows.map(item => <tr key={item.id} className="border-b border-gray-100 last:border-0"><td className="px-4 py-3"><p className="text-[12px] font-bold text-black">{item.reference}</p><p className="text-[10px] text-gray-500">{item.customerName || "Customer"} · {item.customerEmail || "No email"}</p></td><td className="px-4 py-3 text-[12px] text-black">{item.vehicleName}<p className="mt-0.5 text-[10px] uppercase text-gray-500">{item.transactionType} · {item.membershipPlan || "No plan"}</p></td><td className="px-4 py-3"><span className="bg-black px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">{item.status.replaceAll("_", " ")}</span><p className="mt-1 text-[10px] text-gray-500">Step: {item.currentStep.replaceAll("_", " ")}</p></td><td className="px-4 py-3 text-[10px] text-gray-600">ID: {item.identityStatus.replaceAll("_", " ")}<br />License: {item.licenseStatus.replaceAll("_", " ")}<br />Eligibility: {item.eligibilityStatus.replaceAll("_", " ")}</td><td className="px-4 py-3 text-[10px] text-gray-600">Payment: {item.paymentStatus.replaceAll("_", " ")}<br />Agreement: {item.agreementStatus.replaceAll("_", " ")}<br />Insurance: {item.insuranceStatus.replaceAll("_", " ")}</td><td className="px-4 py-3"><button onClick={() => setSelectedTransactionReference(item.reference)} className="inline-flex items-center gap-1 text-[11px] font-bold text-black underline underline-offset-4">Review <ArrowRight size={12} /></button></td></tr>)}</tbody></table></div>
          {transactionConsole.isLoading && <p className="py-5 text-center text-[12px] text-gray-400">Loading transaction console…</p>}
          {!transactionConsole.isLoading && !transactionRows.length && <p className="py-5 text-center text-[12px] text-gray-400">No rental or purchase transactions match this search.</p>}
          </>}
          {selectedTransactionReference && transactionDetail.isLoading && <p role="status" className="py-5 text-sm">Loading transaction…</p>}
          {selectedTransactionReference && transactionDetail.isError && <p role="alert" className="py-5 text-sm text-red-700">{transactionDetail.error.message}</p>}
          {selectedTransaction && <div className="mt-5 border border-black bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#B8860B]">Selected transaction</p><h4 className="mt-1 text-lg font-bold text-black">{selectedTransaction.transaction.reference} · {selectedTransaction.transaction.vehicleName}</h4><p className="mt-1 text-[12px] text-gray-500">{selectedTransaction.customerName || "Customer"} · {selectedTransaction.customerEmail || "No email"}</p></div><button onClick={() => focusedTransaction ? changeTransactionSearch("") : setSelectedTransactionReference(null)} className="text-[11px] font-semibold underline underline-offset-4">Close</button></div><div className="mt-5 grid gap-4 lg:grid-cols-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Lifecycle control</p><div className="mt-2 flex flex-wrap gap-2"><button disabled={updateTransactionStatus.isPending} onClick={() => updateTransactionStatus.mutate({ reference: selectedTransaction.transaction.reference, nextStatus: "manual_review", note: "Administrator requested manual transaction review." })} className="border border-amber-300 px-3 py-2 text-[11px] font-semibold text-amber-800 disabled:opacity-50">Send to manual review</button>{selectedTransaction.transaction.status === "agreement_pending" && <button disabled={updateTransactionStatus.isPending} onClick={() => updateTransactionStatus.mutate({ reference: selectedTransaction.transaction.reference, nextStatus: "ready_for_pickup", note: "Agreement and operational conditions reviewed by administrator." })} className="bg-black px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-50">Ready for pickup / delivery</button>}{selectedTransaction.transaction.status === "ready_for_pickup" && <button disabled={updateTransactionStatus.isPending} onClick={() => updateTransactionStatus.mutate({ reference: selectedTransaction.transaction.reference, nextStatus: selectedTransaction.transaction.transactionType === "rental" ? "active_rental" : "completed", note: selectedTransaction.transaction.transactionType === "rental" ? "Vehicle handoff recorded by administrator." : "Purchase delivery recorded by administrator." })} className="bg-black px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-50">{selectedTransaction.transaction.transactionType === "rental" ? "Record pickup" : "Record delivery"}</button>}</div><p className="mt-2 text-[10px] leading-4 text-gray-500">All state changes are validated on the server and appended to the audit trail.</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Agreement & secure records</p><div className="mt-2 space-y-2">{selectedTransaction.agreements.map(agreement => <div key={agreement.id} className="flex items-center justify-between border border-gray-100 p-2"><span className="text-[11px] text-black">{agreement.agreementType} · {agreement.version} · {agreement.status}</span>{agreement.hasSignedDocument && <button onClick={() => openTransactionRecord.mutate({ transactionId: selectedTransaction.transaction.id, source: "agreement", recordId: agreement.id })} className="text-[10px] font-bold underline underline-offset-4">Open signed copy</button>}</div>)}{selectedTransaction.documents.map(document => <div key={document.id} className="flex items-center justify-between border border-gray-100 p-2"><span className="text-[11px] text-black">{document.documentType.replaceAll("_", " ")} · {document.status}</span><button onClick={() => openTransactionRecord.mutate({ transactionId: selectedTransaction.transaction.id, source: "document", recordId: document.id })} className="text-[10px] font-bold underline underline-offset-4">Open record</button></div>)}{!selectedTransaction.agreements.length && !selectedTransaction.documents.length && <p className="text-[11px] text-gray-400">No agreement or secure document is available yet.</p>}</div></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Audit trail</p><div className="mt-2 max-h-44 space-y-2 overflow-y-auto border border-gray-100 p-2">{selectedTransaction.events.map(event => <div key={event.id} className="border-b border-gray-100 pb-2 last:border-0"><p className="text-[10px] font-bold text-black">{event.eventType.replaceAll("_", " ")}</p><p className="text-[10px] text-gray-500">{formatDate(event.createdAt)} · {event.actorType}</p>{event.note && <p className="mt-0.5 text-[10px] text-gray-600">{event.note}</p>}</div>)}{!selectedTransaction.events.length && <p className="text-[11px] text-gray-400">No audit events recorded.</p>}</div></div></div>{openTransactionRecord.error && <p className="mt-3 text-[11px] text-red-600">{openTransactionRecord.error.message}</p>}{updateTransactionStatus.error && <p className="mt-3 text-[11px] text-red-600">{updateTransactionStatus.error.message}</p>}</div>}
          {selectedTransaction && <AdminTransactionEvidence detail={selectedTransaction} />}
          {selectedTransaction?.transaction.transactionType==="rental" && <ConditionInspectionButton key={selectedTransaction.transaction.reference} target={{type:"transaction",reference:selectedTransaction.transaction.reference}} staff/>}
          {selectedTransaction && <NativeSignatureEvidence detail={selectedTransaction} />}
          {selectedTransaction && <EligibilityReviewControl reference={selectedTransaction.transaction.reference} vehicleId={selectedTransaction.transaction.vehicleId} onRecorded={() => { void transactionDetail.refetch(); void utils.operations.transactionConsole.invalidate(); }} />}
          {selectedTransaction && selectedTransaction.transaction.transactionType !== "rental" && <TransactionPricingApproval detail={selectedTransaction} />}
          {selectedTransaction && <TransactionQuoteManager detail={selectedTransaction} />}
          {selectedTransaction && <RentalDepositReview detail={selectedTransaction} />}
        </section>
        )}
        {activeSection === "admin-documents" && (
          <section id="admin-documents" className="space-y-4">
            <NativeAgreementTemplateManager />
            <button type="button" onClick={() => navigateTo("admin-rentals")} className="inline-flex min-h-10 items-center gap-2 border border-gray-300 bg-white px-4 text-sm font-semibold">
              Open signed agreements and transaction documents <ArrowRight size={15} />
            </button>
          </section>
        )}
        {activeSection === "admin-tickets" && <FleetTicketInventory />}
        {activeSection === "admin-integrations" && <MetaLeadAdsManager />}
        {activeSection === "admin-dcp" && <><DcpPolicyManager /><PricingRuleManager /><SubscriptionRateCardManager /></>}
        {activeSection === "admin-operations" && <>
          <LaunchReadiness />
          <FleetOperationsCalendar />
          <HandoffManager />
          <RentalExtensionQueue />
          <ReturnProcessingQueue />
          <SettlementManager />
          <SupportRequestQueue />
        </>}
        {activeSection === "admin-maintenance" && <>
          <section id="admin-maintenance" className="scroll-mt-6 space-y-6 border border-[#ded8cf] bg-[#faf9f6] p-5 sm:p-6">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B8860B]">Preventive maintenance</p><h3 className="mt-1 text-lg font-bold text-black">Plan, inspect, and close vehicle service.</h3><p className="mt-1 max-w-3xl text-[12px] leading-5 text-gray-500">Record target service dates, operational inspections, and maintenance completion. These internal controls never dispatch work, change customer charges, or release a vehicle automatically.</p></div>
          <VehicleServiceLog />
          <MaintenanceCompletionControl />
        </section>
        <section className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2"><AlertTriangle size={17} className="text-[#B8860B]" /><h3 className="text-[16px] font-bold text-black">Service & incident reports</h3></div>
          {serviceReports.length ? <div className="space-y-3">{serviceReports.map(report => <div key={report.id} className="rounded-2xl border border-gray-100 p-4"><div className="flex justify-between gap-3"><div><p className="text-[14px] font-bold text-black">{report.category} · {report.vehicleName}</p><p className="text-[11px] text-gray-400">{report.reference} · {report.memberName || "Member"} · {formatDate(report.createdAt)}</p></div><span className="text-[10px] font-bold uppercase text-red-600">{report.urgency} · {report.status.replaceAll("_", " ")}</span></div><p className="mt-3 text-[12px] text-gray-600">{report.description}</p>{report.history.length ? <div className="mt-3 border-l-2 border-gray-100 pl-3">{report.history.map(event => <div key={event.id} className="mb-2 last:mb-0"><p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">{event.status.replaceAll("_", " ")} · {formatDate(event.createdAt)}</p>{event.note && <p className="mt-0.5 text-[11px] text-gray-500">{event.note}</p>}</div>)}</div> : null}<div className="mt-3 flex gap-2"><button onClick={() => reviewServiceReport.mutate({ id: report.id, status: "under_review" })} className="rounded-full bg-black px-3 py-2 text-[11px] font-semibold text-white">Review</button><button onClick={() => reviewServiceReport.mutate({ id: report.id, status: "assigned" })} className="rounded-full border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-800">Assign</button><button onClick={() => reviewServiceReport.mutate({ id: report.id, status: "resolved" })} className="rounded-full border border-green-200 px-3 py-2 text-[11px] font-semibold text-green-700">Resolve</button></div></div>)}</div> : <p className="py-8 text-center text-[13px] text-gray-400">No service or incident reports have been submitted yet.</p>}
        </section>
        </>}
        {activeSection === "admin-reviews" && <>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B8860B]">DreamCarz operations</p>
            <h2 className="mt-1 text-2xl font-bold text-black" style={{ fontFamily: "var(--font-display)" }}>Member review queue</h2>
            <p className="mt-1 text-[13px] text-gray-400">Approve rental readiness, guide members who need attention, and confirm vehicle requests.</p>
          </div>
          <button onClick={() => queueQuery.refetch()} className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-[12px] font-semibold text-black hover:border-gray-400"><RefreshCw size={13} className={queueQuery.isFetching ? "animate-spin" : ""} /> Refresh</button>
        </div>

        {applicationId != null || reservationId != null ? (
          <button type="button" className="text-sm font-semibold underline" onClick={() => setShowAllReviews(true)}>Show all reviews</button>
        ) : <>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-black p-5 text-white"><p className="text-[10px] uppercase tracking-wider text-white/50">Applications to review</p><p className="mt-2 text-3xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{applicationsAwaitingReview}</p><p className="mt-1 text-[11px] text-white/50">Rental Setup submissions</p></div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5"><p className="text-[10px] uppercase tracking-wider text-gray-400">Vehicle requests</p><p className="mt-2 text-3xl font-bold text-black" style={{ fontFamily: "var(--font-display)" }}>{reservationRequestsAwaitingReview}</p><p className="mt-1 text-[11px] text-gray-400">Awaiting availability review</p></div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5"><p className="text-[10px] uppercase tracking-wider text-gray-400">Approved members</p><p className="mt-2 text-3xl font-bold text-black" style={{ fontFamily: "var(--font-display)" }}>{applications.filter(item => item.status === "approved").length}</p><p className="mt-1 text-[11px] text-gray-400">Eligible for requests</p></div>
        </div>

          <EligibilityPolicyManager />
          <AdministratorAdditionalDriverReview />
        </>}
        {queueQuery.isError && <p role="alert" className="text-sm text-red-700">{queueQuery.error.message}</p>}
        {reservationId == null && <section className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2"><ClipboardCheck size={17} className="text-[#B8860B]" /><h3 className="text-[16px] font-bold text-black">Rental Setup approvals</h3></div>
          {queueQuery.isLoading ? <p className="py-8 text-center text-[13px] text-gray-400">Loading applications…</p> : applications.length ? <div className="space-y-4">{applications.map((application) => (
            <div key={application.id} className="rounded-2xl border border-gray-100 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[14px] font-bold text-black">{application.memberName || "Member"}</p><p className="text-xs font-semibold text-gray-600">{application.applicationType === "rent_to_own" ? "Rent to own" : "Rental"}</p><p className="text-[11px] text-gray-400">{application.memberEmail || "No email"} · Submitted {formatDate(application.submittedAt)}</p></div><span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-600">{application.status.replaceAll("_", " ")}</span></div>
              <div className="mt-3 grid gap-2 text-[12px] text-gray-500 sm:grid-cols-3"><p>Identity: <span className="font-semibold text-black">{application.identityVerificationStatus.replaceAll("_", " ")}</span></p><p>Requested: <span className="font-semibold text-black">{application.requestedStartDate || "—"}</span></p><p>Pickup: <span className="font-semibold text-black">{application.pickupLocation || "—"}</span></p></div>
              {(() => {const plan=readApplicationRentalPlan(application.rentalPlanSnapshot);return plan?<section className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700"><p className="font-bold text-black">Requested rental plan · {plan.vehicleName}</p><p className="mt-1">{plan.startDate} → {plan.endDate} · {plan.days} day(s) · {plan.planId==="unlimited"?"Unlimited miles":plan.planLabel}</p><p className="mt-1">Rental: {plan.rentalSubtotalCents==null?"Quote required":rentalPlanMoney(plan.rentalSubtotalCents)} · Insurance: {rentalPlanMoney(plan.insuranceTotalCents)} · Deposit: {rentalPlanMoney(plan.depositCents)}</p><p className="mt-1 font-semibold">Estimated combined total before taxes/fees: {plan.estimatedCombinedCents==null?"Quote required":rentalPlanMoney(plan.estimatedCombinedCents)}</p></section>:null;})()}
              {application.applicationType === "rent_to_own" && <p className="mt-3 rounded-xl bg-gray-50 p-3 text-xs text-gray-700">Insurance: {application.insuranceChoice === "own_insurance" ? `${application.insuranceCarrier || "Carrier pending"} · Expires ${application.insuranceExpiry || "—"} · Coverage verification pending` : application.insuranceChoice === "needs_insurance" ? "Needs DreamCarz-arranged insurance · $25/day, coverage confirmation pending" : "Not yet provided"}</p>}
              {application.applicationType === "rent_to_own" && <div className="mt-2 grid gap-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-700 sm:grid-cols-2"><p>Do not request a credit report for this rent-to-own application.</p>{application.pickupDepositMethod ? <PickupDepositReview key={application.id} app={application}/> : <p>Security deposit: {application.depositConsentAt || application.depositHoldVerifiedAt ? "$" + ((application.depositAmountCents ?? 30000) / 100) + (application.depositHoldVerifiedAt ? " authorization verified" : " requested · not confirmed") : "Not requested"}</p>}</div>}
              {application.applicationType === "rent_to_own" && application.insuranceChoice === "needs_insurance" && <RentToOwnInsuranceControls application={application} refresh={() => void queueQuery.refetch()} />}
              <div className="mt-3 rounded-xl border p-3 text-sm"><p className="font-semibold">Rental agreement · {application.agreementStatus==="signed"&&application.hasSignedAgreement?"Signed":"Awaiting customer signature"}</p>{application.agreementSignedAt && <p className="text-xs text-gray-600">Signed {formatDate(application.agreementSignedAt)}</p>}{application.agreementStatus==="signed"&&application.hasSignedAgreement?<SignedAgreementDownload application id={application.id}/>:<p className="text-xs text-gray-600">Review is available after the customer signs and submits the application.</p>}</div>
              {application.applicationType==="rent_to_own" && application.status==="approved" && application.agreementStatus==="signed" && application.hasSignedAgreement && <ConditionInspectionButton target={{type:"application",applicationId:application.id}} staff/>}
              <textarea value={applicationNotes[application.id] ?? application.reviewNote ?? ""} onChange={event => setApplicationNotes(current => ({ ...current, [application.id]: event.target.value }))} placeholder="Optional member-facing review note" rows={2} className="mt-3 w-full rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-[12px] outline-none focus:border-gray-300" />
              <div className="mt-3 flex flex-wrap gap-2"><button disabled={application.agreementStatus!=="signed"||!application.hasSignedAgreement||!["submitted","under_review","needs_attention","approved"].includes(application.status)||reviewApplication.isPending} onClick={() => reviewApplication.mutate({ id: application.id, status: "approved", reviewNote: applicationNotes[application.id] })} className="inline-flex items-center gap-1.5 rounded-full bg-black px-3.5 py-2 text-[11px] font-semibold text-white"><Check size={12} /> Approve</button><button disabled={application.agreementStatus!=="signed"||!application.hasSignedAgreement||!["submitted","under_review","needs_attention","approved"].includes(application.status)||reviewApplication.isPending} onClick={() => reviewApplication.mutate({ id: application.id, status: "needs_attention", reviewNote: applicationNotes[application.id] })} className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 px-3.5 py-2 text-[11px] font-semibold text-amber-800"><AlertTriangle size={12} /> Needs Attention</button><button disabled={application.agreementStatus!=="signed"||!application.hasSignedAgreement||!["submitted","under_review","needs_attention","approved"].includes(application.status)||reviewApplication.isPending} onClick={() => reviewApplication.mutate({ id: application.id, status: "declined", reviewNote: applicationNotes[application.id] })} className="inline-flex items-center gap-1.5 rounded-full border border-red-100 px-3.5 py-2 text-[11px] font-semibold text-red-600"><X size={12} /> Decline</button></div>
            </div>))}</div> : <p className="py-8 text-center text-[13px] text-gray-400">{applicationId != null ? "The selected application is unavailable." : "No rental applications have been submitted yet."}</p>}
        </section>}

        {applicationId == null && <section className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2"><CalendarCheck size={17} className="text-[#B8860B]" /><h3 className="text-[16px] font-bold text-black">Vehicle request review</h3></div>
          {queueQuery.isLoading ? <p className="py-8 text-center text-[13px] text-gray-400">Loading vehicle requests…</p> : reservations.length ? <div className="space-y-4">{reservations.map((reservation) => (
            <div key={reservation.id} className="rounded-2xl border border-gray-100 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[14px] font-bold text-black">{reservation.vehicleName}</p><p className="text-[11px] text-gray-400">{reservation.reference} · {reservation.memberName || "Member"} · {reservation.memberEmail || "No email"}</p></div><span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-600">{reservation.status.replaceAll("_", " ")}</span></div><div className="mt-3 grid gap-2 text-[12px] text-gray-500 sm:grid-cols-3"><p>Dates: <span className="font-semibold text-black">{reservation.requestedStartDate} – {reservation.requestedEndDate}</span></p><p>Pickup: <span className="font-semibold text-black">{reservation.pickupLocation}</span></p><p>Phone: <span className="font-semibold text-black">{reservation.contactPhone}</span></p></div>{reservation.notes && <p className="mt-3 rounded-xl bg-gray-50 px-3 py-2 text-[12px] text-gray-500">Member note: {reservation.notes}</p>}<textarea value={reservationNotes[reservation.id] ?? reservation.reviewNote ?? ""} onChange={event => setReservationNotes(current => ({ ...current, [reservation.id]: event.target.value }))} placeholder="Optional member-facing availability note" rows={2} className="mt-3 w-full rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-[12px] outline-none focus:border-gray-300" /><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => reviewReservation.mutate({ id: reservation.id, status: "confirmed", reviewNote: reservationNotes[reservation.id] })} className="inline-flex items-center gap-1.5 rounded-full bg-black px-3.5 py-2 text-[11px] font-semibold text-white"><Check size={12} /> Confirm</button><button onClick={() => reviewReservation.mutate({ id: reservation.id, status: "change_requested", reviewNote: reservationNotes[reservation.id] })} className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 px-3.5 py-2 text-[11px] font-semibold text-amber-800"><AlertTriangle size={12} /> Request Change</button><button onClick={() => reviewReservation.mutate({ id: reservation.id, status: "declined", reviewNote: reservationNotes[reservation.id] })} className="inline-flex items-center gap-1.5 rounded-full border border-red-100 px-3.5 py-2 text-[11px] font-semibold text-red-600"><X size={12} /> Decline</button></div></div>))}</div> : <p className="py-8 text-center text-[13px] text-gray-400">{reservationId != null ? "The selected reservation is unavailable." : "No vehicle requests have been submitted yet."}</p>}
        </section>}
        </>}
        {activeSection === "admin-fleet" && <>
          <FleetReadinessBoard />
          <VehiclePassportManager />
          <FleetIncidentQueue />
        </>}
        {activeSection === "admin-partners" && <>
        <section className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-6"><div className="mb-4 flex items-center justify-between"><h3 className="text-[16px] font-bold text-black">Partner directory</h3><span className="text-[11px] text-gray-400">{partnerQuery.data?.length || 0} listings</span></div><div className="space-y-2">{partnerQuery.isLoading ? <p className="py-6 text-sm text-gray-500">Loading partner listings…</p> : partnerQuery.isError ? <p role="alert" className="text-sm text-red-700">{partnerQuery.error.message}</p> : partnerQuery.data?.length ? partnerQuery.data.map(partner => <div key={partner.id} className="flex items-center justify-between rounded-2xl bg-gray-50 p-3"><div><p className="text-[12px] font-bold text-black">{partner.name}</p><p className="text-[10px] text-gray-400">{partner.category} · {partner.city}, {partner.state}</p></div><button type="button" disabled={setPartnerActive.isPending} onClick={() => setPartnerActive.mutate({ id: partner.id, isActive: !Boolean(partner.isActive) })} className="rounded-full border border-gray-200 px-3 py-1.5 text-[10px] font-semibold text-black">{partner.isActive ? "Deactivate" : "Activate"}</button></div>) : <p className="text-[12px] text-gray-400">No managed partner listings yet.</p>}</div>{setPartnerActive.error && <p role="alert" className="mt-3 text-sm text-red-700">{setPartnerActive.error.message}</p>}</section>
          <FleetPartnerAssignmentManager />
        </>}
    </div>
  );
}

export default function AdminOperations() {
  return <DashboardShell title="Operations"><AdminOperationsContent /></DashboardShell>;
}
