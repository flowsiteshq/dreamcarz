import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { AdminOperationsContent } from "@/pages/dashboard/AdminOperations";
import FleetPilot from "@/pages/dashboard/FleetPilot";
import KaiSalesWorkspace from "@/components/KaiSalesWorkspace";
import { AlertTriangle, Bell, CalendarCheck, Car, ChevronRight, ClipboardCheck, FileText, KeyRound, Loader2, LogOut, Menu, PlugZap, ShieldCheck, Users, UserPlus, Phone, Mail, Search, RefreshCw, Wrench, Handshake } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";

const adminLinks = [
  { label: "Dashboard", id: "admin-dashboard", icon: ShieldCheck },
  { label: "Fleet", id: "admin-fleet", icon: Car },
  { label: "Fleet funding pilot", id: "admin-fleet-pilot", icon: Car },
  { label: "Tickets", id: "admin-tickets", icon: FileText },
  { label: "Leads", id: "admin-leads", icon: UserPlus },
  { label: "Kai Sales Assistant", id: "admin-kai", icon: UserPlus },
  { label: "Appointments", id: "admin-appointments", icon: CalendarCheck },
  { label: "Customers", id: "admin-customers", icon: Users },
  { label: "Partner Directory", id: "admin-partners", icon: Handshake },
  { label: "Rentals & sales", id: "admin-rentals", icon: ClipboardCheck },
  { label: "DCP & pricing", id: "admin-dcp", icon: FileText },
  { label: "Maintenance", id: "admin-maintenance", icon: Wrench },
  { label: "Users & roles", id: "admin-roles", icon: Users },
  { label: "Compliance", id: "admin-reviews", icon: ShieldCheck },
  { label: "Documents", id: "admin-documents", icon: FileText },
  { label: "Operations", id: "admin-operations", icon: ClipboardCheck },
  { label: "Integrations", id: "admin-integrations", icon: PlugZap },
];

function readAdminSection() {
  const id = `admin-${new URLSearchParams(window.location.search).get("section")}`;
  return adminLinks.find(item => item.id === id)?.id ?? "admin-dashboard";
}

function AdministratorLogin() {
  const utils = trpc.useUtils();
  const login = trpc.auth.login.useMutation();
  const requestPasswordReset = trpc.auth.requestPasswordReset.useMutation();
  const requestAdminAccess = trpc.auth.requestAdminAccess.useMutation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [view, setView] = useState<"signin" | "forgot" | "request">("signin");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    try {
      const user = await login.mutateAsync({ email, password });
      await utils.auth.me.invalidate();
      if (user.role !== "admin") {
        setError("This account does not have Administrator access.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign in could not be completed.");
    }
  };

  const submitForgot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    await requestPasswordReset.mutateAsync({ email });
    setNotice("If an account exists for that email, recovery instructions will be sent securely.");
  };

  const submitAccessRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    await requestAdminAccess.mutateAsync({ name, email, reason: reason || undefined });
    setNotice("Your request was submitted for super administrator review.");
  };

  const startGoogleSignIn = () => window.location.assign(`/api/auth/google?next=${encodeURIComponent("/admin")}`);

  const switchView = (nextView: typeof view) => {
    setView(nextView);
    setError(null);
    setNotice(null);
  };

  const fieldClass = "mt-2 h-12 w-full border border-gray-300 bg-white px-3 text-sm text-black outline-none focus:border-black";
  return <main className="min-h-screen bg-[#f7f6f3] p-5 text-black sm:p-8"><div className="mx-auto grid min-h-[calc(100vh-40px)] max-w-5xl overflow-hidden border border-[#242424] bg-white lg:grid-cols-[0.95fr_1.05fr]"><section className="bg-[#0b0d0e] p-7 text-white sm:p-10"><div className="flex items-center gap-3"><img src="/manus-storage/logo-light-mark-crop_649262e4.png" alt="DreamCarz" className="h-10 w-auto object-contain" /><img src="/manus-storage/logo-light-wordmark-crop_9e0a8d00.png" alt="DREAMCARZ" className="h-4 w-auto object-contain" /></div><div className="mt-20"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#cfad58]">Administrator portal</p><h1 className="mt-4 max-w-sm text-4xl font-bold leading-tight" style={{ fontFamily: "var(--font-display)" }}>Operate your fleet with clarity.</h1><p className="mt-5 max-w-sm text-sm leading-6 text-white/60">Authorized staff access only. Fleet, customers, policies, reviews, and operations stay in one controlled workspace.</p></div></section><section className="flex items-center p-7 sm:p-10"><div className="w-full max-w-sm"><div className="flex h-10 w-10 items-center justify-center bg-black text-[#cfad58]"><KeyRound size={17} /></div><p className="mt-6 text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Secure administrator access</p><h2 className="mt-2 text-3xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{view === "signin" ? "Sign in to Admin" : view === "forgot" ? "Recover access" : "Request access"}</h2><p className="mt-3 text-sm leading-6 text-gray-500">{view === "signin" ? "Use your authorized DreamCarz administrator account." : view === "forgot" ? "Enter your administrator email to begin password recovery." : "Tell the super administrator who you are and why access is needed."}</p>{notice && <p role="status" className="mt-5 border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}{view === "signin" && <><button type="button" onClick={startGoogleSignIn} className="mt-7 flex h-12 w-full items-center justify-center gap-2 border border-gray-300 text-sm font-semibold hover:bg-gray-50"><span className="text-base font-bold">G</span> Continue with Google</button><div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-[0.14em] text-gray-400"><span className="h-px flex-1 bg-gray-200" />or use email<span className="h-px flex-1 bg-gray-200" /></div><form onSubmit={submit} noValidate><label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Email<input value={email} onChange={event => setEmail(event.target.value)} type="email" autoComplete="email" required placeholder="you@example.com" className={fieldClass} /></label><label className="mt-4 block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Password<input value={password} onChange={event => setPassword(event.target.value)} type="password" autoComplete="current-password" required placeholder="Your password" className={fieldClass} /></label>{error && <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button type="submit" disabled={login.isPending} className="mt-6 flex h-12 w-full items-center justify-center gap-2 bg-black text-sm font-semibold text-white disabled:opacity-60">{login.isPending ? <Loader2 size={17} className="animate-spin" /> : "Sign in to Administrator portal"}<ChevronRight size={17} /></button></form><div className="mt-5 flex justify-between text-xs"><button type="button" onClick={() => switchView("forgot")} className="font-semibold underline underline-offset-4">Forgot password?</button><button type="button" onClick={() => switchView("request")} className="font-semibold underline underline-offset-4">Request access</button></div></>}{view === "forgot" && <form onSubmit={submitForgot} className="mt-7" noValidate><label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Email<input value={email} onChange={event => setEmail(event.target.value)} type="email" required placeholder="you@example.com" className={fieldClass} /></label><button type="submit" disabled={requestPasswordReset.isPending} className="mt-6 h-12 w-full bg-black text-sm font-semibold text-white">{requestPasswordReset.isPending ? "Sending…" : "Send recovery instructions"}</button><button type="button" onClick={() => switchView("signin")} className="mt-5 w-full text-xs font-semibold underline underline-offset-4">Back to sign in</button></form>}{view === "request" && <form onSubmit={submitAccessRequest} className="mt-7" noValidate><label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Full name<input value={name} onChange={event => setName(event.target.value)} required placeholder="Your name" className={fieldClass} /></label><label className="mt-4 block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Email<input value={email} onChange={event => setEmail(event.target.value)} type="email" required placeholder="you@example.com" className={fieldClass} /></label><label className="mt-4 block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Reason<textarea value={reason} onChange={event => setReason(event.target.value)} rows={3} placeholder="What access do you need?" className="mt-2 w-full border border-gray-300 bg-white p-3 text-sm text-black outline-none focus:border-black" /></label><button type="submit" disabled={requestAdminAccess.isPending} className="mt-6 h-12 w-full bg-black text-sm font-semibold text-white">{requestAdminAccess.isPending ? "Submitting…" : "Submit access request"}</button><button type="button" onClick={() => switchView("signin")} className="mt-5 w-full text-xs font-semibold underline underline-offset-4">Back to sign in</button></form>}</div></section></div></main>;
}

function AdminPortalOverview({ onOpen }: { onOpen: (section: string) => void }) {
  const fleet = trpc.operations.vehiclePassports.list.useQuery(undefined, { refetchOnWindowFocus: false });
  const calendar = trpc.operations.fleetCalendar.useQuery(undefined, { refetchOnWindowFocus: false });
  const queue = trpc.operations.getQueue.useQuery(undefined, { refetchOnWindowFocus: false });
  const transactions = trpc.operations.transactionConsole.useQuery({ query: undefined }, { refetchOnWindowFocus: false });
  const passports = fleet.data ?? [];
  const calendarEntries = calendar.data ?? [];
  const transactionRows = transactions.data ?? [];
  const attention = passports.filter(item => ["inspection_due", "maintenance_due", "out_of_service"].includes(item.readinessStatus)).length;
  const active = passports.filter(item => ["reserved", "active_rental"].includes(item.readinessStatus)).length;
  const available = passports.filter(item => item.readinessStatus === "available").length;
  const reviewCount = (queue.data?.applications ?? []).filter(item => ["submitted", "under_review", "needs_attention"].includes(item.status)).length + (queue.data?.reservations ?? []).filter(item => ["submitted", "under_review", "change_requested"].includes(item.status)).length + transactionRows.filter(item => ["manual_review", "verification_pending", "eligibility_review"].includes(item.status)).length;
  const metrics = [
    { label: "Tracked vehicles", value: passports.length, note: "Vehicle Passports", section: "admin-fleet", icon: Car, tone: "text-[#a87918]" },
    { label: "Available", value: available, note: "Readiness status", section: "admin-fleet", icon: ShieldCheck, tone: "text-emerald-700" },
    { label: "Reserved / active", value: active, note: "Current fleet movement", section: "admin-operations", icon: ClipboardCheck, tone: "text-blue-700" },
    { label: "Needs attention", value: attention, note: "Inspection or service", section: "admin-maintenance", icon: AlertTriangle, tone: "text-amber-700" },
    { label: "Manual reviews", value: reviewCount, note: "Human decision required", section: "admin-reviews", icon: Users, tone: "text-violet-700" },
  ];

  return <div className="space-y-6">
    <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="border border-[#e4dfd5] bg-white p-5 sm:p-7"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Today&apos;s command center</p><h3 className="mt-2 text-2xl font-bold tracking-[-0.04em] text-black sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>Run DreamCarz with clarity.</h3><p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500">Live fleet readiness, customer journeys, controlled policy administration, and manual review queues. Counts reflect recorded DreamCarz data only.</p><div className="mt-6 grid gap-px overflow-hidden border border-gray-200 bg-gray-200 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(metric => { const Icon = metric.icon; return <button type="button" key={metric.label} onClick={() => onOpen(metric.section)} className="min-h-[150px] bg-white p-4 text-left hover:bg-[#fbfaf7]"><Icon size={17} className={metric.tone} /><p className="mt-6 text-3xl font-bold text-black" style={{ fontFamily: "var(--font-display)" }}>{metric.value}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-gray-700">{metric.label}</p><p className="mt-1 text-[10px] text-gray-400">{metric.note}</p></button>; })}</div></div>
      <aside className="border border-[#1a1d1f] bg-[#0b0d0e] p-5 text-white"><div className="flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#cfad58]">Concierge operations</p><span className="h-2 w-2 rounded-full bg-emerald-400" /></div><h3 className="mt-5 text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>What needs attention?</h3><p className="mt-2 text-sm leading-6 text-white/55">Open the next controlled workspace. Financial collection, provider actions, and releases remain separately gated.</p><div className="mt-5 space-y-2"><button type="button" onClick={() => onOpen("admin-reviews")} className="flex h-11 w-full items-center justify-between border border-white/15 px-3 text-left text-xs font-semibold hover:border-[#cfad58]"><span>Review member queue</span><ChevronRight size={15} /></button><button type="button" onClick={() => onOpen("admin-partners")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><Handshake size={16} className="text-[#a8832d]" />Partner Directory</button><button type="button" onClick={() => onOpen("admin-fleet")} className="flex h-11 w-full items-center justify-between border border-white/15 px-3 text-left text-xs font-semibold hover:border-[#cfad58]"><span>Open fleet readiness</span><ChevronRight size={15} /></button><button type="button" onClick={() => onOpen("admin-dcp")} className="flex h-11 w-full items-center justify-between border border-white/15 px-3 text-left text-xs font-semibold hover:border-[#cfad58]"><span>Manage DCP policies</span><ChevronRight size={15} /></button></div></aside>
    </section>
    <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="border border-[#e4dfd5] bg-white p-5 sm:p-6"><div className="flex items-center justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Operations pulse</p><h3 className="mt-1 text-lg font-bold text-black">Recorded workflow activity</h3></div><button type="button" onClick={() => onOpen("admin-operations")} className="text-xs font-semibold text-black underline underline-offset-4">Open operations</button></div><div className="mt-5 grid gap-px border border-gray-200 bg-gray-200 sm:grid-cols-3"><button type="button" onClick={() => onOpen("admin-operations")} className="bg-[#fbfaf7] p-4 text-left"><p className="text-2xl font-bold text-black">{calendarEntries.length}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">Schedule windows</p></button><button type="button" onClick={() => onOpen("admin-rentals")} className="bg-[#fbfaf7] p-4 text-left"><p className="text-2xl font-bold text-black">{transactionRows.length}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">Recorded journeys</p></button><button type="button" onClick={() => onOpen("admin-reviews")} className="bg-[#fbfaf7] p-4 text-left"><p className="text-2xl font-bold text-black">{reviewCount}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">Review items</p></button></div></div>
      <div className="border border-[#e4dfd5] bg-white p-5 sm:p-6"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">Quick access</p><h3 className="mt-1 text-lg font-bold text-black">Open a management area</h3><div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => onOpen("admin-leads")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><UserPlus size={16} className="text-[#a8832d]" />Leads</button><button type="button" onClick={() => onOpen("admin-customers")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><Users size={16} className="text-[#a8832d]" />Customers</button><button type="button" onClick={() => onOpen("admin-fleet")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><Car size={16} className="text-[#a8832d]" />Fleet</button><button type="button" onClick={() => onOpen("admin-maintenance")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><Wrench size={16} className="text-[#a8832d]" />Maintenance</button><button type="button" onClick={() => onOpen("admin-dcp")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><FileText size={16} className="text-[#a8832d]" />DCP policies</button><button type="button" onClick={() => onOpen("admin-reviews")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><ClipboardCheck size={16} className="text-[#a8832d]" />Review queue</button><button type="button" onClick={() => onOpen("admin-roles")} className="flex min-h-[74px] flex-col justify-between border border-gray-200 p-3 text-left text-xs font-semibold hover:border-black"><ShieldCheck size={16} className="text-[#a8832d]" />Users &amp; roles</button></div></div>
    </section>
  </div>;
}

export default function AdminPortal() {
  const { user, loading, isAuthenticated } = useAuth();
  const logout = trpc.auth.logout.useMutation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(readAdminSection);
  const activeLabel = adminLinks.find(item => item.id === activeSection)?.label;

  const navigateTo = (id: string) => {
    setSidebarOpen(false);
    if (id === activeSection) return;
    const url = new URL(window.location.href);
    if (id === "admin-dashboard") url.searchParams.delete("section");
    else url.searchParams.set("section", id.slice(6));
    window.history.pushState({}, "", url);
    setActiveSection(id);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const syncSection = () => setActiveSection(readAdminSection());
    window.addEventListener("popstate", syncSection);
    return () => window.removeEventListener("popstate", syncSection);
  }, []);

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-[#f7f6f3]"><Loader2 size={26} className="animate-spin text-gray-400" /></main>;
  if (!isAuthenticated) return <AdministratorLogin />;
  if (user?.role !== "admin") return <main className="flex min-h-screen items-center justify-center bg-[#f7f6f3] p-5"><section className="max-w-md border border-[#ded8cf] bg-white p-8 text-center"><AlertTriangle className="mx-auto text-[#b88725]" size={28} /><h1 className="mt-4 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>Administrator access required</h1><p className="mt-3 text-sm leading-6 text-gray-500">This account does not have permission to open DreamCarz Administrator.</p><button type="button" onClick={() => logout.mutate()} className="mt-6 h-10 bg-black px-4 text-xs font-semibold text-white">Sign out</button></section></main>;

  return <div className="min-h-screen bg-[#f7f6f3] text-black"><aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-[#0b0d0e] text-white transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}><div className="flex h-20 items-center justify-between border-b border-white/10 px-6"><div className="flex items-center gap-3"><img src="/manus-storage/logo-light-mark-crop_649262e4.png" alt="DreamCarz" className="h-9 w-auto object-contain" /><img src="/manus-storage/logo-light-wordmark-crop_9e0a8d00.png" alt="DREAMCARZ" className="h-3.5 w-auto object-contain" /></div><button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden" aria-label="Close administrator navigation"><ChevronRight size={18} /></button></div><div className="min-h-0 overflow-y-auto px-4 pt-6"><p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Command Center</p><nav className="mt-3 space-y-1">{adminLinks.map((item) => { const Icon = item.icon; const selected = activeSection === item.id; return <button key={item.label} type="button" onClick={() => navigateTo(item.id)} aria-current={selected ? "page" : undefined} className={`flex h-11 w-full items-center gap-3 px-3 text-left text-sm font-medium ${selected ? "bg-[#2b291f] text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`}><Icon size={16} className={selected ? "text-[#d7aa46]" : "text-white/50"} />{item.label}</button>; })}</nav></div><div className="mt-auto border-t border-white/10 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-[#cfad58]">Authorized operator</p><p className="mt-2 text-sm font-semibold">{user.name || user.email || "Administrator"}</p><button type="button" onClick={() => logout.mutate()} className="mt-4 flex h-10 w-full items-center justify-center gap-2 border border-[#cfad58]/60 text-xs font-semibold text-[#f0cd77]"><LogOut size={14} /> Sign out</button></div></aside><div className="lg:pl-72"><header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#e4e0d9] bg-white/95 px-5 backdrop-blur sm:px-8"><div className="flex items-center gap-4"><button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden" aria-label="Open administrator navigation"><Menu size={20} /></button><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">DreamCarz</p><h1 className="text-base font-bold">Administrator</h1></div></div><div className="flex items-center gap-4"><button type="button" onClick={() => navigateTo("admin-dashboard")} className="hidden h-10 border border-gray-300 px-3 text-xs font-semibold sm:inline-flex">Command center</button><Bell size={18} className="text-gray-500" /><div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-[11px] font-bold text-white">{(user.name || user.email || "A").slice(0, 2).toUpperCase()}</div></div></header><main id="admin-dashboard" className="mx-auto max-w-[1680px] p-4 sm:p-6 lg:p-8"><header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8832d]">{activeSection === "admin-dashboard" ? "Operating overview" : "DreamCarz administration"}</p><h2 className="mt-2 text-3xl font-bold tracking-[-0.04em]" style={{ fontFamily: "var(--font-display)" }}>{activeSection === "admin-dashboard" ? `Good day, ${user.name?.split(" ")[0] || "Administrator"}.` : activeLabel}</h2>{activeSection === "admin-dashboard" && <p className="mt-2 text-sm text-gray-500">Recorded fleet, customer, review, and policy activity in one place.</p>}</div>{activeSection !== "admin-dashboard" && <button type="button" onClick={() => navigateTo("admin-dashboard")} className="flex h-11 items-center gap-2 bg-black px-4 text-xs font-semibold text-white"><ChevronRight size={15} className="rotate-180 text-[#cfad58]" /> Back to overview</button>}</header>{activeSection === "admin-dashboard" ? <AdminPortalOverview onOpen={navigateTo} /> : activeSection === "admin-fleet-pilot" ? <FleetPilot /> : activeSection === "admin-leads" ? <AdminLeads /> : activeSection === "admin-kai" ? <KaiSalesWorkspace /> : <AdminOperationsContent section={activeSection} onNavigate={navigateTo} />}</main></div></div>;
}

const leadStages = ["new", "new_meta_lead", "contacted", "qualified", "converted", "closed"] as const;
type LeadStage = typeof leadStages[number];
const stageName = (stage: LeadStage) => stage === "new_meta_lead" ? "New" : stage.charAt(0).toUpperCase() + stage.slice(1);
const leadSource = (source: string) => source === "meta_lead_ads" ? "Facebook / Instagram" : source === "facebook_landing_page" ? "Website" : source === "website_account" ? "Registered prospect" : "Manual";
const leadDate = (value: Date | string | null | undefined) => value ? new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : "—";

function AdminLeads() {
  const utils = trpc.useUtils();
  const leads = trpc.metaLeadAds.adminLeadDirectory.useQuery(undefined, { refetchOnWindowFocus: true, refetchInterval: 30000 });
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("all");
  const [source, setSource] = useState("all");
  const [campaign, setCampaign] = useState("all");
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const records = leads.data ?? [];
  const campaigns = Array.from(new Set(records.map(lead => lead.latestMetaAttribution?.campaignName || lead.latestMetaAttribution?.campaignId).filter((value): value is string => Boolean(value))));
  const filtered = records.filter(lead => 
    (stage === "all" || (stage === "new" ? ["new", "new_meta_lead"].includes(lead.stage) : lead.stage === stage)) &&
    (source === "all" || lead.primarySource === source) &&
    (campaign === "all" || (lead.latestMetaAttribution?.campaignName || lead.latestMetaAttribution?.campaignId) === campaign) &&
    [lead.contactName, lead.contactEmail, lead.contactPhone, lead.interest, lead.latestMetaAttribution?.formName, lead.latestMetaAttribution?.campaignName].some(value => (value ?? "").toLowerCase().includes(search.trim().toLowerCase()))
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / 25));
  const currentPage = Math.min(page, totalPages);
  useEffect(() => setPage(1), [search, stage, source, campaign]);
  const selectedRecord = records.find(lead => lead.id === selected);
  const detail = trpc.metaLeadAds.marketingLeadDetail.useQuery({ marketingLeadId: selected && selected > 0 ? selected : 1 }, { enabled: selected !== null && selected > 0 });
  const openRegistered = trpc.metaLeadAds.openRegisteredLead.useMutation({ onSuccess: async result => {
    await utils.metaLeadAds.adminLeadDirectory.invalidate();
    setSelected(result.id);
  } });
  const [nextStage, setNextStage] = useState<LeadStage>("new");
  const [note, setNote] = useState("");
  const save = trpc.metaLeadAds.updateMarketingLead.useMutation({ onSuccess: async () => {
    setNote("");
    await Promise.all([utils.metaLeadAds.adminLeadDirectory.invalidate(), utils.metaLeadAds.listMarketingLeads.invalidate(), utils.metaLeadAds.marketingLeadDetail.invalidate(), utils.operations.customerDirectory.invalidate()]);
  } });
  const field = "h-10 min-w-0 border border-gray-200 bg-white px-3 text-sm focus:border-black outline-none";
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-gray-600">Manage advertising leads, registered prospects and application follow-ups.</p>
      <button type="button" onClick={() => void leads.refetch()} className="flex h-10 items-center gap-2 border border-gray-300 bg-white px-4 text-sm font-semibold"><RefreshCw size={15} className={leads.isFetching ? "animate-spin" : ""} /> Refresh</button>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {(["new", "contacted", "qualified", "converted"] as const).map(key => <button type="button" key={key} onClick={() => setStage(stage === key ? "all" : key)} className={`border bg-white p-5 text-left ${stage === key ? "border-[#a8832d]" : "border-[#ded8cf]"}`}>
        <p className="text-sm font-medium text-gray-600">{stageName(key)} leads</p>
        <p className="mt-2 text-3xl font-bold">{leads.isSuccess ? records.filter(lead => key === "new" ? ["new", "new_meta_lead"].includes(lead.stage) : lead.stage === key).length : "—"}</p>
      </button>)}
    </div>
    <section className="border border-[#ded8cf] bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-bold">Lead inbox</h3><span className="text-xs text-gray-500">{leads.isSuccess ? `${filtered.length} of ${records.length} leads` : ""}</span></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <label className="flex items-center gap-2 border border-gray-200 px-3"><Search size={15} className="text-gray-500"/><input aria-label="Search leads" value={search} onChange={e => setSearch(e.target.value)} placeholder="Name, phone, email, interest" className="h-10 min-w-0 flex-1 text-sm outline-none"/></label>
        <select aria-label="Filter by status" value={stage} onChange={e => setStage(e.target.value)} className={field}><option value="all">All statuses</option>{leadStages.filter(key => key !== "new_meta_lead").map(key => <option key={key} value={key}>{stageName(key)}</option>)}</select>
        <select aria-label="Filter by source" value={source} onChange={e => setSource(e.target.value)} className={field}><option value="all">All sources</option>{["meta_lead_ads", "facebook_landing_page", "website_account", "manual"].map(key => <option key={key} value={key}>{leadSource(key)}</option>)}</select>
        <select aria-label="Filter by campaign" value={campaign} onChange={e => setCampaign(e.target.value)} className={field}><option value="all">All campaigns</option>{campaigns.map(key => <option key={key} value={key}>{key}</option>)}</select>
      </div>
      {leads.isLoading && <p className="py-10 text-center text-sm text-gray-500">Loading leads…</p>}
      {leads.isError && <p role="alert" className="py-6 text-sm text-red-700">{leads.error.message}</p>}
      {leads.isSuccess && <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-[#f4f1eb] text-xs text-gray-600"><tr>{["Prospect","Interest","Source / campaign","Submitted","Status","Actions"].map(label => <th key={label} scope="col" className="p-3 font-semibold">{label}</th>)}</tr></thead>
        <tbody>{filtered.slice((currentPage - 1) * 25, currentPage * 25).map(lead => <tr key={lead.id} className="border-b border-gray-100 align-top hover:bg-[#fbfaf7]">
          <td className="p-3"><p className="font-semibold">{lead.contactName || "Unnamed lead"}</p><p className="mt-1 text-xs break-all text-gray-600">{lead.contactEmail || "No email"}</p><p className="mt-1 text-xs text-gray-600">{lead.contactPhone || "No phone"}</p>{lead.account && <p className="mt-1 text-xs font-medium text-[#8a6513]">Registered account · {lead.account.transactionCount} journeys</p>}</td>
          <td className="p-3">{lead.interest || lead.latestMetaAttribution?.mappedInterest || "—"}</td>
          <td className="p-3"><p>{leadSource(lead.primarySource)}</p><p className="mt-1 max-w-[180px] text-xs text-gray-500">{lead.latestMetaAttribution?.campaignName || lead.latestMetaAttribution?.campaignId || "—"}</p></td>
          <td className="p-3 text-xs">{leadDate(lead.latestMetaAttribution?.submittedAt ?? lead.firstSeenAt)}</td>
          <td className="p-3"><span className={`inline-block whitespace-nowrap border px-2 py-1 text-xs font-semibold ${["new","new_meta_lead"].includes(lead.stage) ? "border-[#d9bd7d] bg-[#fbf4df] text-[#8a6513]" : "border-gray-200 bg-gray-50 text-gray-700"}`}>{stageName(lead.stage)}</span></td>
          <td className="p-3"><div className="flex items-center gap-3">
            {lead.contactPhone && <a href={`tel:${lead.contactPhone.replace(/[^+\d]/g, "")}`} aria-label="Call lead" title="Call lead"><Phone size={16}/></a>}
            {lead.contactEmail && <a href={`mailto:${encodeURIComponent(lead.contactEmail)}`} aria-label="Email lead" title="Email lead"><Mail size={16}/></a>}
            <button type="button" onClick={() => { setSelected(lead.id); setNextStage(lead.stage); setNote(""); save.reset(); openRegistered.reset(); }} className="font-semibold underline underline-offset-4">Open</button>
          </div></td>
        </tr>)}{!filtered.length && <tr><td colSpan={6} className="py-12 text-center text-gray-500">{records.length ? "No leads match your filters." : "No leads received yet."}</td></tr>}</tbody>
      </table></div>}
      {leads.isSuccess && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm"><p className="text-gray-500">Showing {filtered.length ? (currentPage - 1) * 25 + 1 : 0}–{Math.min(currentPage * 25, filtered.length)} of {filtered.length}</p><div className="flex gap-2"><button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="border border-gray-300 px-3 py-2 disabled:opacity-40">Previous</button><button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} className="border border-gray-300 px-3 py-2 disabled:opacity-40">Next</button></div></div>}
    </section>
    {selected !== null && <section className="border border-[#ded8cf] bg-white p-5 sm:p-6">
      <div className="flex justify-between gap-3"><h3 className="text-lg font-bold">{detail.data?.lead.contactName || selectedRecord?.contactName || "Lead details"}</h3><button type="button" onClick={() => setSelected(null)} className="text-sm underline">Close</button></div>
      {selectedRecord?.account && <div className="mt-4 border border-gray-200 bg-[#fbfaf7] p-4 text-sm">
        <h4 className="font-semibold">Registered DreamCarz profile</h4>
        <p className="mt-2 text-gray-600">{selectedRecord.account.email || "No email"} · {selectedRecord.account.phone || "No phone"}</p>
        <p className="mt-1 text-xs text-gray-500">Account created {leadDate(selectedRecord.account.createdAt)} · Last sign-in {leadDate(selectedRecord.account.lastSignedIn)}</p>
        <h5 className="mt-4 font-semibold">Application and transaction history</h5>
        {selectedRecord.account.transactions.length ? <div className="mt-2 space-y-2">{selectedRecord.account.transactions.map(transaction => <div key={transaction.reference} className="flex flex-wrap justify-between gap-2 border-t border-gray-200 pt-2"><div><p className="font-medium">{transaction.vehicleName}</p><p className="text-xs text-gray-500">{transaction.reference} · {transaction.transactionType}</p></div><div className="text-xs text-gray-600">{transaction.status.replaceAll("_", " ")} · {leadDate(transaction.updatedAt)}</div></div>)}</div> : <p className="mt-2 text-xs text-gray-500">No vehicle applications or transactions recorded.</p>}
      </div>}
      {selected < 0 && <div className="mt-4"><button type="button" disabled={openRegistered.isPending} onClick={() => openRegistered.mutate({ userId: -selected })} className="bg-black px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{openRegistered.isPending ? "Opening…" : "Start follow-up"}</button>{openRegistered.error && <p role="alert" className="mt-2 text-sm text-red-700">{openRegistered.error.message}</p>}</div>}
      {detail.isLoading && <p className="mt-4 text-sm text-gray-500">Loading details…</p>}
      {detail.isError && <p role="alert" className="mt-4 text-sm text-red-700">{detail.error.message}</p>}
      {detail.data && <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4"><p className="text-sm text-gray-600">{detail.data.lead.contactEmail || "No email"} · {detail.data.lead.contactPhone || "No phone"}</p>
          <label className="grid gap-2 text-sm font-semibold">Status<select value={nextStage} onChange={e => setNextStage(e.target.value as LeadStage)} className={field}>{leadStages.map(key => <option key={key} value={key}>{key === "new_meta_lead" ? "New (Meta)" : stageName(key)}</option>)}</select></label>
          <label className="grid gap-2 text-sm font-semibold">Follow-up note<textarea rows={3} maxLength={255} value={note} onChange={e => setNote(e.target.value)} className="border border-gray-200 p-3 text-sm font-normal" placeholder="Record a conversation or next step"/></label>
          <button type="button" disabled={save.isPending || (nextStage === detail.data.lead.stage && !note.trim())} onClick={() => save.mutate({ marketingLeadId: selected, stage: nextStage, note: note.trim() || undefined })} className="bg-black px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{save.isPending ? "Saving…" : "Save follow-up"}</button>
          {save.error && <p role="alert" className="text-sm text-red-700">{save.error.message}</p>}
          {save.isSuccess && <p role="status" className="text-sm text-emerald-700">Follow-up saved.</p>}
        </div>
        <div className="space-y-4"><h4 className="font-semibold">Activity</h4>{detail.data.activities.map(activity => <div key={activity.id} className="border-b border-gray-100 pb-2"><p className="break-words text-sm">{activity.summary}</p><p className="text-xs text-gray-500">{leadDate(activity.createdAt)}</p></div>)}
          {detail.data.metaRecords.map(record => <div key={record.id} className="border border-gray-200 p-3 text-sm"><p className="font-semibold">{record.formName || "Instant Form"}</p><p className="mt-1 text-gray-600">{record.campaignName || record.campaignId || "Campaign unavailable"}</p><p className="mt-1 text-gray-600">{leadDate(record.submittedAt)}</p></div>)}
        </div>
      </div>}
    </section>}
  </div>;
}
