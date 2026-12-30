import { assignedPickup, matchesPickup } from "@shared/vehiclePickup";
import { DrawnSignaturePad, SignedAgreementDownload } from "@/components/DrawnSignaturePad";
import { validDrawnSignature, type DrawnSignature } from "@shared/drawnSignature";
import { eligiblePickupVehicle, isPickupMethod, methodLabel, pickupMethods, pickupLabels, type PickupMethod } from "@shared/pickupPayments";
import { vehiclePreferences as readVehiclePreferences, withVehiclePreferences } from "@/lib/vehiclePreferences";
import { CreditBuilderChoice } from "@/components/CreditBuilderChoice";
import { creditBuilderDepositCents } from "@shared/creditBuilder";
import { rentalMileagePlans, mileageTermsText, readMileageTerms, type RentalMileagePlan } from "@shared/rentalCheckout";
import { applicationRentalPlanEstimate, readApplicationRentalPlan, rentalPlanMoney, type ApplicationRentalPlan } from "@shared/applicationRentalPlan";
import DashboardShell, { loadCoCardCheckout } from "@/components/DashboardShell";
import { AwsFaceLivenessCheck } from "@/components/AwsFaceLivenessCheck";
import type { AwsCredentials } from "@aws-amplify/ui-react-liveness";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarDays,
  CarFront,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  Fingerprint,
  Home,
  Loader2,
  LockKeyhole,
  MapPin,
  Phone,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, Redirect } from "wouter";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { ConditionInspectionButton } from "@/components/ConditionInspection";
import {
  RENTAL_CONSENT_COPY,
  RENTAL_ONBOARDING_REQUIREMENTS,
  RENTAL_ONBOARDING_STEPS,
  RENT_TO_OWN_INSURANCE_DAILY_CENTS,
  RTO_DEPOSIT_CENTS,
  rtoDailyInsuranceConsent,
  RTO_APPLICATION_POLICY,
  rtoDepositConsent,
  validateRentToOwnInsurance,
  type RentToOwnInsuranceChoice,
  type RentalDocumentType,
} from "@shared/rentalOnboarding";
import { findLegacyRentalContinuation } from "@shared/legacyRentalHandoff";

type FormState = {
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  dateOfBirth: string;
  licenseState: string;
  licenseClass: string;
  licenseExpiresOn: string;
  drivingExperience: string;
  recentClaims: string;
  insuranceChoice: RentToOwnInsuranceChoice | "";
  insuranceCarrier: string;
  insurancePolicyLastFour: string;
  insuranceExpiry: string;
  preferredVehicleClasses: string[];
  rentalPurpose: string;
  pickupLocation: string;
  requestedStartDate: string;
  requestedEndDate: string;
};

const blankForm: FormState = {
  phone: "",
  addressLine1: "",
  city: "",
  state: "MD",
  postalCode: "",
  dateOfBirth: "",
  licenseState: "MD",
  licenseClass: "Class C",
  licenseExpiresOn: "",
  drivingExperience: "",
  recentClaims: "None",
  insuranceChoice: "",
  insuranceCarrier: "",
  insurancePolicyLastFour: "",
  insuranceExpiry: "",
  preferredVehicleClasses: [],
  rentalPurpose: "",
  pickupLocation: "DreamCarz Maryland · 4500 Forbes Blvd, Lanham, MD 20706",
  requestedStartDate: "",
  requestedEndDate: "",
};

const vehiclePreferences = ["Value", "Luxury", "Performance", "Supercar", "Electric", "SUV"];

const documentLabels: Record<RentalDocumentType, { label: string; helper: string; icon: typeof FileText }> = {
  license_front: {
    label: "Driver's license — front",
    helper: "Make sure your name, photo, and expiration are clear.",
    icon: FileText,
  },
  license_back: {
    label: "Driver's license — back",
    helper: "Optional, but helps our team complete review faster.",
    icon: BadgeCheck,
  },
  live_selfie: {
    label: "Amazon Face Liveness camera check",
    helper: "Complete the guided Amazon Face Liveness camera check.",
    icon: ScanFace,
  },
};

function calculateAge(dateOfBirth: string) {
  if (!dateOfBirth) return 0;
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const month = today.getMonth() - birth.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

function fieldError(condition: boolean, message: string) {
  return condition ? null : message;
}

function DepositVehicleGallery({value, locked, disabled, onSelect, location}: {
  location: string;
  value: string;
  locked: boolean;
  disabled: boolean;
  onSelect: (id: string) => void;
}) {
  const vehicles = confirmedInventory.filter(v => eligiblePickupVehicle(v.id) && matchesPickup(v.id, location) && (!locked || v.id === value));
  return <fieldset disabled={disabled || locked} className="min-w-0">
    <legend className="mb-2 font-bold">{locked ? "Selected vehicle" : "Choose your vehicle"}</legend>
    <div className="dc-deposit-gallery">
      {vehicles.map(v => <label key={v.id} data-selected={value === v.id}>
        <input type="radio" name="depositVehicle" value={v.id} checked={value === v.id}
          onChange={() => onSelect(v.id)} />
        <img src={v.image} alt="" width={320} height={240} decoding="async" />
        <span>
          <small>{v.year} · {v.color}</small>
          <strong>{v.make} {v.model}</strong>{assignedPickup(v.id) && <small>Lanham, MD</small>}
        </span>
      </label>)}
    </div>
    <style>{`
      .dc-deposit-gallery {
        display:grid; gap:10px;
        grid-template-columns:repeat(auto-fit,minmax(min(112px,100%),1fr));
      }
      .dc-deposit-gallery label {
        position:relative; min-width:0; overflow:hidden; border:1px solid #dedfe4;
        background:white; border-radius:14px; cursor:pointer; color:#151821;
      }
      .dc-deposit-gallery label:only-child {max-width:280px}
      .dc-deposit-gallery label[data-selected=true] {
        border-color:#ad102b; box-shadow:0 0 0 1px #ad102b; background:#fff4f5;
      }
      .dc-deposit-gallery label:focus-within {outline:2px solid #151821; outline-offset:3px}
      .dc-deposit-gallery input[type=radio] {
        position:absolute; top:6px; right:6px; width:17px; height:17px;
        margin:0; accent-color:#ad102b; cursor:inherit;
      }
      .dc-deposit-gallery img {display:block; width:100%; aspect-ratio:4/3; height:auto; object-fit:contain}
      .dc-deposit-gallery span {display:block; padding:9px; line-height:1.25; overflow-wrap:anywhere}
      .dc-deposit-gallery small {display:block; font-size:12px; color:#535968}
      .dc-deposit-gallery strong {display:block; margin-top:3px; font-size:14px; font-weight:700}
    `}</style>
  </fieldset>;
}

function RentalPlanBreakdown({plan}:{plan:ApplicationRentalPlan}) {
  return <div className="mt-4 space-y-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm">
    <div className="flex justify-between gap-3"><span>Rental period</span><strong>{plan.days} {plan.days===1?"day":"days"}</strong></div>
    <div className="flex justify-between gap-3"><span>Return date</span><strong>{plan.endDate}</strong></div>
    <div className="flex justify-between gap-3"><span>Mileage</span><strong>{plan.planLabel}</strong></div>
    {readMileageTerms(plan.mileageTerms)&&<p className="text-xs text-gray-600">{mileageTermsText(plan.mileageTerms!)} Usage charges are separate from the upfront estimate.</p>}
    <div className="flex justify-between gap-3"><span>Published daily rate</span><strong>{rentalPlanMoney(plan.dailyRateCents)}</strong></div>
    {plan.days===3 && <p className="text-xs text-gray-600">The published three-day surcharge is included in the rental subtotal.</p>}
    <div className="flex justify-between gap-3"><span>Rental subtotal</span><strong>{plan.rentalSubtotalCents==null?"Quote required":rentalPlanMoney(plan.rentalSubtotalCents)}</strong></div>
    {plan.insuranceDailyCents>0 && <div className="flex justify-between gap-3"><span>DreamCarz-arranged insurance · {rentalPlanMoney(plan.insuranceDailyCents)}/day</span><strong>{rentalPlanMoney(plan.insuranceTotalCents)}</strong></div>}
    <div className="flex justify-between gap-3 border-t border-gray-200 pt-3"><span>Estimated rental charges</span><strong>{plan.estimatedChargesCents==null?"Quote required":rentalPlanMoney(plan.estimatedChargesCents)}</strong></div>
    <div className="flex justify-between gap-3"><span>Separate refundable deposit</span><strong>{rentalPlanMoney(plan.depositCents)}</strong></div>
    <div className="flex items-center justify-between gap-3 rounded-xl bg-black p-4 text-white"><span className="font-semibold">Estimated total incl. deposit</span><strong className="text-xl tabular-nums">{plan.estimatedCombinedCents==null?"Quote required":rentalPlanMoney(plan.estimatedCombinedCents)}</strong></div>
    <p className="text-xs leading-5 text-gray-600">Taxes and applicable fees are not included. The deposit may be a separate card hold or refundable pickup payment. DreamCarz will confirm the final amount, coverage and availability before pickup.{plan.rentalSubtotalCents==null?" Your requested duration is saved; DreamCarz will confirm its price.":""}</p>
  </div>;
}
function ApplicationRentalPlanPanel({application,selectedVehicleId,depositCents}:{application:any;selectedVehicleId:string|null;depositCents:number}) {
  const utils=trpc.useUtils();
  const saved=useMemo(()=>readApplicationRentalPlan(application?.rentalPlanSnapshot),[application?.rentalPlanSnapshot]);
  const [vehicleId,setVehicleId]=useState<string>(saved?.vehicleId||application?.pickupDepositVehicle||selectedVehicleId||"");
  const [startDate,setStartDate]=useState<string>(saved?.startDate||application?.requestedStartDate||"");
  const [days,setDays]=useState<number>(saved?.days||0);
  const [planId,setPlanId]=useState<RentalMileagePlan| "">(saved?.planId||"");
  const [editing,setEditing]=useState(!saved);
  const [message,setMessage]=useState("");
  const save=trpc.rentalOnboarding.saveApplicationRentalPlan.useMutation({onSuccess:async()=>{setEditing(false);setMessage("Rental details saved.");await utils.rentalOnboarding.getApplication.invalidate({applicationType:"rent_to_own"});}});
  useEffect(()=>{if(saved){setVehicleId(saved.vehicleId);setStartDate(saved.startDate);setDays(saved.days);setPlanId(saved.planId);setEditing(false);}else{setEditing(true);if(application?.requestedStartDate)setStartDate(application.requestedStartDate);}},[application?.rentalPlanSnapshot,application?.requestedStartDate]);
  const locked=application?.agreementStatus==="signed"&&!!saved;
  const existingVehicle=confirmedInventory.find(v=>v.id===(application?.pickupDepositVehicle||selectedVehicleId))?.id;
  const vehicles=confirmedInventory.filter(v=>(!existingVehicle||v.id===existingVehicle)&&matchesPickup(v.id,application?.pickupLocation));
  const vehicle=confirmedInventory.find(v=>v.id===vehicleId);
  const estimate=vehicle&&planId?applicationRentalPlanEstimate({vehicleId,vehicleName:vehicle.year+" "+vehicle.make+" "+vehicle.model,planId,startDate,days,insuranceDailyCents:application?.insuranceChoice==="needs_insurance"?RENT_TO_OWN_INSURANCE_DAILY_CENTS:0,depositCents}):null;
  const showSaved=!!saved&&(!editing||locked);
  return <section className="rounded-2xl border border-gray-200 bg-white p-5">
    <div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-black">Your rental plan & estimated total</h3><p className="mt-1 text-xs leading-5 text-gray-600">Select your vehicle, rental period and mileage package before signing.</p></div>{showSaved&&!locked&&<button type="button" className="text-xs font-semibold underline" onClick={()=>{setMessage("");setEditing(true)}}>Edit</button>}</div>
    {application?.agreementStatus==="signed"&&!saved&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">You may save these requested rental details for staff review. Your previously signed agreement remains unchanged.</p>}
    {showSaved ? <><p className="mt-4 text-sm font-bold">{saved!.vehicleName}</p><p className="mt-1 text-xs text-gray-600">Pickup {saved!.startDate}</p><RentalPlanBreakdown plan={saved!}/>{!locked&&saved!.depositCents!==depositCents&&<p className="mt-3 text-xs font-medium text-amber-800">Your deposit estimate has changed. Edit and save the rental plan to refresh it.</p>}</> : <div className="mt-4 space-y-5">
      <fieldset disabled={save.isPending} className="min-w-0"><legend className="text-sm font-semibold">Choose your vehicle</legend>
        <div className="mt-2 flex gap-3 overflow-x-auto pb-3 snap-x" role="list">
          {vehicles.map(v=><label key={v.id} className={"relative w-36 shrink-0 snap-start cursor-pointer overflow-hidden rounded-xl border bg-white "+(vehicleId===v.id?"border-[#ad102b] ring-1 ring-[#ad102b]":"border-gray-200")}>
            <input type="radio" name="applicationVehicle" aria-label={v.year+" "+v.make+" "+v.model+" "+v.color} checked={vehicleId===v.id} onChange={()=>{setVehicleId(v.id);setMessage("")}} className="absolute right-2 top-2 z-10 accent-[#ad102b]"/>
            <img src={v.image} alt="" className="aspect-[4/3] w-full bg-white object-contain" width={160} height={120} loading="lazy"/>
            <span className="block p-2 text-xs"><span className="block font-bold">{v.year} {v.make} {v.model}</span><span className="text-gray-500">{v.color}</span></span>
          </label>)}
        </div>
      </fieldset>
      <div><label className="mb-2 block text-sm font-semibold" htmlFor="plan-pickup-date">Rental pickup date</label><input id="plan-pickup-date" type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm"/></div>
      <fieldset><legend className="text-sm font-semibold">How many days are you renting?</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">{[1,3,7].map(n=><button type="button" key={n} onClick={()=>setDays(n)} className={"rounded-xl border p-3 text-sm font-semibold "+(days===n?"border-[#ad102b] bg-rose-50 text-[#ad102b]":"border-gray-200")}>{n===7?"7 days":n+" "+(n===1?"day":"days")}</button>)}</div>
        <label className="mt-3 block text-xs text-gray-600">Or enter your preferred number of days<input type="number" min={1} max={365} inputMode="numeric" value={days||""} onChange={e=>setDays(Number(e.target.value))} placeholder="Number of days" className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm text-black"/></label>
      </fieldset>
      <fieldset><legend className="text-sm font-semibold">Mileage package</legend><div className="mt-2 grid gap-2">{rentalMileagePlans.map(m=><label key={m.id} className={"flex items-center gap-3 rounded-xl border p-3 text-sm font-semibold "+(planId===m.id?"border-[#ad102b] bg-rose-50":"border-gray-200")}><input type="radio" name="applicationMileage" className="accent-[#ad102b]" checked={planId===m.id} onChange={()=>setPlanId(m.id)}/><span>{m.label}<span className="block text-xs font-normal text-gray-600">{m.description}</span></span></label>)}</div></fieldset>
      {estimate&&<RentalPlanBreakdown plan={estimate}/>}
      <button type="button" disabled={!estimate||!planId||save.isPending} onClick={()=>{if(estimate&&planId){setMessage("");save.mutate({vehicleId,startDate,days,planId});}}} className="w-full rounded-full bg-[#ad102b] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">{save.isPending?"Saving rental details…":"Save rental details"}</button>
    </div>}
    {message&&<p role="status" className="mt-3 text-xs font-medium text-green-800">{message}</p>}{save.error&&<p role="alert" className="mt-3 text-xs text-red-700">{save.error.message}</p>}
  </section>;
}

function ApplicationAgreementPanel({ applicationType, application, onSigned }: { applicationType: "rental" | "rent_to_own"; application: any; onSigned?: () => void }) {
  const utils = trpc.useUtils();
  const [content, setContent] = useState<string>(application?.agreementContentSnapshot || "");
  const [signerName, setSignerName] = useState("");
  const [signature,setSignature]=useState<DrawnSignature>([]);
  const [documentToken,setDocumentToken]=useState<string>(application?.agreementToken||"");
  const [acknowledged, setAcknowledged] = useState(false);
  const [signatureConsent, setSignatureConsent] = useState(false);
  const [message, setMessage] = useState("");
  const prepare = trpc.rentalOnboarding.prepareApplicationAgreement.useMutation({ onSuccess: async result => { setContent(result.contentSnapshot); setDocumentToken(result.documentToken); setSignature([]);setAcknowledged(false);setSignatureConsent(false); await utils.rentalOnboarding.getApplication.invalidate({ applicationType }); } });
  const sign = trpc.rentalOnboarding.signApplicationAgreement.useMutation({ onSuccess: async () => { await utils.rentalOnboarding.getApplication.invalidate({ applicationType }); onSigned?.(); setMessage("Your signed copy is ready. Download it now or find it in My Records."); } });
  useEffect(() => { setContent(application?.agreementContentSnapshot||"");setDocumentToken(application?.agreementToken||"");setSignature([]);setAcknowledged(false);setSignatureConsent(false); }, [application?.agreementToken]);
  const status = application?.agreementStatus || "not_prepared";
  return <section className="mt-5 rounded-2xl border-2 border-[#ad102b] bg-white p-5">
    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ad102b]">Required before review</p>
    <h3 className="mt-2 text-xl font-bold text-black">Review and sign the DreamCarz rental agreement</h3>
    <p className="mt-2 text-sm leading-6 text-gray-600">Your application cannot be sent to DreamCarz for review until you read and electronically sign the approved rental agreement and addendum.</p>
    {!content && <button type="button" disabled={prepare.isPending} onClick={() => { setMessage(""); prepare.mutate({ applicationType }); }} className="mt-4 rounded-full bg-black px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{prepare.isPending ? "Preparing agreement…" : "Open rental agreement"}</button>}
    {content && <>
      <div className="mt-4 max-h-80 overflow-y-auto rounded-xl border border-gray-300 bg-gray-50 p-4"><pre className="whitespace-pre-wrap font-sans text-xs leading-5 text-gray-700">{content}</pre></div>
      {status === "signed" ? <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800"><p className="font-semibold">Rental agreement signed. Your copy is saved in My Records.</p>{application?.hasSignedDocument && <SignedAgreementDownload application id={application.id}/>}<Link href="/dashboard/transactions" className="mt-3 block underline">My Records</Link></div> : <div className="mt-4 space-y-3">
        <label className="grid gap-1 text-xs font-semibold text-gray-700">Type your full legal name<input value={signerName} onChange={event => setSignerName(event.target.value)} maxLength={160} className="h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm font-normal text-black" /></label>
        <DrawnSignaturePad value={signature} onChange={setSignature} disabled={sign.isPending}/>
        <label className="flex gap-2 text-xs leading-5 text-gray-700"><input checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)} type="checkbox" className="mt-0.5 accent-black" />I have read the rental agreement and addendum and intend to sign it electronically.</label>
        <label className="flex gap-2 text-xs leading-5 text-gray-700"><input checked={signatureConsent} onChange={event => setSignatureConsent(event.target.checked)} type="checkbox" className="mt-0.5 accent-black" />I consent to DreamCarz recording my drawn signature, acknowledgement timestamp, and integrity record.</label>
        <button type="button" disabled={sign.isPending || signerName.trim().length < 2 || !acknowledged || !signatureConsent || !documentToken || !validDrawnSignature(signature)} onClick={() => { setMessage(""); sign.mutate({ applicationType, signerName: signerName.trim(), signature, documentToken, acknowledgesAgreement: true, electronicSignatureConsent: true }); }} className="rounded-full bg-[#ad102b] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{sign.isPending ? "Recording signature…" : "Sign rental agreement"}</button>
      </div>}
    </>}
    {message && <p className="mt-3 text-xs text-gray-600">{message}</p>}
    {prepare.error && <p className="mt-3 text-xs text-red-700">{prepare.error.message}</p>}
    {sign.error && <p className="mt-3 text-xs text-red-700">{sign.error.message}</p>}
  </section>;
}

export default function RentalOnboarding({ rentToOwn = false }: { rentToOwn?: boolean }) {
  const { user, loading } = useAuth();
  const applicationType = rentToOwn ? "rent_to_own" as const : "rental" as const;
  const search = typeof window === "undefined" ? "" : window.location.search;
  const preferences = useMemo(() => readVehiclePreferences(new URLSearchParams(search)), [search]);
  const selectedVehicleId = rentToOwn ? new URLSearchParams(window.location.search).get("vehicle") : null;
  const selectedVehicle = confirmedInventory.find(vehicle => vehicle.id === selectedVehicleId);
  const rentToOwnPath = withVehiclePreferences(
    selectedVehicle ? `/dashboard/rent-to-own-application?vehicle=${encodeURIComponent(selectedVehicle.id)}` : "/dashboard/rent-to-own-application",
    new URLSearchParams(search),
    "rent-to-own",
  );
  const programTitle = rentToOwn ? "Rent-to-Own Application" : "Rental Setup";
  const applicationQueryInput = { applicationType };
  const utils = trpc.useUtils();
  const applicationQuery = trpc.rentalOnboarding.getApplication.useQuery(applicationQueryInput, {
    enabled: Boolean(user),
    refetchOnWindowFocus: false,
  });
  const saveDraft = trpc.rentalOnboarding.saveDraft.useMutation();
  const builder = trpc.creditBuilder.status.useQuery(undefined, { enabled: Boolean(user), refetchOnWindowFocus: true, retry: false });
  const depositProvider = trpc.rentalOnboarding.depositProviderStatus.useQuery(undefined, { enabled: rentToOwn && Boolean(user) });
  const requestDeposit = trpc.rentalOnboarding.requestSecurityDeposit.useMutation();
  const verifyDeposit = trpc.rentalOnboarding.verifySecurityDeposit.useMutation();
  const [depositConsent, setDepositConsent] = useState(false);
  const [dailyInsuranceConsent, setDailyInsuranceConsent] = useState(false);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [depositMessage, setDepositMessage] = useState("");
  const depositReturnAttempt = useRef("");
  const uploadDocument = trpc.rentalOnboarding.uploadDocument.useMutation();
  const submitApplication = trpc.rentalOnboarding.submitApplication.useMutation();
  const transactionsQuery = trpc.transactions.list.useQuery(undefined, { enabled: Boolean(user), refetchOnWindowFocus: false });

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(() => ({
    ...blankForm,
    pickupLocation: preferences.rentalPickup || blankForm.pickupLocation,
    requestedStartDate: preferences.start,
    requestedEndDate: rentToOwn ? "" : preferences.end,
  }));
  const [consents, setConsents] = useState({ identity: false, liveness: false, rentalTerms: false });
  const [livenessCompleted, setLivenessCompleted] = useState(false);
  const [livenessCredentials, setLivenessCredentials] = useState<{ sessionId: string; region: string; credentials: AwsCredentials } | null>(null);
  const [uploadedDocuments, setUploadedDocuments] = useState<Set<RentalDocumentType>>(new Set());
  const [documentPreviews, setDocumentPreviews] = useState<Partial<Record<RentalDocumentType, string>>>({});
  const [pageError, setPageError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const frontLicenseRef = useRef<HTMLInputElement>(null);
  const backLicenseRef = useRef<HTMLInputElement>(null);
  const selfieRef = useRef<HTMLInputElement>(null);

  const application = applicationQuery.data?.application;
  const [choice,setChoice] = useState<PickupMethod | "card">("card");
  const [vehicleChoice,setVehicleChoice] = useState("");
  const [agreementSigned, setAgreementSigned] = useState(false);
  const savedRentalPlan=readApplicationRentalPlan(application?.rentalPlanSnapshot);
  const depositVehicle = application?.pickupDepositVehicle || savedRentalPlan?.vehicleId || selectedVehicleId || vehicleChoice;
  const savedMethod = application?.pickupDepositMethod;
  const canChoosePickup = rentToOwn && !application?.depositConsentAt && !application?.depositAttemptPending && !application?.depositHoldVerifiedAt &&
    (!depositVehicle || eligiblePickupVehicle(depositVehicle) || !!savedMethod);
  const depositMethod = isPickupMethod(savedMethod) ? savedMethod : canChoosePickup ? choice : "card";
  const usingPickup = depositMethod !== "card";
  const depositReady = usingPickup ? eligiblePickupVehicle(depositVehicle) : !!application?.depositConsentAt;
  const holdLocked = Boolean(savedMethod || application?.depositConsentAt || application?.depositAttemptPending || application?.depositHoldVerifiedAt);
  const holdCents = holdLocked
    ? application?.depositAmountCents ?? RTO_DEPOSIT_CENTS
    : creditBuilderDepositCents(RTO_DEPOSIT_CENTS, builder.data?.enrolled === true);
  const holdDisplay = "$" + holdCents / 100;
  // A different amount needs a new approval. Never carry a checked box into a repriced offer.
  useEffect(() => {
    setDepositConsent(Boolean(application?.depositConsentAt));
    setDailyInsuranceConsent(Boolean(application?.insuranceDailyConsentAt));
    setDepositMessage("");
  }, [holdCents]);
  useEffect(() => { setAgreementSigned(application?.agreementStatus === "signed"); }, [application?.agreementStatus]);
  const agreementReady = agreementSigned || application?.agreementStatus === "signed";
  const documents = applicationQuery.data?.documents ?? [];
  const isAwaitingReview = application?.status === "submitted" || application?.status === "under_review";
  const isApproved = application?.status === "approved";
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const ready = Boolean(user) && !loading && !applicationQuery.isLoading;
  const showingResult = isAwaitingReview || isApproved;

  // The wizard replaces its fields in place, so route changes never reset the viewport.
  useLayoutEffect(() => {
    if (!ready) return;
    stepHeading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [ready, rentToOwn, step, showingResult]);
  const reviewReference = application ? `DC-R${String(application.id).padStart(6, "0")}` : "";
  const transactionContinuation = useMemo(() => findLegacyRentalContinuation(transactionsQuery.data ?? []), [transactionsQuery.data]);

  useEffect(() => {
    if (!application) return;
    const savedStep = Math.min(5, Math.max(1, application.currentStep || 1));
    setStep(rentToOwn && savedStep > 2 && validateRentToOwnInsurance(application) ? 2 : savedStep);
    setDepositConsent(Boolean(application.depositConsentAt));
    setDailyInsuranceConsent(Boolean(application.insuranceDailyConsentAt));
    setForm({
      phone: application.phone || "",
      addressLine1: application.addressLine1 || "",
      city: application.city || "",
      state: application.state || "MD",
      postalCode: application.postalCode || "",
      dateOfBirth: application.dateOfBirth || "",
      licenseState: application.licenseState || "MD",
      licenseClass: application.licenseClass || "Class C",
      licenseExpiresOn: application.licenseExpiresOn || "",
      drivingExperience: application.drivingExperience || "",
      recentClaims: application.recentClaims || "None",
      insuranceChoice: application.insuranceChoice || "",
      insuranceCarrier: application.insuranceCarrier || "",
      insurancePolicyLastFour: application.insurancePolicyLastFour || "",
      insuranceExpiry: application.insuranceExpiry || "",
      preferredVehicleClasses: application.preferredVehicleClasses
        ? JSON.parse(application.preferredVehicleClasses)
        : [],
      rentalPurpose: application.rentalPurpose || "",
      pickupLocation: assignedPickup(depositVehicle) ? blankForm.pickupLocation : application.pickupLocation || preferences.rentalPickup || blankForm.pickupLocation,
      requestedStartDate: application.requestedStartDate || preferences.start,
      requestedEndDate: application.requestedEndDate || (rentToOwn ? "" : preferences.end || ""),
    });
    setUploadedDocuments(new Set(documents.map(document => document.documentType)));
    setLivenessCompleted(application.identityVerificationStatus === "verified" || (application.verificationProvider === "aws_face_liveness" && application.identityVerificationStatus === "manual_review"));
  }, [application, documents, preferences, rentToOwn]);

  useEffect(() => {
    if (!rentToOwn || !user || applicationQuery.isLoading) return;
    const params = new URLSearchParams(window.location.search);
    const gatewayTransactionId = params.get("deposit_transaction");
    if (params.has("deposit_cancelled")) {
      setDepositMessage("Checkout was cancelled. No authorization was confirmed; contact DreamCarz before attempting another hold.");
      params.delete("deposit_cancelled");
      window.history.replaceState(null, "", window.location.pathname + (params.size ? "?" + params.toString() : ""));
    }
    if (!gatewayTransactionId || depositReturnAttempt.current === gatewayTransactionId) return;
    depositReturnAttempt.current = gatewayTransactionId;
    void verifyDeposit.mutateAsync({ gatewayTransactionId }).then(result => {
      setDepositMessage(result.verified ? holdDisplay + " authorization verified by CoCard." : "The authorization has not been verified. DreamCarz will follow up; do not attempt another hold.");
      if (result.verified) {
        params.delete("deposit_transaction");
        window.history.replaceState(null, "", window.location.pathname + (params.size ? "?" + params.toString() : ""));
      }
      void utils.rentalOnboarding.getApplication.invalidate(applicationQueryInput);
    }).catch(() => setDepositMessage("The gateway result is pending verification. Please contact DreamCarz before attempting another hold."));
  }, [rentToOwn, user, applicationQuery.isLoading]);

  const startDeposit = async () => {
    if (!depositConsent) return;
    try {
      setDepositMessage("");
      // Load the gateway before claiming a unique deposit attempt.
      if (depositProvider.data?.ready && !application?.depositAttemptPending && !application?.depositHoldVerifiedAt) {
        setLoadingCheckout(true);
        try {
          const status = await utils.client.transactions.paymentProviderStatus.query();
          if (!status.checkoutKey) throw new Error();
          await loadCoCardCheckout(status.checkoutScriptUrl, status.checkoutKey);
        } catch {
          setDepositMessage("Secure checkout could not load. Check your connection and try again. No hold was requested.");
          return;
        } finally { setLoadingCheckout(false); }
      }
      const response = await requestDeposit.mutateAsync({ authorizeHold: true, expectedAmountCents: holdCents });
      await utils.rentalOnboarding.getApplication.invalidate(applicationQueryInput);
      if (!response.started) { setDepositMessage(response.message); return; }
      await loadCoCardCheckout(response.scriptUrl, response.checkoutKey);
      if (!window.CollectCheckout) throw new Error("Secure checkout unavailable.");
      await window.CollectCheckout.redirectToCheckout({
        lineItems: [{sku: response.sku, quantity: 1, lineItemType: "purchase"}],
        type: "auth", collectShippingInfo: false, customerVault: {addCustomer: response.vaultForInsurance},
        successUrl: response.successUrl, cancelUrl: response.cancelUrl,
        receipt: {showReceipt: false, redirectToSuccessUrl: false},
      });
    } catch (error) {
      if (error instanceof Error && /amount changed|deposit changed|deposit amount|refresh/i.test(error.message)) {
        setDepositConsent(false);
        setDepositMessage("The deposit changed. Review the current amount and authorize it again.");
        void builder.refetch();
      } else {
        setDepositMessage("Unable to confirm a hold. DreamCarz will review this request before another attempt.");
      }
      void utils.rentalOnboarding.getApplication.invalidate(applicationQueryInput);
    }
  };

  const progress = useMemo(() => Math.round((step / RENTAL_ONBOARDING_STEPS.length) * 100), [step]);
  const age = calculateAge(form.dateOfBirth);

  const updateForm = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm(current => ({ ...current, [key]: value }));
    setPageError("");
  };

  const persistDraft = async (currentStep: number) => {
    await saveDraft.mutateAsync({ ...form, insuranceChoice: form.insuranceChoice || undefined, currentStep, applicationType });
    await utils.rentalOnboarding.getApplication.invalidate(applicationQueryInput);
  };

  const stepValidation = () => {
    if (step === 1) {
      return (
        fieldError(Boolean(form.phone.trim()), "Add a mobile number so we can contact you about your application.") ||
        fieldError(Boolean(form.addressLine1.trim() && form.city.trim() && form.state.trim() && form.postalCode.trim()), "Complete your current home address.") ||
        fieldError(Boolean(form.dateOfBirth), "Add your date of birth.") ||
        fieldError(age >= RENTAL_ONBOARDING_REQUIREMENTS.minimumAge, "DreamCarz applicants must be at least 21 years old.")
      );
    }
    if (step === 2) {
      return (
        fieldError(Boolean(form.licenseState && form.licenseExpiresOn), "Add your license jurisdiction and expiration date.") ||
        fieldError(new Date(`${form.licenseExpiresOn}T00:00:00`) > new Date(), "Your driver's license must be current to apply.") ||
        fieldError(Boolean(form.drivingExperience), "Tell us about your driving experience.") ||
        (rentToOwn ? validateRentToOwnInsurance({ ...form, insuranceChoice: form.insuranceChoice || undefined }) : null)
      );
    }
    if (step === 3) {
      return fieldError(
        uploadedDocuments.has("license_front") && livenessCompleted,
        "Upload your driver's license front and complete the Face Liveness check to continue.",
      );
    }
    if (step === 4) {
      return (
        fieldError(form.preferredVehicleClasses.length > 0, "Choose at least one vehicle class.") ||
        fieldError(Boolean(form.rentalPurpose), "Choose how you plan to use the vehicle.") ||
        fieldError(Boolean(form.requestedStartDate), "Choose a preferred start date.")
      );
    }
    return null;
  };

  const goForward = async () => {
    const error = stepValidation();
    if (error) {
      setPageError(error);
      return;
    }
    try {
      setPageError("");
      const nextStep = Math.min(step + 1, 5);
      await persistDraft(nextStep);
      setStep(nextStep);
    } catch {
      setPageError("We could not save your progress. Please check your connection and try again.");
    }
  };

  const goBack = () => {
    setPageError("");
    setStep(current => Math.max(1, current - 1));
  };

  const toggleVehiclePreference = (preference: string) => {
    updateForm(
      "preferredVehicleClasses",
      form.preferredVehicleClasses.includes(preference)
        ? form.preferredVehicleClasses.filter(item => item !== preference)
        : [...form.preferredVehicleClasses, preference],
    );
  };

  const readFileAsBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const value = String(reader.result || "");
        resolve(value.includes(",") ? value.split(",")[1] : value);
      };
      reader.onerror = () => reject(new Error("Unable to read file"));
      reader.readAsDataURL(file);
    });

  const handleDocumentUpload = async (documentType: RentalDocumentType, file?: File) => {
    if (!file) return;
    setDocumentError("");
    if (!RENTAL_ONBOARDING_REQUIREMENTS.acceptedImageTypes.includes(file.type as "image/jpeg")) {
      setDocumentError("Use a JPG, PNG, or WEBP image for identity documents.");
      return;
    }
    if (file.size > RENTAL_ONBOARDING_REQUIREMENTS.maxDocumentBytes) {
      setDocumentError("Each document must be 6 MB or smaller.");
      return;
    }
    try {
      setDocumentPreviews(current => ({ ...current, [documentType]: URL.createObjectURL(file) }));
      const base64 = await readFileAsBase64(file);
      await uploadDocument.mutateAsync({
        applicationType,
        documentType,
        filename: file.name,
        contentType: file.type as "image/jpeg" | "image/png" | "image/webp",
        base64,
      });
      setUploadedDocuments(current => new Set([...Array.from(current), documentType]));
      await utils.rentalOnboarding.getApplication.invalidate(applicationQueryInput);
    } catch {
      setDocumentError("We could not securely upload that document. Please try again with a clear image.");
    }
  };

  const startAwsFaceLiveness = trpc.rentalOnboarding.startAwsFaceLiveness.useMutation();
  const requestAwsFaceLivenessBrowserCredentials = trpc.rentalOnboarding.requestAwsFaceLivenessBrowserCredentials.useMutation();
  const checkAwsFaceLiveness = trpc.rentalOnboarding.checkAwsFaceLiveness.useMutation();
  const cameraBusy = startAwsFaceLiveness.isPending || requestAwsFaceLivenessBrowserCredentials.isPending || checkAwsFaceLiveness.isPending;
  const hasCameraSession = application?.verificationProvider === "aws_face_liveness" || startAwsFaceLiveness.data?.started === true;

  const startLivenessCheck = async () => {
    if (!consents.liveness) {
      setDocumentError("Confirm the identity and biometric consent before starting the live camera check.");
      return;
    }
    try {
      setDocumentError("");
      const started = await startAwsFaceLiveness.mutateAsync({ applicationType, identityDocumentConsent: true, biometricConsent: true });
      if (!started.started) throw new Error("The live camera check is temporarily unavailable. Please contact DreamCarz for manual review.");
      const access = await requestAwsFaceLivenessBrowserCredentials.mutateAsync(applicationQueryInput);
      if (!access.granted) throw new Error("The live camera check is temporarily unavailable. Please contact DreamCarz for manual review.");
      setLivenessCredentials({ sessionId: access.sessionId, region: access.provider.region, credentials: access.credentials });
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : "The live camera check could not be started.");
    }
  };

  const finishLivenessCheck = async () => {
    if (checkAwsFaceLiveness.isPending || livenessCompleted) return;
    try {
      setDocumentError("");
      const result = await checkAwsFaceLiveness.mutateAsync(applicationQueryInput);
      setLivenessCredentials(null);
      if (!result.completed) {
        setDocumentError(result.configured
          ? "Your camera result isn’t ready. Check the result again in a moment, or restart the camera check."
          : "The live camera check is temporarily unavailable. Contact DreamCarz for manual review.");
        return;
      }
      setLivenessCompleted(true);
      setDocumentError("");
      await utils.rentalOnboarding.getApplication.invalidate(applicationQueryInput);
    } catch (error) {
      setLivenessCredentials(null);
      setDocumentError(error instanceof Error ? error.message : "The live camera result could not be confirmed.");
    }
  };

  const submitForReview = async () => {
    const error = stepValidation();
    if (error) {
      setPageError(error);
      return;
    }
    if (rentToOwn && !depositReady) {
      setPageError("Complete the security deposit request before submitting.");
      return;
    }
    if (!agreementReady) {
      setPageError("Review and sign the rental agreement before submitting for review.");
      return;
    }
    if (!consents.identity || !consents.rentalTerms) {
      setPageError("Review and accept both authorizations before submitting your application.");
      return;
    }
    try {
      setPageError("");
      await persistDraft(5);
      await submitApplication.mutateAsync({ applicationType, identityConsent: true, rentalTermsConsent: true,
        pickupDeposit: depositMethod !== "card" ? {method:depositMethod,vehicle:depositVehicle,amount:holdCents} : undefined });
      await utils.rentalOnboarding.getApplication.invalidate(applicationQueryInput);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "We could not submit your application. Please try again.");
    }
  };

  const inputClass = "w-full bg-white border border-gray-200 rounded-2xl px-4 py-3.5 text-[14px] text-black outline-none transition-colors placeholder:text-gray-300 focus:border-black";
  const labelClass = "mb-2 block text-[12px] font-semibold text-black";

  if (!loading && !user) {
    const next = rentToOwn ? rentToOwnPath : withVehiclePreferences("/dashboard/rental-setup", new URLSearchParams(search), "rent");
    return <Redirect to={`/login?next=${encodeURIComponent(next)}`} />;
  }

  if ((rentToOwn || !agreementReady) && (isAwaitingReview || isApproved)) {
    return (
      <DashboardShell title={programTitle}>
        <section className="mx-auto my-8 max-w-2xl rounded-2xl border border-gray-200 bg-white p-8">
          <h2 className="text-3xl font-bold">{isApproved ? "Application reviewed" : agreementReady ? "Application received" : "Signature required"}</h2>
          {savedRentalPlan && <div className="mt-4"><p className="font-semibold">{savedRentalPlan.vehicleName}</p><p className="mt-1 text-sm text-gray-600">Pickup {savedRentalPlan.startDate}</p><RentalPlanBreakdown plan={savedRentalPlan}/></div>}
          {savedMethod && <p className="mt-3 font-semibold">Security deposit · {holdDisplay} via {methodLabel(savedMethod)} · {application?.pickupDepositReceivedAt ? "Received" : "Due at pickup"}</p>}
          {agreementReady ? <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900"><p className="font-semibold">Rental agreement · Signed</p><p className="mt-1">Your signed agreement is recorded. DreamCarz may now review your application.</p>{application?.hasSignedDocument && <SignedAgreementDownload application id={application.id}/>}<Link href="/dashboard/transactions" className="mt-3 block underline">My Records</Link></div> : <ApplicationAgreementPanel applicationType={applicationType} application={application} onSigned={() => setAgreementSigned(true)} />}
          <p className="mt-3 text-gray-700">{isApproved ? "DreamCarz has reviewed your application. Contact the team about vehicle availability and next steps." : agreementReady ? "DreamCarz will review your application and identity documents. You can return here to check your status." : "Sign the agreement below to make your application available for review."}</p>
          {application?.insuranceChoice === "needs_insurance" && <div className="mt-5 rounded-xl border p-4 text-sm"><p className="font-semibold">$25/day insurance · {application.insuranceBillingStatus.replaceAll("_", " ")}</p><p className="mt-1 text-gray-600">{application.insuranceCoverageThrough ? `Confirmed coverage through ${application.insuranceCoverageThrough}.` : "Billing starts only after DreamCarz confirms coverage and vehicle pickup."}</p></div>}

          {rentToOwn && isApproved && application && agreementReady && <ConditionInspectionButton target={{type:"application",applicationId:application.id}}/>}
          <p className="mt-4 text-sm">Reference: {rentToOwn ? "DC-RTO"+application?.id : reviewReference}</p>
          <Link href="/dashboard" className="mt-5 inline-block font-semibold underline">Back to My Account</Link>
        </section>
      </DashboardShell>
    );
  }

  if (loading || applicationQuery.isLoading) {
    return (
      <DashboardShell title={programTitle}>
        <div className="min-h-[55vh] flex items-center justify-center">
          <Loader2 size={26} className="animate-spin text-gray-400" />
        </div>
      </DashboardShell>
    );
  }

  if (isAwaitingReview || isApproved) {
    return (
      <DashboardShell title={programTitle}>
        <div className="max-w-3xl mx-auto py-5 lg:py-10">
          <div className="relative overflow-hidden bg-black rounded-[28px] p-7 sm:p-10 text-white">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#d7b257]/20 blur-3xl" />
            <div className="relative max-w-xl">
              <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                {isApproved ? <BadgeCheck size={25} className="text-[#e4c46f]" /> : <Clock3 size={24} className="text-[#e4c46f]" />}
              </div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#e4c46f] font-bold mb-3">
                {isApproved ? "Rental access unlocked" : "Application received"}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                {isApproved ? "You’re ready to reserve your next vehicle." : "Your rental application is in review."}
              </h2>
              <p className="mt-4 text-sm leading-6 text-white/60">
                {isApproved
                  ? "Your identity and rental profile are verified. Browse the fleet whenever you’re ready."
                  : "DreamCarz is reviewing your rental profile and identity documents. Check My Account for status updates or continue an existing vehicle-specific transaction."}
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                <div className="rounded-2xl bg-white/10 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-wider text-white/45">Application reference</p>
                  <p className="mt-1 text-sm font-semibold">{reviewReference}</p>
                </div>
                <div className="rounded-2xl bg-white/10 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-wider text-white/45">Identity status</p>
                  <p className="mt-1 text-sm font-semibold">{isApproved ? "Verified" : "Pending review"}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 mt-7">
                <Link href={transactionContinuation ? `/dashboard/transactions?ref=${encodeURIComponent(transactionContinuation.reference)}` : "/dashboard/vehicles"} className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-black hover:bg-gray-100 transition-colors">
                  {transactionContinuation ? "Continue vehicle setup" : isApproved ? "Browse vehicles" : "Choose a confirmed vehicle"}
                </Link>
                <Link href="/dashboard" className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors">Return to My Account</Link>
              </div>
            </div>
          </div>

          {application?.hasSignedDocument && <SignedAgreementDownload application id={application.id}/>}
          <section className="mt-5 border border-[#ded8cf] bg-[#fbfaf7] p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Vehicle transaction</p>
            <h3 className="mt-2 text-lg font-bold text-black">Continue your vehicle-specific setup.</h3>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-gray-600">Your rental application review and vehicle transaction stay separate. DreamCarz does not copy identity documents or biometric consent between them. Continue an existing rental transaction, or select a confirmed vehicle to start one.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {transactionContinuation ? <Link href={`/dashboard/transactions?ref=${encodeURIComponent(transactionContinuation.reference)}`} className="inline-flex h-10 items-center bg-black px-4 text-xs font-semibold text-white">Continue {transactionContinuation.vehicleName} <ArrowRight size={14} className="ml-2" /></Link> : <Link href="/dashboard/vehicles" className="inline-flex h-10 items-center bg-black px-4 text-xs font-semibold text-white">Choose a confirmed vehicle <ArrowRight size={14} className="ml-2" /></Link>}
              {transactionContinuation ? <Link href="/dashboard/vehicles" className="inline-flex h-10 items-center border border-black px-4 text-xs font-semibold text-black">Choose a different vehicle</Link> : null}
            </div>
          </section>

          <div className="mt-5 grid sm:grid-cols-3 gap-4">
            {[
              { icon: ShieldCheck, title: "Secure review", text: "Your documents are stored privately and reviewed only for rental eligibility." },
              { icon: Bell, title: "Clear updates", text: "We’ll let you know if anything else is needed to complete your application." },
              { icon: CarFront, title: "Ready when approved", text: "Approved members can book the DreamCarz fleet directly from My Account." },
            ].map(item => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-white rounded-2xl border border-gray-100 p-5">
                  <Icon size={18} className="text-black mb-4" />
                  <p className="text-sm font-semibold text-black">{item.title}</p>
                  <p className="text-[12px] leading-5 text-gray-400 mt-1">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </DashboardShell>
    );
  }

  const checklist = (
    <div className="border-t border-gray-200 px-4 py-3">
      {RENTAL_ONBOARDING_STEPS.map(item => {
        const complete = item.number < step;
        const active = item.number === step;
        return <div key={item.id} aria-current={active ? "step" : undefined} className="flex items-center gap-3 py-2"><span className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold ${complete ? "bg-emerald-100 text-emerald-800" : active ? "bg-[var(--account-red)] text-white" : "bg-gray-100 text-gray-600"}`}>{complete ? <Check size={12} /> : item.number}</span><span className={`text-[12px] ${active ? "font-semibold text-[var(--account-red)]" : complete ? "text-gray-700" : "text-gray-500"}`}>{item.title}</span></div>;
      })}
    </div>
  );
  const privacyNotice = (
    <div className="m-4 rounded-2xl bg-[var(--account-sky)] p-4"><div className="flex items-center gap-2 text-[var(--account-red)]"><ShieldCheck size={15} /><span className="text-[11px] font-bold uppercase tracking-wider">Privacy first</span></div><p className="mt-2 text-[11px] leading-5 text-gray-600">Your identity images are held privately for eligibility review and are never visible to other members.</p></div>
  );
  const applicationContext = (
    <>
      <p className={step === 1 ? "text-sm leading-6 text-gray-500 mt-3 max-w-xl" : "hidden lg:block text-sm leading-6 text-gray-500 mt-3 max-w-xl"}>
        {rentToOwn ? <><strong>{RTO_APPLICATION_POLICY}</strong> Add your contact and driving information, then upload your license and complete the live camera check for DreamCarz review.</> : "Complete your rental profile to help DreamCarz review your application and prepare you for future reservations."}
      </p>
      {step === 1 && !holdLocked && builder.data?.available && !builder.data.enrolled && (
        <p className="mt-3 text-sm font-semibold text-[#93102b]">In Step 2, you can lower your deposit by $100 with optional Credit Builder enrollment.</p>
      )}
      {selectedVehicle && <p className="mt-3 text-sm font-semibold text-black">Selected vehicle: {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model} · {selectedVehicle.color}</p>}
    </>
  );

  return (
    <DashboardShell title={programTitle}>
      <div className="dc-account-application max-w-6xl mx-auto pb-12">
        <section className="hidden lg:block pt-4 mb-8">
          <div className="flex items-start justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-[#b88918] mb-3">{rentToOwn ? "Rent-to-own application" : "Rental onboarding"}</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.04em] text-black" style={{ fontFamily: "var(--font-display)" }}>
                {rentToOwn ? "Complete your application" : "Your fastest path to the keys."}
              </h2>
              {applicationContext}
            </div>
            <div className="hidden sm:flex items-center gap-2 shrink-0 bg-white rounded-full border border-gray-100 px-4 py-2.5 shadow-sm">
              <LockKeyhole size={14} className="text-gray-500" />
              <span className="text-[12px] font-semibold text-gray-600">Private & secure</span>
            </div>
          </div>
        </section>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_258px] xl:grid-cols-[minmax(0,1fr)_300px] gap-5 lg:gap-8 items-start">
          <div className="min-w-0">
            <div className="bg-white rounded-[28px] border border-gray-100 overflow-hidden shadow-[0_16px_45px_rgba(0,0,0,0.035)]">
              <div className="px-5 sm:px-8 pt-6 sm:pt-8 pb-5 border-b border-gray-100">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">Step {step} of 5</p>
                    <h3 ref={stepHeading} tabIndex={-1} className="mt-1 text-xl font-bold text-black focus:outline-none" style={{ fontFamily: "var(--font-display)" }}>
                      {RENTAL_ONBOARDING_STEPS[step - 1].title}
                    </h3>
                  </div>
                  <span className="rounded-full bg-black text-white text-[11px] font-bold px-3 py-1.5">{progress}%</span>
                </div>
                <div className="mt-5 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full rounded-full bg-[var(--account-red)] transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
                <div className="lg:hidden">
                  <details key={step} className="group mt-2">
                    <summary className="cursor-pointer py-3 text-sm font-semibold text-[var(--account-red)]">
                      <span className="group-open:hidden">View all 5 steps</span>
                      <span className="hidden group-open:inline">Hide steps</span>
                    </summary>
                    {checklist}
                  </details>
                  {step > 1 && rentToOwn && <p className="text-xs text-gray-600">{RTO_APPLICATION_POLICY}</p>}
                  {applicationContext}
                </div>
              </div>

              <div className="p-5 sm:p-8">
                {step === 1 && (
                  <div className="space-y-6">
                    <div className="flex items-start gap-3 rounded-2xl bg-gray-50 p-4">
                      <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center border border-gray-100 shrink-0"><UserRound size={17} /></div>
                      <div>
                        <p className="text-sm font-semibold text-black">Let’s make this personal.</p>
                        <p className="mt-1 text-[12px] text-gray-500 leading-5">We’ll use these details only to verify your identity and manage your rental application.</p>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Full legal name</label>
                        <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3.5">
                          <UserRound size={17} className="text-gray-400" />
                          <span className="text-[14px] text-black font-medium">{user?.name || "DreamCarz Member"}</span>
                          <span className="ml-auto text-[11px] text-gray-400">From your account</span>
                        </div>
                      </div>
                      <div>
                        <label className={labelClass}>Mobile number</label>
                        <div className="relative"><Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" /><input className={`${inputClass} pl-10`} value={form.phone} onChange={event => updateForm("phone", event.target.value)} placeholder="(301) 555-0123" inputMode="tel" /></div>
                      </div>
                      <div>
                        <label className={labelClass}>Date of birth</label>
                        <input className={inputClass} value={form.dateOfBirth} onChange={event => updateForm("dateOfBirth", event.target.value)} type="date" max={new Date().toISOString().slice(0, 10)} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Home address</label>
                        <div className="relative"><Home size={16} className="absolute left-4 top-4 text-gray-400" /><input className={`${inputClass} pl-10`} value={form.addressLine1} onChange={event => updateForm("addressLine1", event.target.value)} placeholder="Street address" autoComplete="street-address" /></div>
                      </div>
                      <div>
                        <label className={labelClass}>City</label>
                        <input className={inputClass} value={form.city} onChange={event => updateForm("city", event.target.value)} placeholder="Lanham" autoComplete="address-level2" />
                      </div>
                      <div className="grid grid-cols-[1fr_0.75fr] gap-3">
                        <div><label className={labelClass}>State</label><input className={inputClass} value={form.state} onChange={event => updateForm("state", event.target.value.toUpperCase())} placeholder="MD" autoComplete="address-level1" /></div>
                        <div><label className={labelClass}>ZIP</label><input className={inputClass} value={form.postalCode} onChange={event => updateForm("postalCode", event.target.value)} placeholder="20706" inputMode="numeric" autoComplete="postal-code" /></div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <div className="flex items-start gap-3 rounded-2xl bg-[#fffbef] border border-[#f6e8b8] p-4">
                      <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center border border-[#f6e8b8] shrink-0"><BadgeCheck size={17} className="text-[#a7770c]" /></div>
                      <div><p className="text-sm font-semibold text-black">A current license keeps every rental safe.</p><p className="mt-1 text-[12px] text-gray-500 leading-5">We’ll securely verify your license details with the document you upload in the next step.</p></div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div><label className={labelClass}>License jurisdiction</label><input className={inputClass} value={form.licenseState} onChange={event => updateForm("licenseState", event.target.value)} placeholder="MD" /></div>
                      <div><label className={labelClass}>License class</label><select className={inputClass} value={form.licenseClass} onChange={event => updateForm("licenseClass", event.target.value)}><option>Class C</option><option>Class A</option><option>Class B</option><option>Other</option></select></div>
                      <div><label className={labelClass}>License expiration</label><input className={inputClass} value={form.licenseExpiresOn} onChange={event => updateForm("licenseExpiresOn", event.target.value)} type="date" /></div>
                      <div><label className={labelClass}>Driving experience</label><select className={inputClass} value={form.drivingExperience} onChange={event => updateForm("drivingExperience", event.target.value)}><option value="">Select experience</option><option>1–2 years</option><option>3–5 years</option><option>6–10 years</option><option>10+ years</option></select></div>
                      <div className="sm:col-span-2"><label className={labelClass}>Insurance claims or moving violations in the last 3 years</label><select className={inputClass} value={form.recentClaims} onChange={event => updateForm("recentClaims", event.target.value)}><option>None</option><option>One minor incident</option><option>Two or more incidents</option><option>Prefer to discuss with DreamCarz</option></select><p className="mt-2 text-[11px] leading-5 text-gray-400">A prior incident does not automatically disqualify you. DreamCarz reviews each application individually.</p></div>
                    </div>
                    {rentToOwn && <section className="space-y-4 rounded-2xl border border-gray-200 p-5">
                      <div><h4 className="text-base font-bold text-black">Do you have auto insurance?</h4><p className="mt-1 text-xs leading-5 text-gray-600">Your coverage must be reviewed for the vehicle and intended use, including rideshare if applicable.</p></div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex gap-3 rounded-xl border border-gray-200 p-4 text-sm font-semibold"><input type="radio" name="insuranceChoice" checked={form.insuranceChoice === "own_insurance"} onChange={() => updateForm("insuranceChoice", "own_insurance")} />Yes, I have insurance</label>
                        <label className="flex gap-3 rounded-xl border border-gray-200 p-4 text-sm font-semibold"><input type="radio" name="insuranceChoice" checked={form.insuranceChoice === "needs_insurance"} onChange={() => updateForm("insuranceChoice", "needs_insurance")} />No, I need insurance ($25/day)</label>
                      </div>
                      {form.insuranceChoice === "own_insurance" && <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2"><label className={labelClass} htmlFor="rto-insurer">Insurance carrier</label><input id="rto-insurer" className={inputClass} value={form.insuranceCarrier} maxLength={120} onChange={event => updateForm("insuranceCarrier", event.target.value)} /></div>
                        <div><label className={labelClass} htmlFor="rto-policy">Last four characters of policy number</label><input id="rto-policy" className={inputClass} value={form.insurancePolicyLastFour} maxLength={4} inputMode="text" autoComplete="off" onChange={event => updateForm("insurancePolicyLastFour", event.target.value.replace(/[^A-Za-z0-9]/g, "").slice(-4))} /></div>
                        <div><label className={labelClass} htmlFor="rto-insurance-expiry">Policy expiration</label><input id="rto-insurance-expiry" className={inputClass} type="date" min={new Date().toISOString().slice(0, 10)} value={form.insuranceExpiry} onChange={event => updateForm("insuranceExpiry", event.target.value)} /></div>
                      </div>}
                      {form.insuranceChoice === "needs_insurance" && <div className="rounded-xl bg-gray-50 p-4"><p className="font-semibold text-black">DreamCarz-arranged insurance: ${(RENT_TO_OWN_INSURANCE_DAILY_CENTS / 100).toFixed(2)} per day</p><p className="mt-1 text-xs leading-5 text-gray-600">Coverage will be confirmed for your vehicle and driving use before pickup. The daily insurance fee applies with the rental; no insurance charge is taken in this application.</p></div>}
                    </section>}
                    {!holdLocked && <CreditBuilderChoice applicationType={applicationType} />}
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <div className="flex items-start gap-3 rounded-2xl bg-gray-50 p-4">
                      <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center border border-gray-100 shrink-0"><Fingerprint size={17} /></div>
                      <div><p className="text-sm font-semibold text-black">Identity verification is active.</p><p className="mt-1 text-[12px] text-gray-500 leading-5">Complete the Amazon Face Liveness camera challenge and provide your driver’s-license image. Both records are routed to protected DreamCarz review.</p></div>
                    </div>

                    <section className="rounded-2xl border-2 border-[#d9c48a] bg-[#fffbef] p-5 sm:p-6" aria-labelledby="rental-face-liveness-title">
                      <div className="flex items-start gap-3">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black text-[#e4c46f]"><ScanFace size={20} /></div>
                        <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a7770c]">Primary identity check</p><p id="rental-face-liveness-title" className="mt-1 text-lg font-bold text-black">Amazon Face Liveness</p><p className="mt-1 text-xs leading-5 text-gray-600">Use the guided camera challenge to prove you are physically present. DreamCarz does not store a facial template or liveness video, and a successful result still goes to separate manual identity review.</p></div>
                      </div>
                      <label className="mt-5 flex items-start gap-3 rounded-xl border border-[#ead9a6] bg-white p-4 text-sm leading-6 text-gray-700"><input checked={consents.liveness} onChange={event => setConsents(current => ({ ...current, liveness: event.target.checked }))} type="checkbox" className="mt-1 h-4 w-4 accent-black" /><span>I consent to the Amazon Face Liveness camera check for identity verification. If the camera check cannot be completed, my application may require authorized manual review.</span></label>
                      {livenessCredentials ? <div className="mt-4"><AwsFaceLivenessCheck region={livenessCredentials.region} sessionId={livenessCredentials.sessionId} credentials={livenessCredentials.credentials} onAnalysisComplete={finishLivenessCheck} onError={message => { setLivenessCredentials(null); setDocumentError(message); }} onCancel={() => setLivenessCredentials(null)} /></div> : (
                        <div className="mt-4 flex flex-wrap items-center gap-4">
                          {hasCameraSession && !livenessCompleted && (
                            <button type="button" disabled={cameraBusy} onClick={() => void finishLivenessCheck()} className="text-sm font-semibold underline underline-offset-4 disabled:opacity-50">
                              {checkAwsFaceLiveness.isPending ? "Checking camera result…" : "Check camera result"}
                            </button>
                          )}
                          <button type="button" onClick={() => void startLivenessCheck()} disabled={cameraBusy || livenessCompleted || !consents.liveness} className="inline-flex h-12 items-center gap-2 rounded-full bg-black px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                            {cameraBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : livenessCompleted ? <CheckCircle2 size={16} /> : <ScanFace size={16} />}
                            {livenessCompleted ? "Face Liveness completed" : hasCameraSession ? "Restart camera check" : "Begin Face Liveness camera check"}
                          </button>
                        </div>
                      )}
                    </section>

                    <div className="grid sm:grid-cols-2 gap-3">
                      {(["license_front", "license_back"] as RentalDocumentType[]).map(documentType => {
                        const details = documentLabels[documentType];
                        const Icon = details.icon;
                        const isUploaded = uploadedDocuments.has(documentType);
                        const isUploading = uploadDocument.isPending && uploadDocument.variables?.documentType === documentType;
                        const ref = documentType === "license_front" ? frontLicenseRef : backLicenseRef;
                        return (
                          <div key={documentType} className={`relative rounded-2xl border p-4 transition-colors ${isUploaded ? "border-green-200 bg-green-50/40" : "border-gray-200 bg-white"}`}>
                            <input ref={ref} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={event => handleDocumentUpload(documentType, event.target.files?.[0])} />
                            {documentPreviews[documentType] ? <img src={documentPreviews[documentType]} alt="Document preview" className="mb-3 aspect-[4/3] w-full rounded-xl object-cover" /> : <div className={`mb-3 aspect-[4/3] rounded-xl flex items-center justify-center ${isUploaded ? "bg-green-100" : "bg-gray-50"}`}><Icon size={24} className={isUploaded ? "text-green-600" : "text-gray-300"} /></div>}
                            <p className="text-[13px] font-semibold text-black">{details.label}</p>
                            <p className="mt-1 min-h-10 text-[11px] leading-4 text-gray-400">{details.helper}</p>
                            <button type="button" onClick={() => ref.current?.click()} disabled={isUploading} className={`mt-3 w-full rounded-xl py-2.5 text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${isUploaded ? "bg-white border border-green-200 text-green-700 hover:bg-green-50" : "bg-black text-white hover:bg-gray-800"}`}>
                              {isUploading ? <Loader2 size={13} className="animate-spin" /> : isUploaded ? <Check size={14} /> : <Upload size={13} />}
                              {isUploading ? "Uploading" : isUploaded ? "Replace image" : "Upload image"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <div className="rounded-2xl border border-gray-100 bg-white p-4 flex gap-3"><LockKeyhole size={17} className="text-gray-400 shrink-0 mt-0.5" /><p className="text-[11px] leading-5 text-gray-400">License images are stored privately for eligibility review. The Amazon Face Liveness stream is used for the provider check; DreamCarz stores only the provider status and opaque session reference.</p></div>
                    {documentError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[12px] text-red-600">{documentError}</p>}
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div>
                      <p className="text-sm font-semibold text-black">What would you love to drive?</p>
                      <p className="mt-1 text-[12px] leading-5 text-gray-400">Choose any classes that fit your lifestyle. This helps DreamCarz surface the right vehicles first.</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {vehiclePreferences.map(preference => {
                          const selected = form.preferredVehicleClasses.includes(preference);
                          return <button type="button" key={preference} onClick={() => toggleVehiclePreference(preference)} className={`rounded-full px-4 py-2.5 text-[12px] font-semibold transition-colors ${selected ? "bg-black text-white" : "border border-gray-200 text-gray-500 hover:border-black hover:text-black"}`}>{selected && <Check size={12} className="inline mr-1.5 -mt-0.5" />}{preference}</button>;
                        })}
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div><label className={labelClass}>Primary vehicle use</label><select className={inputClass} value={form.rentalPurpose} onChange={event => updateForm("rentalPurpose", event.target.value)}><option value="">Select one</option><option>Weekend / lifestyle</option><option>Business travel</option><option>Special occasion</option><option>Daily transportation</option>{rentToOwn && <option>Rideshare</option>}<option>Extended rental</option></select></div>
                      <div><label className={labelClass}>Preferred pickup location</label><div className="relative"><MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" /><select className={`${inputClass} pl-10`} value={form.pickupLocation} onChange={event => updateForm("pickupLocation", event.target.value)}><option>DreamCarz Maryland · 4500 Forbes Blvd, Lanham, MD 20706</option>{!assignedPickup(depositVehicle) && <option>DreamCarz Houston · Houston, TX</option>}<option>Delivery request · DMV area</option><option>Discuss with concierge</option></select></div></div>
                      <div><label className={labelClass}>Ideal start date</label><div className="relative"><CalendarDays size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" /><input className={`${inputClass} pl-10`} value={form.requestedStartDate} onChange={event => updateForm("requestedStartDate", event.target.value)} type="date" min={new Date().toISOString().slice(0, 10)} /></div></div>
                      {!rentToOwn && <div><label className={labelClass}>Ideal return date <span className="font-normal text-gray-400">(optional)</span></label><input className={inputClass} value={form.requestedEndDate} onChange={event => updateForm("requestedEndDate", event.target.value)} type="date" min={form.requestedStartDate || new Date().toISOString().slice(0, 10)} /></div>}
                    </div>
                    <div className="rounded-2xl bg-black p-5 text-white flex gap-4">
                      <Sparkles size={20} className="text-[#e4c46f] shrink-0 mt-0.5" />
                      <div><p className="text-sm font-semibold">Built around your preferences.</p><p className="mt-1 text-[12px] leading-5 text-white/55">Once approved, your My Account experience will prioritize matching vehicles, availability, and Dream Journey goals.</p></div>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-5">
                    <div className="rounded-2xl bg-gray-50 p-5 border border-gray-100">
                      <div className="flex items-center justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{rentToOwn ? "Rent-to-own applicant" : "Rental applicant"}</p><p className="mt-1 text-lg font-bold text-black">{user?.name || "DreamCarz Member"}</p></div><button onClick={() => setStep(1)} className="text-[12px] font-semibold text-black underline underline-offset-4">Edit</button></div>
                      <div className="mt-5 grid sm:grid-cols-2 gap-x-6 gap-y-4 text-[12px]">
                        <div><p className="text-gray-400">Contact</p><p className="mt-1 font-medium text-black">{form.phone}</p></div>
                        <div><p className="text-gray-400">License</p><p className="mt-1 font-medium text-black">{form.licenseState} · Expires {form.licenseExpiresOn}</p></div>
                        <div><p className="text-gray-400">Vehicle use</p><p className="mt-1 font-medium text-black">{form.rentalPurpose}</p></div>
                        <div><p className="text-gray-400">Vehicle interests</p><p className="mt-1 font-medium text-black">{form.preferredVehicleClasses.join(", ")}</p></div>
                        <div><p className="text-gray-400">Pickup</p><p className="mt-1 font-medium text-black">{form.pickupLocation}</p></div>
                        <div><p className="text-gray-400">Preferred dates</p><p className="mt-1 font-medium text-black">{form.requestedStartDate}{form.requestedEndDate ? ` → ${form.requestedEndDate}` : ""}</p></div>
                      </div>
                    </div>
                    {!holdLocked && (builder.data?.available || builder.data?.enrolled) && <CreditBuilderChoice applicationType={applicationType} />}
                    {rentToOwn && application && <ApplicationRentalPlanPanel application={application} selectedVehicleId={selectedVehicleId} depositCents={holdCents}/>}
                    {rentToOwn && application && <section className="rounded-2xl border border-gray-200 p-5">
                      <div className="flex items-start justify-between gap-4"><div><h4 className="font-bold text-black">Security deposit</h4><p className="mt-1 text-xs leading-5 text-gray-600">{usingPickup ? "Pay at pickup" : "Temporary hold if you choose card"}</p></div><p className="text-2xl font-bold tabular-nums text-black">${(holdCents / 100).toFixed(2)}</p></div>
                      {canChoosePickup && !savedMethod && <fieldset disabled={loadingCheckout || requestDeposit.isPending || saveDraft.isPending || submitApplication.isPending} className="mt-4">
                        <legend className="text-sm font-semibold">How would you like to pay the deposit?</legend>
                        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(105px,1fr))] gap-2">
                          {(["card",...pickupMethods] as const).map(m=><label key={m} className={"flex items-center gap-2 rounded-xl border p-3 text-sm font-semibold "+(depositMethod===m?"border-[#ad102b] bg-rose-50":"border-gray-200")}>
                            <input type="radio" className="accent-[#ad102b]" name="depositMethod" checked={depositMethod===m} onChange={()=>{setChoice(m);setDepositConsent(false);setDepositMessage("");setPageError("");}}/>
                            {m==="card"?"Card hold":pickupLabels[m]}
                          </label>)}
                        </div>
                        <p className="mt-2 text-xs text-gray-600">Pickup options apply to entry-level vehicles only.</p>
                      </fieldset>}
                      {usingPickup ? <div className="mt-3 space-y-3 rounded-xl bg-gray-50 p-2 sm:p-4 text-sm">
                        <DepositVehicleGallery location={form.pickupLocation} value={depositVehicle} locked={Boolean(savedRentalPlan?.vehicleId || selectedVehicleId || savedMethod)}
                          disabled={saveDraft.isPending || submitApplication.isPending} onSelect={setVehicleChoice} />
                        {application.pickupDepositReceivedAt ? <strong>Deposit received via {methodLabel(depositMethod)}.</strong> : <>
                        <p className="font-semibold">{holdDisplay} due at pickup via {methodLabel(depositMethod)}</p>
                        <p>Submit for review without a card hold. Wait for DreamCarz staff to confirm the vehicle and provide payment instructions in person. No money is collected here.</p>
                        <p>This is a refundable deposit payment, subject to the agreement terms. Staff will verify receipt before handoff.</p></>}
                      </div> : application.depositHoldVerifiedAt ? <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">Authorization verified at {new Date(application.depositHoldVerifiedAt).toLocaleDateString()}. Availability is subject to the card issuer.</p> : application.depositAttemptPending ? <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Authorization requested — awaiting gateway confirmation or DreamCarz follow-up. A hold is not yet confirmed.</p> : <>
                        <label className="mt-4 flex items-start gap-3 text-xs leading-5 text-gray-700"><input type="checkbox" className="mt-1 h-4 w-4 accent-black" checked={depositConsent} onChange={event => setDepositConsent(event.target.checked)} />{rtoDepositConsent(holdCents)}</label>
                        {!depositProvider.data?.ready && <p className="mt-3 text-xs text-gray-600">Secure online authorization is not available yet. DreamCarz will arrange the hold manually; no card details are collected here.</p>}
                        <button type="button" disabled={loadingCheckout || !depositConsent || requestDeposit.isPending || depositProvider.isLoading || (Boolean(application.depositConsentAt) && !depositProvider.data?.ready)} onClick={() => void startDeposit()} className="mt-4 rounded-full bg-black px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">{loadingCheckout || requestDeposit.isPending ? "Preparing…" : depositProvider.data?.ready ? "Authorize " + holdDisplay + " hold" : "Request " + holdDisplay + " authorization"}</button>
                      </>}
                      {application.depositConsentAt && !application.depositAttemptPending && !application.depositHoldVerifiedAt && <p className="mt-3 text-xs text-gray-600">Authorization requested; no hold has been confirmed.</p>}
                      {form.insuranceChoice === "needs_insurance" && <div className="mt-4 rounded-xl border border-gray-200 p-4"><p className="font-bold text-black">$25/day DreamCarz-arranged insurance</p><p className="mt-2 text-xs leading-5 text-gray-700">Insurance is paid directly to DreamCarz in cash. Staff will confirm coverage and collect the daily insurance payment before pickup. No insurance card charge or stored-card billing is required in this application.</p></div>}
                      {depositMessage && <p role="status" className="mt-4 text-xs text-gray-700">{depositMessage}</p>}
                    </section>}
                    {(!rentToOwn || savedRentalPlan || agreementReady) ? <ApplicationAgreementPanel applicationType={applicationType} application={application} onSigned={() => setAgreementSigned(true)} /> : <p className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">Save your rental details above to open the agreement for signing.</p>}
                    <div className="rounded-2xl border border-gray-100 overflow-hidden divide-y divide-gray-100">
                      <div className="p-4 flex items-start gap-3"><CheckCircle2 size={18} className="text-green-600 shrink-0 mt-0.5" /><div><p className="text-[13px] font-semibold text-black">Identity documents ready</p><p className="mt-1 text-[11px] text-gray-400">License front is attached and Amazon Face Liveness is complete for review.</p></div></div>
                      <label className="p-4 flex gap-3 cursor-pointer hover:bg-gray-50 transition-colors"><input type="checkbox" checked={consents.identity} onChange={event => setConsents(current => ({ ...current, identity: event.target.checked }))} className="mt-0.5 h-4 w-4 accent-black" /><span className="text-[12px] leading-5 text-gray-600">{rentToOwn ? "I authorize DreamCarz to process my driver’s license and Amazon Face Liveness result for the identity review of my rent-to-own application." : RENTAL_CONSENT_COPY.identity}</span></label>
                      <label className="p-4 flex gap-3 cursor-pointer hover:bg-gray-50 transition-colors"><input type="checkbox" checked={consents.rentalTerms} onChange={event => setConsents(current => ({ ...current, rentalTerms: event.target.checked }))} className="mt-0.5 h-4 w-4 accent-black" /><span className="text-[12px] leading-5 text-gray-600">{rentToOwn ? "I confirm my application information is accurate and understand that the vehicle terms will be provided for review separately." : RENTAL_CONSENT_COPY.rentalTerms} <Link href="/terms" className="font-semibold text-black underline underline-offset-2">Read terms</Link>.</span></label>
                    </div>
                    <div className="rounded-2xl bg-[#fffbef] border border-[#f6e8b8] p-4 flex gap-3"><Clock3 size={18} className="text-[#a7770c] shrink-0 mt-0.5" /><p className="text-[12px] leading-5 text-[#7a5b12]">After submission, DreamCarz reviews your information and identity documents. You’ll see your application status in My Account and receive a notification if we need anything else.</p></div>
                  </div>
                )}

                {pageError && <div className="mt-6 rounded-2xl bg-red-50 border border-red-100 px-4 py-3 flex gap-2 text-[12px] text-red-600"><CircleAlert size={16} className="shrink-0" />{pageError}</div>}

                <div className="mt-8 pt-5 border-t border-gray-100 flex flex-col-reverse sm:flex-row gap-3 sm:items-center sm:justify-between">
                  <button type="button" onClick={goBack} disabled={step === 1 || saveDraft.isPending || submitApplication.isPending} className={`rounded-full px-4 py-3 text-sm font-semibold flex items-center justify-center gap-1.5 ${step === 1 ? "text-gray-300 cursor-not-allowed" : "text-gray-600 hover:text-black"}`}><ArrowLeft size={15} /> Back</button>
                  {step < 5 ? <button type="button" onClick={goForward} disabled={saveDraft.isPending || uploadDocument.isPending} className="rounded-full bg-black text-white px-5 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors disabled:bg-gray-300"><span>{saveDraft.isPending ? "Saving" : step === 2 && !builder.data?.enrolled ? (rentToOwn ? "Continue application" : "Continue with regular rental") : "Continue"}</span>{saveDraft.isPending ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}</button> : <button type="button" onClick={submitForReview} disabled={saveDraft.isPending || submitApplication.isPending || !consents.identity || !consents.rentalTerms || !agreementReady || (rentToOwn && !depositReady)} className="rounded-full bg-black text-white px-5 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors disabled:bg-gray-300"><span>{submitApplication.isPending ? "Submitting" : "Submit for review"}</span>{submitApplication.isPending ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}</button>}
                </div>
              </div>
            </div>
            <div className="lg:hidden">{privacyNotice}</div>
          </div>

          <aside className="hidden lg:block lg:sticky lg:top-[94px]">
            <div className="bg-white text-black border border-gray-100 rounded-[26px] overflow-hidden">
              <div className="p-5 sm:p-6">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--account-red)] font-bold">{rentToOwn ? "Your application" : "Your rental profile"}</p>
                <h3 className="mt-3 text-xl font-bold leading-6" style={{ fontFamily: "var(--font-display)" }}>{rentToOwn ? "From application to review" : "One setup. Every rental made easier."}</h3>
                <p className="mt-3 text-[12px] leading-5 text-gray-600">Save your verified profile once, then move from vehicle selection to confirmed reservation with less friction.</p>
              </div>
              {checklist}
              {privacyNotice}
            </div>
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
}
