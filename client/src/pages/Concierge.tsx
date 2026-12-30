import { useAuth } from "@/_core/hooks/useAuth";
import { ConciergeEnrollmentPanel } from "@/components/ConciergeEnrollmentPanel";
import { ConciergeWorkspace } from "@/components/ConciergeWorkspace";
import { conciergeComposerPlaceholder, shouldShowVehicleClassChoice, vehicleIdsForClass, type ConciergeIntent as Intent, type ConciergeSecureField, type ConciergeVehicleClass as VehicleClass } from "@/lib/conciergeFlow";
import { advancePurchaseConversation, describeShopperProfile, emptyShopperProfile, isPurchaseIntent, nextBestPurchaseQuestion, rankPurchaseInventory, type PurchaseJourneyState, type ShopperProfile } from "@/lib/purchaseDiscovery";
import { takeHomepageConciergePrompt } from "@/lib/conciergePromptHandoff";
import { takeAdvertisingLeadHandoff } from "@/lib/advertisingLeadHandoff";
import { trpc } from "@/lib/trpc";
import { formatUsdFromCents, type MarketRentalEstimate } from "@shared/marketRateReference";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { APPROVED_TRANSACTION_VEHICLES } from "@shared/transactionLifecycle";
import { getComingSoonVehicle } from "@shared/comingSoonVehicles";
import { resolveConciergeVehicleRequest } from "@shared/conciergeVehicleRequest";
import { ArrowRight, BadgeCheck, CarFront, Check, ChevronDown, Compass, KeyRound, Mic, ShoppingBag, Paperclip, Scale, Send, ShieldCheck, Sparkles, X } from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";

type Timeline = "exploring" | "soon" | "this_week" | null;
type Entry = { id: string; role: "concierge" | "member"; text: string; marketEstimate?: MarketRentalEstimate | null; waitlistVehicleId?: string | null };
type DashboardCreationField = ConciergeSecureField;
const STORAGE_KEY = "dreamcarz-concierge-selection";
const BUYER_PROFILE_STORAGE_KEY = "dreamcarz-concierge-shopper-profile";
// Keep only transaction-approved vehicles in the fallback catalog. Local
// fleet photos also work when a legacy image host is unavailable.
const CONFIRMED_CONCIERGE_VEHICLES = confirmedInventory
  .filter(vehicle => vehicle.id in APPROVED_TRANSACTION_VEHICLES)
  .map(vehicle => ({
    vehicleId: vehicle.id,
    vehicleName: `${vehicle.year} ${vehicle.make} ${vehicle.model} · ${vehicle.color}`,
    vehicleClass: vehicle.type === "SUV" ? "suv" as const : "sedan" as const,
    image: vehicle.image,
  }));
const fleetPhotos = new Map<string, string>(confirmedInventory.map(vehicle => [vehicle.id, vehicle.image]));

const firstName = (name: string | null | undefined) => name?.trim().split(/\s+/)[0] || "there";
const formatEstimateRange = (lowCents: number, highCents: number) => lowCents === highCents ? formatUsdFromCents(lowCents) : `${formatUsdFromCents(lowCents)}–${formatUsdFromCents(highCents)}`;
const getRouteIntent = (): Intent => {
  const routeIntent = new URLSearchParams(window.location.search).get("intent");
  return routeIntent === "rental" || routeIntent === "purchase" ? routeIntent : "explore";
};
const welcome = (name: string | null | undefined, signedIn: boolean, intent: Intent): Entry => ({
  id: "welcome",
  role: "concierge",
  text: intent === "rental"
    ? signedIn ? `Hi ${firstName(name)}. What type of vehicle are you looking to rent?` : "What type of vehicle are you looking to rent?"
    : intent === "purchase"
      ? "I’ll keep track of what matters to you and only surface vehicles with details DreamCarz can verify."
      : signedIn ? `Hi ${firstName(name)}. How can I help?` : "Hi. How can I help?",
});

const questions = ["How does Rent-to-Own work?", "How do I build my TrustScore?", "How can I build personal credit?", "What goes toward ownership?", "What are the rental rates?", "Which vehicle is right for me?", "Do I need good credit to rent?", "How much of my payments can go toward ownership?", "Is TrustScore my personal credit bureau score?", "Does reaching a certain score guarantee ownership?", "Where can I get started?"];
const selected = new URLSearchParams(location.search).get("ask") || "";
const starter = questions.includes(selected) ? selected : "";
const topics = ["Vehicle options","Rent to Own","TrustScore","Credit Builder","Rates","Appointment","Other"] as const;
export default function Concierge(){
 const status=trpc.concierge.inquiryStatus.useQuery(undefined,{refetchOnWindowFocus:false,staleTime:0,retry:false});
 const intake=trpc.concierge.intake.useMutation();
 const {user}=useAuth();
 const [token]=useState(()=>crypto.randomUUID());
 const initial=/trustscore/i.test(starter)?"TrustScore":/personal credit/i.test(starter)?"Credit Builder":/rent|ownership/i.test(starter)&&!/rates/i.test(starter)?"Rent to Own":/rates/i.test(starter)?"Rates":"Vehicle options";
 if(status.data||intake.isSuccess)return <Conversation/>;
 if(status.isLoading)return <p className="p-10">Opening Concierge…</p>;
 return <main className="dc-inquiry">
 <div>
 <header>
   <a href="/" className="font-bold">← DreamCarz</a>
   <h1>Meet your <em>AI Concierge</em></h1>
   <p>Tell us who you are so we can save your question and follow up. Keep private financial information and ID numbers out of chat.</p>
   <img src="/drives/midnight-fleet.webp" width="1921" height="819" loading="lazy" alt="" />
 </header>
 <form className="mx-auto max-w-lg space-y-4 rounded-3xl bg-white p-7 shadow-lg" onSubmit={e=>{
 e.preventDefault();
 const data=new FormData(e.currentTarget);
 const field=(name:string)=>String(data.get(name)||"").trim();
 const ref=document.referrer?new URL(document.referrer):null;
 const source=ref?.origin===location.origin&&/^\/[a-zA-Z0-9/-]{0,99}$/.test(ref.pathname)?ref.pathname:"/concierge";
 intake.mutate({name:field("name"),email:field("email"),phone:field("phone"),topic:topics.find(t=>t===field("topic"))||"Other",token,source,consent:true});
 }}>
 {starter&&<p className="font-medium">{starter}</p>}
 {(["name","email","phone"] as const).map(k=><label key={k} className="block">{k==="name"?"Full name":k==="email"?"Email":"Phone (optional)"}<input className="mt-1 block w-full rounded-xl border p-3" name={k} required={k!=="phone"} minLength={k==="phone"?7:2} maxLength={k==="phone"?30:k==="name"?160:254} type={k==="email"?"email":k==="phone"?"tel":"text"} defaultValue={k==="name"?user?.name||"":k==="email"?user?.email||"":""}/></label>)}
 <label className="block">What can we help with?<select name="topic" defaultValue={initial} className="mt-1 block w-full rounded-xl border p-3">{topics.map(t=><option key={t}>{t}</option>)}</select></label>
 <label className="block text-sm"><input required type="checkbox"/> I agree that Dream Carz may email me about this inquiry. <a className="underline" href="/privacy-policy" target="_blank" rel="noreferrer">Privacy policy</a></label>
 {intake.isError&&<p role="alert">We couldn’t save your inquiry. Check your details and try again, or <a href="/contact">contact our team</a>.</p>}
 <button disabled={intake.isPending} className="w-full p-3 font-bold">{intake.isPending?"Saving…":"Continue to Concierge"}</button>
 </form></div></main>
}
function Conversation() {

  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const vehicles = trpc.concierge.confirmedVehicles.useQuery(undefined, { staleTime: 300_000 });
  const overview = trpc.dreamcarzId.overview.useQuery(undefined, { enabled: isAuthenticated, staleTime: 30_000 });
  const publicGuide = trpc.concierge.publicGuide.useMutation();
  const transcribeVoice = trpc.concierge.transcribeVoice.useMutation();
  const savePreference = trpc.concierge.saveJourneyPreference.useMutation();
  const beginTransaction = trpc.transactions.begin.useMutation();
  const register = trpc.auth.register.useMutation();
  const login = trpc.auth.login.useMutation();
  const accountPath = trpc.auth.conciergeAccountPath.useMutation();
  const utils = trpc.useUtils();
  const [question, setQuestion] = useState("");
  const [intent, setIntent] = useState<Intent>(getRouteIntent);
  const [vehicleClass, setVehicleClass] = useState<VehicleClass>(null);
  const [shopperProfile, setShopperProfile] = useState<ShopperProfile>(emptyShopperProfile);
  const [purchaseJourneyState, setPurchaseJourneyState] = useState<PurchaseJourneyState>(() => getRouteIntent() === "purchase" ? "discovery" : "discovery");
  const [comparisonIds, setComparisonIds] = useState<string[]>([]);
  const [savedPurchaseVehicleIds, setSavedPurchaseVehicleIds] = useState<string[]>([]);
  const [expandedPurchaseVehicleId, setExpandedPurchaseVehicleId] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<Timeline>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [recommendedIds, setRecommendedIds] = useState<string[] | null>(null);
  const [showAllVehicleOptions, setShowAllVehicleOptions] = useState(false);
  const [notice, setNotice] = useState("");
  const [hasEntered, setHasEntered] = useState(false);
  const [enrollmentReference, setEnrollmentReference] = useState<string | null>(null);
  const [dashboardCreationField, setDashboardCreationField] = useState<DashboardCreationField>(null);
  const [dashboardQuestionMode, setDashboardQuestionMode] = useState(false);
  const [dashboardName, setDashboardName] = useState("");
  const [dashboardEmail, setDashboardEmail] = useState("");
  const [continueAfterRegistration, setContinueAfterRegistration] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const maxRecordingTimerRef = useRef<number | null>(null);
  const discardRecordingRef = useRef(false);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const homepagePromptConsumedRef = useRef(false);
  const [history, setHistory] = useState<Entry[]>(() => {
    const routeIntent = getRouteIntent();
    return [welcome(null, false, routeIntent)];
  });
  const savedJourney = overview.data?.conciergeJourney;
  const activeTransaction = overview.data?.transactions.find(item => !["settled", "cancelled", "closed"].includes(item.status));
  const append = (entry: Entry) => setHistory(previous => [...previous.slice(-19), entry]);

  useEffect(() => {
    setHistory(previous => previous.length === 1 && previous[0]?.id === "welcome" ? [welcome(user?.name, isAuthenticated, intent)] : previous);
  }, [intent, isAuthenticated, user?.name]);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setHasEntered(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    try {
      const saved = JSON.parse(stored) as { intent?: Intent; vehicleClass?: VehicleClass; timeline?: Timeline; selectedVehicleId?: string };
      if (saved.intent) setIntent(saved.intent);
      if (saved.vehicleClass === "sedan" || saved.vehicleClass === "suv") setVehicleClass(saved.vehicleClass);
      if (saved.timeline === "exploring" || saved.timeline === "soon" || saved.timeline === "this_week") setTimeline(saved.timeline);
      if (saved.selectedVehicleId) setSelectedVehicleId(saved.selectedVehicleId);
    } catch { sessionStorage.removeItem(STORAGE_KEY); }
  }, []);
  useEffect(() => {
    const stored = sessionStorage.getItem(BUYER_PROFILE_STORAGE_KEY);
    if (!stored) return;
    try {
      const saved = JSON.parse(stored) as { profile?: ShopperProfile; journeyState?: PurchaseJourneyState };
      if (saved.profile?.intent === "buy") setShopperProfile({ ...emptyShopperProfile(), ...saved.profile });
      if (saved.journeyState === "discovery" || saved.journeyState === "searching" || saved.journeyState === "results" || saved.journeyState === "vehicle_selected" || saved.journeyState === "purchase" || saved.journeyState === "complete") setPurchaseJourneyState(saved.journeyState);
    } catch { sessionStorage.removeItem(BUYER_PROFILE_STORAGE_KEY); }
  }, []);
  useEffect(() => {
    if (intent !== "purchase") return;
    sessionStorage.setItem(BUYER_PROFILE_STORAGE_KEY, JSON.stringify({ profile: shopperProfile, journeyState: purchaseJourneyState }));
  }, [intent, shopperProfile, purchaseJourneyState]);
  useEffect(() => {
    const leadHandoff = takeAdvertisingLeadHandoff();
    if (!leadHandoff) return;
    setHistory([{
      id: `advertising-lead-${leadHandoff.reference}`,
      role: "concierge",
      text: `Hi ${leadHandoff.firstName}. Thanks for connecting with DreamCarz. What would you like to explore today: rent-to-own or available vehicles?`,
    }]);
  }, []);
  const inventory = useMemo(() => vehicles.data?.length
    ? vehicles.data.map(vehicle => ({ ...vehicle, image: fleetPhotos.get(vehicle.vehicleId) ?? vehicle.image }))
    : CONFIRMED_CONCIERGE_VEHICLES, [vehicles.data]);
  const visibleVehicles = useMemo(() => {
    const classMatches = vehicleClass ? inventory.filter(item => item.vehicleClass === vehicleClass) : inventory;
    const matches = recommendedIds ? classMatches.filter(item => recommendedIds.includes(item.vehicleId)) : classMatches;
    return (showAllVehicleOptions ? matches : matches.slice(0, 2));
  }, [inventory, vehicleClass, recommendedIds, showAllVehicleOptions]);
  const purchaseMatches = useMemo(() => rankPurchaseInventory(inventory, shopperProfile), [inventory, shopperProfile]);
  const purchaseResultsReady = intent === "purchase" && purchaseJourneyState === "results";
  const nextPurchaseQuestion = intent === "purchase" && purchaseJourneyState === "discovery" ? nextBestPurchaseQuestion(shopperProfile) : null;
  const selectedVehicle = inventory.find(item => item.vehicleId === selectedVehicleId) ?? null;
  const savedPathVehicleId = activeTransaction?.vehicleId ?? savedJourney?.selectedVehicleId ?? null;
  const savedPathVehicle = inventory.find(item => item.vehicleId === savedPathVehicleId) ?? null;
  const savedPathIntent = activeTransaction?.transactionType ?? savedJourney?.intent;
  const workspacePathIntent = savedPathIntent === "rental" || savedPathIntent === "purchase" ? savedPathIntent : intent === "rental" || intent === "purchase" ? intent : null;
  const savedPathTimeline = savedJourney?.timeline;
  const savedPathStep = activeTransaction?.currentStep?.replaceAll("_", " ");
  const hasSavedPath = Boolean(savedPathVehicle || activeTransaction || savedJourney);
  const dashboardMode = Boolean(selectedVehicleId || enrollmentReference || savedJourney?.selectedVehicleId || activeTransaction);
  const latestConciergeMessage = [...history].reverse().find(entry => entry.role === "concierge")?.text ?? welcome(user?.name, isAuthenticated, intent).text;
  const showVehicleClassChoice = shouldShowVehicleClassChoice({ intent, vehicleClass, hasSelectedVehicle: Boolean(selectedVehicle), latestConciergeMessage });
  const vehicleClassChoices = (["sedan", "suv"] as const).map(kind => ({
    kind,
    image: inventory.find(vehicle => vehicle.vehicleClass === kind)?.image ?? CONFIRMED_CONCIERGE_VEHICLES.find(vehicle => vehicle.vehicleClass === kind)?.image,
  }));
  const sending = publicGuide.isPending || transcribeVoice.isPending || savePreference.isPending || beginTransaction.isPending || register.isPending || login.isPending || accountPath.isPending;
  const dashboardPrompt = dashboardCreationField === "email" ? "What email should we use?" : dashboardCreationField === "name" ? "What should I call you?" : dashboardCreationField === "existingPassword" ? "Enter your password to sign in" : "Create a secure password";
  const secureFieldActive = Boolean(dashboardCreationField && !dashboardQuestionMode);
  const composerPlaceholder = conciergeComposerPlaceholder({
    field: dashboardCreationField,
    askingGeneralQuestion: dashboardQuestionMode,
    selectedVehicleName: selectedVehicle?.vehicleName,
    hasActiveReservation: Boolean(enrollmentReference || activeTransaction),
    isMember: isAuthenticated,
  });
  const keyboardOpen = keyboardInset > 0;

  const answerDashboardCreation = async (rawValue: string) => {
    const value = rawValue.trim();
    if (!value || !dashboardCreationField || sending) return;
    setQuestion("");
    setNotice("");
    if (dashboardCreationField === "email") {
      if (!/^\S+@\S+\.\S+$/.test(value)) { setNotice("Please enter a valid email address."); return; }
      setDashboardEmail(value);
      try {
        const account = await accountPath.mutateAsync({ email: value });
        if (account.hasPasswordAccount) {
          setDashboardCreationField("existingPassword");
          append({ id: `${Date.now()}-dashboard-sign-in`, role: "concierge", text: "I found your DreamCarz dashboard. Enter your password to sign in and continue." });
        } else {
          setDashboardCreationField("name");
          append({ id: `${Date.now()}-dashboard-name`, role: "concierge", text: "Great. What should I call you?" });
        }
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "We could not check that email yet.");
      }
      return;
    }
    if (dashboardCreationField === "name") {
      if (value.length < 2) { setNotice("Please enter your name."); return; }
      setDashboardName(value);
      setDashboardCreationField("password");
      append({ id: `${Date.now()}-dashboard-password`, role: "concierge", text: "Create a secure password. Use at least 10 characters." });
      return;
    }
    if (dashboardCreationField === "password" && value.length < 10) { setNotice("Use at least 10 characters for your password."); return; }
    try {
      const account = dashboardCreationField === "existingPassword"
        ? await login.mutateAsync({ email: dashboardEmail, password: rawValue })
        : await register.mutateAsync({ name: dashboardName, email: dashboardEmail, password: rawValue, acceptedTerms: true });
      utils.auth.me.setData(undefined, account);
      await utils.auth.me.invalidate();
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ intent, vehicleClass, timeline, selectedVehicleId }));
      setDashboardCreationField(null);
      setContinueAfterRegistration(true);
      append({ id: `${Date.now()}-dashboard-ready`, role: "concierge", text: "Your DreamCarz dashboard is ready. I’ll keep your vehicle path right here." });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "We could not create your dashboard yet.");
    }
  };
  const ask = async (rawQuestion: string) => {
    const value = rawQuestion.trim();
    if (!value || sending) return;
    if (dashboardCreationField && !dashboardQuestionMode) {
      await answerDashboardCreation(rawQuestion);
      return;
    }
    if (intent === "purchase" || isPurchaseIntent(value)) {
      const enteringPurchase = intent !== "purchase";
      const currentProfile = enteringPurchase ? emptyShopperProfile() : shopperProfile;
      const transition = advancePurchaseConversation(value, currentProfile);
      const memberEntry: Entry = { id: `${Date.now()}-member`, role: "member", text: value };
      setQuestion("");
      setNotice("");
      append(memberEntry);
      setIntent("purchase");
      setShopperProfile(transition.profile);
      setPurchaseJourneyState(transition.journeyState);
      setVehicleClass(transition.profile.bodyStyle === "sedan" || transition.profile.bodyStyle === "suv" ? transition.profile.bodyStyle : null);
      setRecommendedIds(transition.journeyState === "results" ? rankPurchaseInventory(inventory, transition.profile).map(match => match.vehicle.vehicleId) : null);
      setSelectedVehicleId(null);

      const acknowledged = transition.changedFields.length > 0;
      if (transition.journeyState === "results") {
        append({
          id: `${Date.now()}-purchase-results`,
          role: "concierge",
          text: `${acknowledged ? `Got it — I’m keeping track of ${describeShopperProfile(transition.profile)}. ` : ""}I found confirmed DreamCarz inventory worth reviewing. I’ll show the trade-offs where live details still need verification.`,
        });
      } else if (transition.nextQuestion && acknowledged) {
        append({
          id: `${Date.now()}-purchase-question`,
          role: "concierge",
          text: `Got it — I’m keeping track of ${describeShopperProfile(transition.profile)}.`,
        });
      }
      return;
    }
    const memberEntry: Entry = { id: `${Date.now()}-member`, role: "member", text: value };
    const conversation = [...history.slice(-19), memberEntry].map(entry => ({ role: entry.role === "member" ? "member" as const : "concierge" as const, text: entry.text.slice(0, 420) }));
    setQuestion("");
    setNotice("");
    append(memberEntry);
    try {
      const response = await publicGuide.mutateAsync({
        question: value,
        conversation,
        context: {
          customerIntent: intent,
          selectedVehicleId,
          vehicleType: vehicleClass,
          customerStatus: isAuthenticated ? "member" : "guest",
          authenticationStatus: isAuthenticated ? "authenticated" : "guest",
          onboardingStage: enrollmentReference ? "in_progress" : activeTransaction?.currentStep ?? null,
          reservationStatus: enrollmentReference || activeTransaction ? "in_progress" : "none",
        },
      });
      setIntent(response.intent);
      if (response.intent === "purchase") {
        setShopperProfile(emptyShopperProfile());
        setPurchaseJourneyState("discovery");
        setVehicleClass(null);
        setRecommendedIds(null);
        setSelectedVehicleId(null);
        setComparisonIds([]);
        setSavedPurchaseVehicleIds([]);
        setExpandedPurchaseVehicleId(null);
      }
      setVehicleClass(response.vehicleClass === "sedan" || response.vehicleClass === "suv" ? response.vehicleClass : null);
      const asksForAllVehicleOptions = resolveConciergeVehicleRequest(value, vehicleClass, conversation).showAll;
      setShowAllVehicleOptions(asksForAllVehicleOptions);
      if (asksForAllVehicleOptions) setSelectedVehicleId(null);
      if (asksForAllVehicleOptions || response.source === "confirmed_inventory" || response.vehicleClass || /\b(suv|sedan|family|passengers?|space|room|recommend|show|options?)\b/i.test(value)) {
        setRecommendedIds(response.recommendedVehicleIds);
      }
      append({ id: `${Date.now()}-concierge`, role: "concierge", text: response.answer, marketEstimate: response.marketEstimate, waitlistVehicleId: response.waitlistVehicleId });
      if (dashboardQuestionMode && dashboardCreationField) {
        setDashboardQuestionMode(false);
        append({ id: `${Date.now() + 1}-dashboard-return`, role: "concierge", text: `When you’re ready, ${dashboardPrompt.toLowerCase()}` });
      }
    } catch {
      setNotice("Please avoid personal, license, or payment details here.");
    }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void ask(question); };
  useEffect(() => {
    if (homepagePromptConsumedRef.current) return;
    homepagePromptConsumedRef.current = true;
    const prompt = starter || takeHomepageConciergePrompt();
    if (prompt) void ask(prompt);
  }, [ask]);
  const stopVoiceInput = () => {
    if (animationFrameRef.current !== null) window.cancelAnimationFrame(animationFrameRef.current);
    if (maxRecordingTimerRef.current !== null) window.clearTimeout(maxRecordingTimerRef.current);
    animationFrameRef.current = null;
    maxRecordingTimerRef.current = null;
    setVoiceLevel(0);
    audioContextRef.current?.close().catch(() => undefined);
    audioContextRef.current = null;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    setIsRecording(false);
    if (recorder?.state === "recording") recorder.stop();
  };
  const cancelVoiceInput = () => {
    discardRecordingRef.current = true;
    stopVoiceInput();
    setNotice("Voice input cancelled.");
  };
  const startVoiceInput = async () => {
    if (sending || isRecording) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { setNotice("Voice input is not available in this browser. Please type your question."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find(candidate => MediaRecorder.isTypeSupported(candidate));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        const clip = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        chunks.length = 0;
        if (discardRecordingRef.current) { discardRecordingRef.current = false; return; }
        if (!clip.size) { setNotice("I could not hear a question. Please try again."); return; }
        try {
          const audioData = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error("Voice input could not be read."));
            reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Voice input could not be read."));
            reader.readAsDataURL(clip);
          });
          const result = await transcribeVoice.mutateAsync({ audioData });
          setQuestion(result.text);
          setNotice("Voice input is ready. You can edit it or send it when you’re ready.");
        } catch (error) {
          setNotice(error instanceof Error ? error.message : "Voice transcription is temporarily unavailable.");
        }
      };
      streamRef.current = stream;
      recorderRef.current = recorder;
      discardRecordingRef.current = false;
      setNotice("");
      setIsRecording(true);
      recorder.start();

      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      audioContextRef.current = context;
      const levels = new Uint8Array(analyser.fftSize);
      let heardSpeech = false;
      let silenceSince: number | null = null;
      const watchForPause = () => {
        analyser.getByteTimeDomainData(levels);
        const peak = levels.reduce((highest, level) => Math.max(highest, Math.abs(level - 128)), 0);
        setVoiceLevel(Math.min(1, peak / 44));
        if (peak > 9) { heardSpeech = true; silenceSince = null; }
        else if (heardSpeech) {
          silenceSince ??= Date.now();
          if (Date.now() - silenceSince > 1_100) { stopVoiceInput(); return; }
        }
        animationFrameRef.current = window.requestAnimationFrame(watchForPause);
      };
      animationFrameRef.current = window.requestAnimationFrame(watchForPause);
      maxRecordingTimerRef.current = window.setTimeout(stopVoiceInput, 20_000);
    } catch {
      stopVoiceInput();
      setNotice("Microphone access is needed for voice input. Please allow it and try again.");
    }
  };
  useEffect(() => () => {
    stopVoiceInput();
  }, []);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const updateKeyboardInset = () => {
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      setKeyboardInset(inset > 150 ? inset : 0);
    };
    updateKeyboardInset();
    viewport.addEventListener("resize", updateKeyboardInset);
    viewport.addEventListener("scroll", updateKeyboardInset);
    return () => {
      viewport.removeEventListener("resize", updateKeyboardInset);
      viewport.removeEventListener("scroll", updateKeyboardInset);
    };
  }, []);
  useEffect(() => {
    if (!keyboardOpen) return;
    setPrivacyOpen(false);
    const frame = window.requestAnimationFrame(() => composerInputRef.current?.scrollIntoView({ block: "nearest" }));
    return () => window.cancelAnimationFrame(frame);
  }, [keyboardOpen]);
  const selectVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    if (intent === "purchase") setPurchaseJourneyState("vehicle_selected");
    setTimeline(null);
    const vehicle = inventory.find(item => item.vehicleId === vehicleId);
    if (vehicle) append({ id: `${Date.now()}-selection`, role: "concierge", text: intent === "purchase" ? `The ${vehicle.vehicleName} is on your buying path. When would you like DreamCarz to review its current purchase details with you?` : `Perfect. I’ve saved the ${vehicle.vehicleName}. When would you like to drive?` });
  };
  const selectVehicleClass = (choice: Exclude<VehicleClass, null>) => {
    setVehicleClass(choice);
    setRecommendedIds(vehicleIdsForClass(inventory, choice));
    setShowAllVehicleOptions(false);
    append({ id: `${Date.now()}-class`, role: "member", text: choice === "suv" ? "SUV" : "Sedan" });
    append({ id: `${Date.now() + 1}-class-guide`, role: "concierge", text: `Here are two ${choice === "suv" ? "SUV" : "sedan"} options to start with. Choose the one that feels right.` });
  };
  const askAboutPurchaseVehicle = (vehicleId: string) => {
    const vehicle = inventory.find(item => item.vehicleId === vehicleId);
    if (!vehicle) return;
    append({ id: `${Date.now()}-vehicle-question`, role: "member", text: `I’d like to ask about the ${vehicle.vehicleName}.` });
    append({ id: `${Date.now() + 1}-vehicle-question-response`, role: "concierge", text: `Absolutely. The ${vehicle.vehicleName} is not selected yet. What would you like to know? DreamCarz will verify its live details before you make a purchase decision.` });
  };
  const toggleSavedPurchaseVehicle = (vehicleId: string) => {
    setSavedPurchaseVehicleIds(ids => ids.includes(vehicleId) ? ids.filter(id => id !== vehicleId) : [...ids, vehicleId]);
  };
  const restartPurchaseDiscovery = () => {
    const initial = emptyShopperProfile();
    setShopperProfile(initial);
    setPurchaseJourneyState("discovery");
    setVehicleClass(null);
    setRecommendedIds(null);
    setSelectedVehicleId(null);
    setComparisonIds([]);
    setSavedPurchaseVehicleIds([]);
    setExpandedPurchaseVehicleId(null);
    append({ id: `${Date.now()}-purchase-restart`, role: "concierge", text: "Let’s start fresh. What kind of vehicle and budget should I focus on?" });
  };
  const restore = () => {
    if (!savedJourney) return;
    setIntent(savedJourney.intent);
    setSelectedVehicleId(savedJourney.selectedVehicleId ?? null);
    setTimeline(savedJourney.timeline === "exploring" || savedJourney.timeline === "soon" || savedJourney.timeline === "this_week" ? savedJourney.timeline : null);
    setVehicleClass(savedJourney.preferredVehicleClass === "sedan" || savedJourney.preferredVehicleClass === "suv" ? savedJourney.preferredVehicleClass : null);
    setRecommendedIds(savedJourney.selectedVehicleId ? [savedJourney.selectedVehicleId] : null);
    if (activeTransaction) openEnrollment(activeTransaction.reference);
  };
  // Clear the secure composer before changing paths so a password can never
  // become the next plain-text chat question.
  const clearComposer = () => {
    setQuestion("");
    setDashboardCreationField(null);
    setDashboardQuestionMode(false);
    setContinueAfterRegistration(false);
    setDashboardName("");
    setDashboardEmail("");
    setPrivacyOpen(false);
    sessionStorage.removeItem(STORAGE_KEY);
    if (isRecording) cancelVoiceInput();
  };
  const choosePath = (nextIntent: "rental" | "purchase") => {
    clearComposer();
    setIntent(nextIntent);
    setHistory([welcome(user?.name, isAuthenticated, nextIntent)]);
    setVehicleClass(null); setRecommendedIds(null); setSelectedVehicleId(null); setTimeline(null); setEnrollmentReference(null); setNotice("");
    setComparisonIds([]);
    setSavedPurchaseVehicleIds([]);
    setExpandedPurchaseVehicleId(null);
    if (nextIntent === "purchase") {
      setShopperProfile(emptyShopperProfile());
      setPurchaseJourneyState("discovery");
    } else {
      setPurchaseJourneyState("discovery");
    }
  };
  const changeVehicle = () => {
    clearComposer();
    if (intent === "purchase") {
      setSelectedVehicleId(null); setTimeline(null); setEnrollmentReference(null); setNotice("");
      setPurchaseJourneyState("results");
      append({ id: `${Date.now()}-change-purchase-vehicle`, role: "concierge", text: "No problem. I kept your buying preferences and brought the current matches back for you." });
      return;
    }
    setVehicleClass(null); setRecommendedIds(null); setSelectedVehicleId(null); setTimeline(null); setEnrollmentReference(null); setNotice("");
    append({ id: `${Date.now()}-change-vehicle`, role: "concierge", text: "What type of vehicle would you like instead?" });
  };
  const openAccount = () => {
    if (isAuthenticated) { navigate("/dashboard"); return; }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ intent, vehicleClass, timeline, selectedVehicleId }));
    if (dashboardCreationField) return;
    setDashboardQuestionMode(false);
    setDashboardCreationField("email");
    append({ id: `${Date.now()}-dashboard-start`, role: "concierge", text: "I’ll create your DreamCarz dashboard and keep this vehicle path here. What email should we use?" });
  };
  const openEnrollment = (reference: string) => {
    setEnrollmentReference(reference);
    setNotice("");
  };
  const reset = () => {
    clearComposer();
    sessionStorage.removeItem(BUYER_PROFILE_STORAGE_KEY);
    setIntent("explore"); setHistory([welcome(user?.name, isAuthenticated, "explore")]);
    setVehicleClass(null); setRecommendedIds(null); setSelectedVehicleId(null); setTimeline(null); setEnrollmentReference(null); setNotice("");
    setShopperProfile(emptyShopperProfile()); setPurchaseJourneyState("discovery"); setComparisonIds([]); setSavedPurchaseVehicleIds([]); setExpandedPurchaseVehicleId(null);
  };
  const continueJourney = async () => {
    if (intent === "membership") { navigate("/rent-to-own"); return; }
    if (!selectedVehicle || !timeline) { setNotice("Choose a vehicle and timing first."); return; }
    if (!isAuthenticated) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ intent, vehicleClass, timeline, selectedVehicleId }));
      openAccount();
      return;
    }
    try {
      await savePreference.mutateAsync({ intent, preferredVehicleClass: vehicleClass, selectedVehicleId, timeline, confirmSave: true });
      const result = await beginTransaction.mutateAsync({ transactionType: intent === "purchase" ? "purchase" : "rental", vehicleId: selectedVehicle.vehicleId });
      sessionStorage.removeItem(STORAGE_KEY);
      if (intent === "purchase") setPurchaseJourneyState("purchase");
      openEnrollment(result.reference);
      append({ id: `${Date.now()}-enrollment`, role: "concierge", text: `Great choice. I’ll keep your ${intent === "purchase" ? "purchase" : "rental"} enrollment right here.` });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "DreamCarz could not start your journey.");
    }
  };
  useEffect(() => {
    if (!continueAfterRegistration || !isAuthenticated || !selectedVehicle || !timeline) return;
    setContinueAfterRegistration(false);
    void continueJourney();
  }, [continueAfterRegistration, isAuthenticated, selectedVehicle, timeline]);

  const starting = !dashboardMode && !hasSavedPath && intent === "explore" && history.length === 1 && history[0].id === "welcome";
  const lastEntry = history.at(-1);
  const latestRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (lastEntry?.id === "welcome") {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      latestRef.current?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [lastEntry?.id]);

  return (
    <ConciergeWorkspace dashboard={dashboardMode} intent={intent === "rental" || intent === "purchase" ? intent : null} userName={user?.name} isAuthenticated={isAuthenticated} hasSavedPath={hasSavedPath} savedPath={{ vehicleName: savedPathVehicle?.vehicleName ?? selectedVehicle?.vehicleName ?? null, vehicleImage: savedPathVehicle?.image ?? selectedVehicle?.image ?? null, intent: workspacePathIntent, timeline: savedPathTimeline ?? timeline, nextStep: savedPathStep ?? (enrollmentReference ? "Continue enrollment" : null) }} canResume={Boolean(activeTransaction)} onResume={() => activeTransaction ? openEnrollment(activeTransaction.reference) : restore()} onNewConversation={reset} onChoosePath={choosePath} onChangeVehicle={changeVehicle} onAccount={openAccount}>
        <div className={`dc-assist-thread mx-auto flex w-full flex-1 flex-col px-5 pb-40 pt-8 transition-opacity duration-200 motion-reduce:transition-none sm:px-8 sm:pb-44 sm:pt-10 ${dashboardMode ? "max-w-5xl" : "max-w-3xl"} ${hasEntered ? "opacity-100" : "opacity-0"}`}>
          {starting && (
            <div className="dc-assist-start">
              {isAuthenticated && <p>Hi {firstName(user?.name)}.</p>}
              <h1 className="dc-title">How can I <em>help?</em></h1>
              <p>Choose an option or ask about a vehicle, rates, or your next visit.</p>
              <img src="/drives/midnight-fleet.webp" width="1921" height="819" alt="" />
              <div>
                <Link href="/rent-to-own"><KeyRound /> Rent to Own</Link>
                <button type="button" onClick={() => choosePath("rental")}><CarFront /> Rent a vehicle</button>
                <button type="button" onClick={() => choosePath("purchase")}><ShoppingBag /> Buy a vehicle</button>
              </div>
            </div>
          )}
          <div className="space-y-6" aria-live="polite">
            {history.map(entry => {
              if (starting) return null;
              const waitlistVehicle = entry.role === "concierge" ? getComingSoonVehicle(entry.waitlistVehicleId) : null;
              return (
              <div ref={entry === lastEntry ? latestRef : undefined} key={entry.id} className={`dc-assist-entry flex min-w-0 gap-3 ${entry.role === "member" ? "flex-row-reverse" : ""}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${entry.role === "member" ? "bg-[#eef3f9] text-[#10151f]" : "bg-[#ad102b] text-white"}`}>
                  {entry.role === "member" ? <Compass size={15} /> : <Sparkles size={14} />}
                </span>
                <div className="max-w-[min(720px,calc(100%-44px))] min-w-0">
                  <p className={`break-words text-[15px] leading-7 ${entry.role === "member" ? "rounded-2xl rounded-tr-sm bg-[#10151f] px-4 py-3 text-white" : "rounded-2xl rounded-tl-sm border border-[#d7e1ed] bg-white px-4 py-3 text-[#10151f]"}`}>{entry.text}</p>
                  {entry.role === "concierge" && entry.marketEstimate ? <section aria-label="Market estimate breakdown" className="mt-3 overflow-hidden rounded-2xl border border-[#d7e1ed] bg-white text-[#10151f] shadow-[0_8px_24px_rgba(51,78,114,0.08)]">
                    <div className="flex items-end justify-between gap-3 border-b border-[#d7e1ed] px-4 py-3">
                      <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ad102b]">BWI market estimate</p><p className="mt-1 text-xs text-[#4d5a6c]">Recorded comparable rental snapshot</p></div>
                      <div className="text-right"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#4d5a6c]">Estimated total</p><p className="mt-0.5 text-lg font-bold tracking-tight">{formatEstimateRange(entry.marketEstimate.totalLowCents, entry.marketEstimate.totalHighCents)}</p></div>
                    </div>
                    <dl className="divide-y divide-[#d7e1ed] px-4">
                      <div className="flex items-center justify-between gap-4 py-2.5 text-sm"><dt className="text-[#4d5a6c]">Daily market rate</dt><dd className="font-semibold">{formatEstimateRange(entry.marketEstimate.dailyLowCents, entry.marketEstimate.dailyHighCents)} / day</dd></div>
                      <div className="flex items-center justify-between gap-4 py-2.5 text-sm"><dt className="text-[#4d5a6c]">Rental days</dt><dd className="font-semibold">{entry.marketEstimate.days}</dd></div>
                      <div className="flex items-center justify-between gap-4 py-2.5 text-sm"><dt className="text-[#4d5a6c]">Comparable taxes &amp; fees</dt><dd className="text-right font-semibold">Included in source total*</dd></div>
                      <div className="flex items-center justify-between gap-4 py-2.5 text-sm"><dt className="text-[#4d5a6c]">DreamCarz fees &amp; deposit</dt><dd className="text-right font-semibold text-[#ad102b]">Pending final quote</dd></div>
                    </dl>
                    <p className="border-t border-[#d7e1ed] px-4 py-2.5 text-[11px] leading-4 text-[#4d5a6c]">*The recorded BWI marketplace comparison included its displayed taxes and fees. DreamCarz charges, deposit, and live availability are not set by this estimate.</p>
                  </section> : null}
                  {waitlistVehicle ? <section aria-label={`${waitlistVehicle.year} ${waitlistVehicle.make} ${waitlistVehicle.model} waitlist`} className="mt-3 rounded-2xl border border-[#d7e1ed] bg-white p-4 shadow-[0_8px_24px_rgba(51,78,114,0.08)]">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ad102b]">Coming soon</p>
                    <p className="mt-1 text-sm font-semibold text-[#10151f]">{waitlistVehicle.year} {waitlistVehicle.make} {waitlistVehicle.model} waiting list</p>
                    <p className="mt-1 text-xs leading-5 text-[#4d5a6c]">Join the interest list. Timing, availability, and final terms are confirmed separately.</p>
                    <button type="button" onClick={() => navigate(`/fleet?reserve=${encodeURIComponent(waitlistVehicle.id)}`)} className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-[#10151f] px-4 text-xs font-semibold text-white active:scale-[0.97]">Join waiting list <ArrowRight size={14} /></button>
                  </section> : null}
                </div>
              </div>
              );
            })}
            {publicGuide.isPending ? <div className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ad102b] text-white"><Sparkles size={14} /></span><span className="pt-2 text-sm text-gray-600">Thinking…</span></div> : null}
            {!dashboardMode && hasSavedPath ? <section aria-label="Saved Concierge choices" className="rounded-2xl border border-[#d7e1ed] bg-white p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ad102b]">Your saved path</p><p className="mt-1 text-sm font-semibold">Pick up where you left off.</p></div>{activeTransaction ? <button type="button" onClick={() => openEnrollment(activeTransaction.reference)} className="shrink-0 rounded-full bg-[#10151f] px-3 py-2 text-xs font-semibold text-white">Resume</button> : null}</div><div className="mt-4 grid gap-2 text-xs text-gray-600">{savedPathVehicle ? <div className="flex items-center gap-3 border-t border-[#d7e1ed] pt-3"><img src={savedPathVehicle.image} alt="" className="h-10 w-16 object-contain" /><span><strong className="text-gray-900">Vehicle</strong> · {savedPathVehicle.vehicleName}</span></div> : null}{savedPathIntent === "rental" || savedPathIntent === "purchase" ? <p><strong className="text-gray-900">Path</strong> · {savedPathIntent === "rental" ? "Renting" : "Buying"}</p> : null}{savedPathTimeline ? <p><strong className="text-gray-900">Timing</strong> · {savedPathTimeline === "this_week" ? "This week" : savedPathTimeline === "soon" ? "Soon" : "Exploring"}</p> : null}{savedPathStep ? <p><strong className="text-gray-900">Next</strong> · {savedPathStep}</p> : null}</div></section> : null}
            {nextPurchaseQuestion ? <section aria-label="Next buying question" className="rounded-2xl border border-[#d7e1ed] bg-white p-4 shadow-[0_8px_24px_rgba(51,78,114,0.07)] sm:p-5"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ad102b]">DreamCarz Concierge</p><p className="mt-2 max-w-2xl font-display text-xl font-bold leading-7 text-[#10151f]">{nextPurchaseQuestion.prompt}</p><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{nextPurchaseQuestion.quickActions.map(action => <button type="button" key={action.label} onClick={() => void ask(action.message)} className="rounded-xl border border-[#d7e1ed] bg-white px-4 py-3 text-left text-sm font-semibold text-[#10151f] transition-colors hover:border-[#ad102b] hover:bg-white active:scale-[0.98]">{action.label}</button>)}</div><p className="mt-3 text-xs leading-5 text-[#4d5a6c]">You can choose an option or simply type what matters to you. I’ll keep the details you’ve already shared.</p></section> : null}
            {showVehicleClassChoice && intent !== "purchase" ? <div className="grid max-w-md grid-cols-2 gap-3 pt-1">{vehicleClassChoices.map(option => <button type="button" key={option.kind} onClick={() => selectVehicleClass(option.kind)} className="overflow-hidden rounded-2xl border border-[#d7e1ed] bg-white text-left active:scale-[0.98]"><div className="h-28 bg-[#eef3f9] sm:h-32">{option.image ? <img src={option.image} alt={`${option.kind === "suv" ? "SUV" : "Sedan"} rental category`} className="h-full w-full object-contain" /> : <span className="grid h-full place-items-center text-gray-600"><CarFront size={28} /></span>}</div><div className="flex items-center justify-between px-3 py-2.5"><span className="text-sm font-semibold">{option.kind === "suv" ? "SUV" : "Sedan"}</span><ArrowRight size={14} className="text-[#ad102b]" /></div></button>)}</div> : null}
            {purchaseResultsReady && !selectedVehicle ? <section aria-label="Buying results" className="rounded-2xl border border-[#d7e1ed] bg-white p-4 shadow-[0_12px_30px_rgba(51,78,114,0.08)] sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d7e1ed] pb-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ad102b]">Your buying results</p><h2 className="mt-1 font-display text-2xl font-bold text-[#10151f]">Confirmed DreamCarz vehicles to explore</h2><p className="mt-1 max-w-xl text-sm leading-5 text-[#4d5a6c]">I used: {describeShopperProfile(shopperProfile)}. Live price, payment, mileage, condition, availability, and location are only shown when verified.</p></div><button type="button" onClick={restartPurchaseDiscovery} className="inline-flex items-center gap-1.5 rounded-full border border-[#d7e1ed] bg-white px-3 py-2 text-xs font-semibold text-[#ad102b] hover:bg-[#fff0f3]"><Compass size={13} /> Start over</button></div><div className="mt-4 grid gap-4 lg:grid-cols-2">{purchaseMatches.slice(0, 3).map(match => { const vehicle = match.vehicle; const compared = comparisonIds.includes(vehicle.vehicleId); const saved = savedPurchaseVehicleIds.includes(vehicle.vehicleId); const expanded = expandedPurchaseVehicleId === vehicle.vehicleId; return <article key={vehicle.vehicleId} className="overflow-hidden rounded-xl border border-[#d7e1ed] bg-white"><div className="h-40 bg-[#eef3f9]"><img src={vehicle.image} alt={vehicle.vehicleName} className="h-full w-full object-contain" /></div><div className="p-4"><div className="flex items-start justify-between gap-3"><div><span className="inline-flex rounded-full bg-[#fff0f3] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#ad102b]">{match.category}</span><h3 className="mt-2 font-display text-xl font-bold text-[#10151f]">{vehicle.vehicleName}</h3></div>{match.score !== null ? <div className="rounded-lg border border-[#d7e1ed] bg-[#fff0f3] px-2 py-1.5 text-right"><p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#ad102b]">Match score</p><p className="text-sm font-bold text-[#10151f]">{match.score}%</p></div> : <BadgeCheck size={18} className="shrink-0 text-[#ad102b]" />}</div><p className="mt-2 text-sm leading-5 text-[#4d5a6c]">{match.reasons[0]}</p><div className="mt-3 rounded-xl border border-[#d7e1ed] bg-white p-3 text-xs leading-5 text-[#4d5a6c]"><p className="font-semibold text-[#10151f]">Why it is here</p><ul className="mt-1 list-disc space-y-0.5 pl-4">{match.reasons.slice(0, 3).map(reason => <li key={reason}>{reason}</li>)}</ul>{match.tradeoffs.length ? <><p className="mt-2 font-semibold text-[#10151f]">Potential trade-off</p><p>{match.tradeoffs[0]}</p></> : null}</div>{expanded ? <div className="mt-3 rounded-xl border border-[#d7e1ed] bg-white p-3 text-xs leading-5 text-[#4d5a6c]"><p className="font-semibold text-[#10151f]">Vehicle review</p><p className="mt-1">This is a confirmed DreamCarz inventory record. DreamCarz verifies live price, payment options, mileage, condition, availability, and location before any purchase decision.</p></div> : null}<div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => setExpandedPurchaseVehicleId(id => id === vehicle.vehicleId ? null : vehicle.vehicleId)} className="inline-flex h-10 items-center rounded-full border border-[#d7e1ed] bg-white px-3 text-xs font-semibold text-[#4d5a6c]">{expanded ? "Hide details" : "View details"}</button><button type="button" aria-pressed={saved} onClick={() => toggleSavedPurchaseVehicle(vehicle.vehicleId)} className={`inline-flex h-10 items-center rounded-full border px-3 text-xs font-semibold ${saved ? "border-[#ad102b] bg-[#fff0f3] text-[#ad102b]" : "border-[#d7e1ed] bg-white text-[#4d5a6c]"}`}>{saved ? "Saved" : "Save"}</button><button type="button" onClick={() => setComparisonIds(ids => compared ? ids.filter(id => id !== vehicle.vehicleId) : [...ids, vehicle.vehicleId].slice(-2))} className={`inline-flex h-10 items-center gap-2 rounded-full border px-3 text-xs font-semibold ${compared ? "border-[#ad102b] bg-[#fff0f3] text-[#ad102b]" : "border-[#d7e1ed] bg-white text-[#4d5a6c]"}`}><Scale size={13} /> {compared ? "In comparison" : "Compare"}</button><button type="button" onClick={() => askAboutPurchaseVehicle(vehicle.vehicleId)} className="inline-flex h-10 items-center rounded-full border border-[#d7e1ed] bg-white px-3 text-xs font-semibold text-[#4d5a6c]">Ask about this</button><button type="button" onClick={() => { setPurchaseJourneyState("vehicle_selected"); selectVehicle(vehicle.vehicleId); }} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#10151f] px-4 text-xs font-semibold text-white active:scale-[0.97]">Start purchase <ArrowRight size={13} /></button></div></div></article>; })}</div>{comparisonIds.length === 2 ? <section aria-label="Vehicle comparison" className="mt-5 overflow-hidden rounded-xl border border-[#d7e1ed] bg-white"><div className="flex items-center gap-2 border-b border-[#d7e1ed] bg-[#eef3f9] px-4 py-3"><Scale size={15} className="text-[#ad102b]" /><div><p className="text-sm font-bold text-[#10151f]">Compare your two selections</p><p className="text-xs text-[#4d5a6c]">Live vehicle details are confirmed before any decision.</p></div></div><div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead><tr className="border-b border-[#d7e1ed]"><th className="px-4 py-3 font-semibold text-[#4d5a6c]">Detail</th>{comparisonIds.map(id => <th key={id} className="px-4 py-3 font-semibold text-[#10151f]">{inventory.find(vehicle => vehicle.vehicleId === id)?.vehicleName}</th>)}</tr></thead><tbody>{[["Fit", "Based on your stated preferences"], ["Price", "Confirmed during review"], ["Mileage / condition", "Confirmed during review"], ["Availability / location", "Confirmed during review"]].map(([label, value]) => <tr key={label} className="border-b border-[#d7e1ed] last:border-0"><th className="px-4 py-3 font-medium text-[#4d5a6c]">{label}</th>{comparisonIds.map(id => <td key={id} className="px-4 py-3 text-[#10151f]">{value}</td>)}</tr>)}</tbody></table></div></section> : <p className="mt-4 text-xs text-[#4d5a6c]">Select <strong>Compare</strong> on two vehicles to see them side by side.</p>}</section> : null}
            {recommendedIds?.length && !selectedVehicle && !purchaseResultsReady ? <div className="pt-3"><p className="mb-3 text-xs font-semibold text-gray-500">{showAllVehicleOptions ? "All options" : "Options for you"}</p><div className="grid gap-3 sm:grid-cols-2">{visibleVehicles.map(vehicle => <button type="button" key={vehicle.vehicleId} onClick={() => selectVehicle(vehicle.vehicleId)} className="overflow-hidden rounded-xl border border-[#d7e1ed] bg-white text-left active:scale-[0.98]"><div className="h-32 bg-[#eef3f9]"><img src={vehicle.image} alt={vehicle.vehicleName} className="h-full w-full object-contain" /></div><div className="p-3"><h2 className="font-display text-lg font-bold">{vehicle.vehicleName}</h2><span className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-gray-500"><CarFront size={13} className="text-[#ad102b]" /> Choose</span></div></button>)}</div></div> : null}
            {selectedVehicle && !dashboardCreationField ? <div className="rounded-2xl border border-[#d7e1ed] bg-white p-4"><div className="flex items-center gap-3"><img src={selectedVehicle.image} alt="" className="h-14 w-20 rounded-lg bg-white object-contain" /><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ad102b]">{intent === "purchase" ? "Buying path selected" : "Selected vehicle"}</p><p className="mt-1 text-sm font-semibold">{selectedVehicle.vehicleName}</p></div><Check size={17} className="ml-auto text-[#ad102b]" /></div>{intent === "purchase" ? <p className="mt-3 text-xs leading-5 text-[#4d5a6c]">DreamCarz will confirm price, estimated payment, mileage, condition, location, and availability before presenting purchase terms.</p> : null}<div className="mt-4 flex flex-wrap gap-2" aria-label="Choose timing">{(["exploring", "soon", "this_week"] as const).map(item => <button type="button" key={item} onClick={() => { setTimeline(item); if (!isAuthenticated) openAccount(); }} className={`rounded-full border px-3 py-2 text-xs font-semibold ${timeline === item ? "border-black bg-[#10151f] text-white" : "border-[#d7e1ed] bg-white"}`}>{item === "exploring" ? (intent === "purchase" ? "I’m exploring" : "Just exploring") : item === "soon" ? "Soon" : "This week"}</button>)}</div>{timeline && !isAuthenticated ? <p className="mt-3 text-xs leading-5 text-gray-500">I’ll create your dashboard here and keep this vehicle path saved.</p> : null}{timeline ? <button type="button" onClick={() => void continueJourney()} disabled={sending} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#10151f] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{sending ? "Saving…" : isAuthenticated ? (intent === "purchase" ? "Continue purchase path" : "Save & continue") : "Create your dashboard"}<ArrowRight size={15} /></button> : null}</div> : null}
            {enrollmentReference ? <ConciergeEnrollmentPanel reference={enrollmentReference} onProgress={message => append({ id: `${Date.now()}-enrollment-progress`, role: "concierge", text: message })} /> : null}
            {notice ? <p className="text-sm text-red-700">{notice}</p> : null}
          </div>
          <div className="dc-assist-dock pointer-events-none fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 sm:inset-x-6 sm:bottom-6" style={keyboardInset ? { bottom: `${keyboardInset + 12}px` } : undefined}>
            <form onSubmit={submit} className="pointer-events-auto mx-auto w-full max-w-3xl dc-assist-composer">
              {selectedVehicle ? <div className="mb-2 flex min-h-14 items-center gap-3 rounded-2xl border border-[#d7e1ed] bg-white px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)]"><img src={selectedVehicle.image} alt="" className="h-10 w-16 shrink-0 object-contain" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#10151f]">{selectedVehicle.vehicleName}</p><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#ad102b]">Vehicle selected</p></div><button type="button" onClick={changeVehicle} className="shrink-0 text-xs font-semibold text-[#ad102b]">Change</button></div> : null}
              <div className={`dc-assist-input min-h-16 rounded-[28px] border bg-white px-2 ${secureFieldActive ? "border-[#ad102b] ring-2 ring-[#ad102b]/15" : "border-[#d4deeb]"}`}>
                {isRecording ? <div className="flex h-16 items-center gap-3 px-3"><div className="flex h-8 flex-1 items-center justify-center gap-1.5 text-[#ad102b]" aria-label="Listening to your voice input">{[0.45, 0.8, 1, 0.7, 0.5, 0.85, 0.6].map((base, index) => <span key={index} className="w-1 rounded-full bg-current" style={{ height: `${8 + (14 * base * (0.35 + voiceLevel))}px` }} />)}</div><span className="text-base font-medium text-[#10151f]">Listening…</span><button type="button" onClick={cancelVoiceInput} aria-label="Cancel voice input" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#cbd3df] text-[#10151f]"><X size={19} /></button></div> : <div className="flex h-16 items-center gap-2 px-2"><button type="button" onClick={() => setNotice("Attachments are collected only inside the protected DreamCarz workflow.")} aria-label="Attachments are available in protected workflows" className="grid h-10 w-9 shrink-0 place-items-center border-r border-[#e3e6ec] pr-2 text-[#545c6e] hover:text-[#ad102b]"><Paperclip size={18} /></button><label htmlFor="dreamcarz-concierge-input" className="sr-only">Ask DreamCarz Concierge</label><input ref={composerInputRef} id="dreamcarz-concierge-input" autoFocus={window.matchMedia("(pointer: fine)").matches} value={question} onChange={event => setQuestion(event.target.value)} maxLength={secureFieldActive && (dashboardCreationField === "password" || dashboardCreationField === "existingPassword") ? 128 : 240} disabled={sending} type={secureFieldActive && (dashboardCreationField === "password" || dashboardCreationField === "existingPassword") ? "password" : "text"} autoComplete={secureFieldActive && dashboardCreationField === "name" ? "name" : secureFieldActive && dashboardCreationField === "email" ? "email" : secureFieldActive && dashboardCreationField === "password" ? "new-password" : secureFieldActive && dashboardCreationField === "existingPassword" ? "current-password" : "off"} placeholder={composerPlaceholder} className="min-w-0 flex-1 bg-transparent py-3 text-[16px] text-[#10151f] outline-none placeholder:text-[#5a6577]" /><button type="button" onClick={() => void startVoiceInput()} disabled={sending} aria-label="Start DreamCarz voice input" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d4deeb] text-[#10151f] hover:border-[#ad102b] hover:text-[#ad102b] disabled:opacity-40"><Mic size={19} /></button><button type="submit" disabled={!question.trim() || sending} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#ad102b] text-white disabled:bg-[#69768a]" aria-label="Send to DreamCarz Concierge"><Send size={17} /></button></div>}
              </div>
              {!keyboardOpen ? <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 text-[11px] leading-4 text-[#555]">{privacyOpen ? <p className="max-w-xl text-[#555]">Your conversation is private and secure. Sensitive information is collected through protected DreamCarz verification screens.</p> : <button type="button" onClick={() => setPrivacyOpen(true)} className="inline-flex items-center gap-1.5 font-medium text-[#10151f]"><ShieldCheck size={13} className="text-[#ad102b]" /> Secure &amp; private <ChevronDown size={13} /></button>}{privacyOpen ? <button type="button" onClick={() => setPrivacyOpen(false)} className="font-semibold text-[#ad102b]">Less</button> : null}{dashboardCreationField ? <button type="button" onClick={() => setDashboardQuestionMode(value => !value)} className="font-semibold text-[#ad102b] underline underline-offset-4">{dashboardQuestionMode ? `Continue: ${dashboardPrompt}` : "Ask a question instead"}</button> : null}</div> : null}
            </form>
          </div>
        </div>
    </ConciergeWorkspace>
  );
}

