import AccessFrame from "@/components/AccessFrame";
import "./partnership.css";
import AssociateTrainingHub from "@/components/AssociateTrainingHub";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  ChevronRight,
  Copy,
  Gauge,
  Handshake,
  Landmark,
  Loader2,
  Menu,
  MessageSquare,
  Plus,
  Share2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { QRCodeSVG } from "qrcode.react";

type Mode = "home" | "network" | "earnings" | "academy";
type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "closed";

const emptyLead = { contactName: "", contactEmail: "", contactPhone: "", interestType: "general" as const, notes: "", consentToContact: false };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const title = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, character => character.toUpperCase());
const leadTone: Record<LeadStatus, string> = {
  new: "text-sky-800",
  contacted: "text-violet-800",
  qualified: "text-[var(--accent)]",
  converted: "text-emerald-800",
  closed: "text-[var(--muted)]",
};

export default function Associates() {
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();
  const overview = trpc.associate.overview.useQuery(undefined, { retry: false, refetchOnWindowFocus: false, enabled: isAuthenticated });
  const wallet = trpc.wallet.mine.useQuery(undefined, { retry: false, refetchOnWindowFocus: false, enabled: Boolean(overview.data) });
  const ensure = trpc.associate.ensureProfile.useMutation({ onSuccess: () => void overview.refetch() });
  const addLead = trpc.associate.createLead.useMutation({
    onSuccess: () => {
      setLeadForm(emptyLead);
      setLeadOpen(false);
      void overview.refetch();
    },
  });
  const updateLead = trpc.associate.updateLead.useMutation({ onSuccess: () => void overview.refetch() });
  const [mode, setMode] = useState<Mode>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadForm, setLeadForm] = useState(emptyLead);
  const [copyState, setCopyState] = useState("Copy route");
  const [leadStatusDrafts, setLeadStatusDrafts] = useState<Record<number, LeadStatus>>({});

  useEffect(() => {
    if (overview.data && !overview.data.profile && !ensure.isPending) void ensure.mutateAsync();
  }, [overview.data, ensure]);

  const profile = overview.data?.profile;
  const referralLink = useMemo(() => {
    if (!profile || typeof window === "undefined") return "";
    const preview = /(^localhost$|^127\.0\.0\.1$|manus\.computer$)/.test(window.location.hostname);
    return `${preview ? "https://dreamcarz-xrgtgznf.manus.space" : window.location.origin}/login?ref=${encodeURIComponent(profile.referralCode)}`;
  }, [profile]);
  const leads = overview.data?.leads ?? [];
  const referrals = overview.data?.referrals ?? [];
  const commissions = overview.data?.commissionRecords ?? [];
  const conversionEvents = overview.data?.conversionEvents ?? [];
  const walletEntries = wallet.data?.entries ?? [];
  const walletCredit = wallet.data?.availableCreditCents ?? 0;
  const recordedCommission = commissions.reduce((total, record) => total + record.total, 0);
  const qualified = leads.filter(lead => lead.status === "qualified").length;
  const newLeadCount = leads.filter(lead => lead.status === "new").length;
  const pendingEntries = walletEntries.filter(entry => entry.status === "pending").length;
  const latestMilestone = useMemo(() => {
    const values = new Map<number, (typeof conversionEvents)[number]>();
    conversionEvents.forEach(event => {
      if (!values.has(event.referralId)) values.set(event.referralId, event);
    });
    return values;
  }, [conversionEvents]);

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const openMode = (next: Mode, anchor?: string) => {
    setMode(next);
    setMenuOpen(false);
    if (anchor) window.setTimeout(() => scrollTo(anchor), 0);
  };
  const feedback = (value: string) => {
    setCopyState(value);
    window.setTimeout(() => setCopyState("Copy route"), 1600);
  };
  const fallbackCopy = (value: string) => {
    const element = document.createElement("textarea");
    element.value = value;
    element.style.position = "fixed";
    element.style.opacity = "0";
    document.body.appendChild(element);
    element.select();
    const success = document.execCommand("copy");
    element.remove();
    return success;
  };
  const copyLink = async () => {
    if (!referralLink) return;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(referralLink);
      else if (!fallbackCopy(referralLink)) throw new Error();
      feedback("Copied");
    } catch {
      try {
        feedback(fallbackCopy(referralLink) ? "Copied" : "Copy unavailable");
      } catch {
        feedback("Copy unavailable");
      }
    }
  };
  const shareLink = async () => {
    if (!referralLink) return;
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({ title: "DreamCarz", text: "Explore DreamCarz through my referral route.", url: referralLink });
      feedback("Shared");
    } catch {
      feedback("Share unavailable");
    }
  };
  const submitLead = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!leadForm.consentToContact || addLead.isPending) return;
    await addLead.mutateAsync({
      contactName: leadForm.contactName,
      contactEmail: leadForm.contactEmail || undefined,
      contactPhone: leadForm.contactPhone || undefined,
      interestType: leadForm.interestType,
      consentToContact: true,
      notes: leadForm.notes || undefined,
    });
  };
  const saveLeadStatus = async (id: number, current: LeadStatus) => {
    const status = leadStatusDrafts[id] ?? current;
    if (status === current) return;
    await updateLead.mutateAsync({ id, status });
    setLeadStatusDrafts(drafts => {
      const next = { ...drafts };
      delete next[id];
      return next;
    });
  };

  if (authLoading || overview.isLoading || ensure.isPending) return <LoadingScreen />;
  if (!isAuthenticated)
    return <AssociateAccessScreen onContinue={() => setLocation("/login?next=/associates")} onEnroll={() => setLocation("/associate-enroll")} />;
  if (overview.error || !overview.data)
    return <AssociateAccessScreen restricted onContinue={() => setLocation("/dashboard")} onEnroll={() => setLocation("/associate-enroll")} />;

  const tabs: { id: Mode; label: string; icon: typeof Gauge }[] = [
    { id: "home", label: "Drive", icon: Gauge },
    { id: "network", label: "Network", icon: Handshake },
    { id: "earnings", label: "Capital", icon: Landmark },
    { id: "academy", label: "Drive School", icon: BookOpenCheck },
  ];

  return (
    <div className="dc-site dp-work dp-associate">
      <header className="fixed inset-x-0 top-0 z-30 border-b border-[var(--line)] bg-white backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1500px] items-center justify-between px-4 sm:px-7">
          <Link href="/" className="flex items-center gap-3">
            <DreamCarzBrand />
            <span className="hidden border-l border-[var(--line)] pl-3 text-[8px] font-bold uppercase tracking-[.14em] text-[var(--accent)] sm:block">
              Leverage
            </span>
          </Link>
          <div className="hidden items-center gap-2 xl:flex">
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => openMode(tab.id)}
                className={`flex h-[72px] items-center gap-2 px-5 text-xs font-semibold transition ${mode === tab.id ? "associate-tab-active" : "text-[var(--muted)] hover:text-[var(--accent)]"}`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => setLocation("/dashboard/notifications")}
              className="flex h-9 w-9 items-center justify-center text-[var(--muted)] hover:text-[var(--accent)]"
            >
              <Bell className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLocation("/dashboard/support")}
              className="hidden h-9 items-center gap-2 border border-[var(--line)] px-3 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] sm:flex"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Support
            </button>
            <button
              type="button"
              aria-label="Associate menu"
              onClick={() => setMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center border border-[var(--line)] xl:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => logout()} className="hidden px-2 text-xs font-semibold xl:flex">
              Sign out
            </button>
            <span className="hidden h-9 min-w-9 items-center justify-center rounded-full border border-[var(--line)] bg-white px-2 text-xs font-bold text-[var(--accent)] sm:flex">
              {(user?.name || "A").slice(0, 2).toUpperCase()}
            </span>
          </div>
        </div>
      </header>
      {menuOpen ? (
        <div className="fixed inset-0 z-50 xl:hidden">
          <button aria-label="Close menu" type="button" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/70" />
          <aside className="relative h-full w-[min(84vw,320px)] border-r border-[var(--line)] bg-white p-6">
            <button aria-label="Close menu" type="button" onClick={() => setMenuOpen(false)} className="ml-auto flex">
              <X className="h-5 w-5" />
            </button>
            <p className="mt-6 text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Associate portal</p>
            <div className="mt-5 space-y-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => openMode(tab.id)}
                  className="flex h-11 w-full items-center gap-3 text-left text-sm text-[var(--muted)]"
                >
                  <tab.icon className="h-4 w-4 text-[var(--accent)]" />
                  {tab.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => logout()} className="mt-10 text-xs text-[var(--muted)] hover:text-[var(--accent)]">
              Sign out
            </button>
          </aside>
        </div>
      ) : null}
      <main className="associate-ambient min-h-screen pt-[72px]">
        <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-7 sm:py-8">
          {mode === "home" ? (
            <HomeMode
              userName={user?.name?.split(" ")[0] || "Associate"}
              routeCode={profile?.referralCode || "Preparing route"}
              referrals={referrals.length}
              qualified={qualified}
              walletCredit={walletCredit}
              newLeads={newLeadCount}
              recordedCommission={recordedCommission}
              onLead={() => setLeadOpen(true)}
              onNetwork={() => openMode("network", "associate-referrals")}
              onCapital={() => openMode("earnings")}
              onAcademy={() => openMode("academy")}
            />
          ) : null}
          {mode === "network" ? (
            <NetworkMode
              referrals={referrals}
              leads={leads}
              route={referralLink}
              latestMilestone={latestMilestone}
              copyState={copyState}
              onCopy={() => void copyLink()}
              onShare={() => void shareLink()}
              onLead={() => setLeadOpen(true)}
              leadStatusDrafts={leadStatusDrafts}
              setLeadStatusDrafts={setLeadStatusDrafts}
              saveLeadStatus={saveLeadStatus}
              saving={updateLead.isPending}
              error={updateLead.error?.message}
            />
          ) : null}
          {mode === "earnings" ? (
            <EarningsMode
              commissionTotal={recordedCommission}
              walletCredit={walletCredit}
              commissions={commissions}
              entries={walletEntries}
              pendingEntries={pendingEntries}
              onWallet={() => setLocation("/dashboard/rewards")}
            />
          ) : null}
          {mode === "academy" ? <AcademyMode /> : null}
          <footer className="mt-10 flex flex-col gap-3 border-t border-[var(--line)] py-5 text-[11px] leading-5 text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
            <p>
              This private portal shows recorded account data. It does not promise earnings, rank qualification, financing, vehicle availability, DCP cash
              value, or ownership.
            </p>
            <button
              type="button"
              onClick={() => setLocation("/dashboard/support")}
              className="shrink-0 font-semibold text-[var(--accent)] hover:text-[var(--accent)]"
            >
              Contact support <ArrowRight className="ml-1 inline h-3 w-3" />
            </button>
          </footer>
        </div>
      </main>
      {leadOpen ? (
        <LeadModal
          value={leadForm}
          setValue={setLeadForm}
          onClose={() => setLeadOpen(false)}
          onSubmit={submitLead}
          pending={addLead.isPending}
          error={addLead.error?.message}
        />
      ) : null}
    </div>
  );
}

function HomeMode({
  userName,
  routeCode,
  referrals,
  qualified,
  walletCredit,
  newLeads,
  recordedCommission,
  onLead,
  onNetwork,
  onCapital,
  onAcademy,
}: {
  userName: string;
  routeCode: string;
  referrals: number;
  qualified: number;
  walletCredit: number;
  newLeads: number;
  recordedCommission: number;
  onLead: () => void;
  onNetwork: () => void;
  onCapital: () => void;
  onAcademy: () => void;
}) {
  return (
    <>
      <section className="dp-associate-banner">
        <img src="/drives/winter-welcome.webp" alt="" />
        <div>
          <p className="dc-eyebrow">DreamCarz Leverage</p>
          <h1 className="dc-title">
            Welcome, <em>{userName}.</em>
          </h1>
          <p>Manage your referral link, follow up with people who have given permission and track recorded activity.</p>
          <div className="dp-actions">
            <button type="button" onClick={onLead} className="dc-btn">
              <Plus size={16} /> Add a consented lead
            </button>
            <button type="button" onClick={onNetwork} className="dc-btn dc-outline">
              Explore your route <ArrowRight size={16} />
            </button>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 border-t pt-6 sm:grid-cols-4">
            <Metric label="Route code" value={routeCode} />
            <Metric label="Referrals" value={String(referrals)} />
            <Metric label="Qualified" value={String(qualified)} />
            <Metric label="New leads" value={String(newLeads)} />
          </div>
        </div>
      </section>
      <section className="relative mt-6 grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
        <article className="associate-glass p-7 sm:p-9">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--accent)]">Today’s route</p>
          <h2 className="mt-3 max-w-lg text-3xl font-bold tracking-[-.04em] text-[var(--ink)]">Manage your account</h2>
          <div className="mt-7 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            <ActionRow
              icon={Users}
              title="Build your network"
              copy="Add a consented contact or guide an existing lead to its next recorded stage."
              action="Open network"
              onClick={onNetwork}
            />
            <ActionRow
              icon={Landmark}
              title="See your recorded capital"
              copy="Review account-owned wallet credit and commission entries without payout claims."
              action="Open capital"
              onClick={onCapital}
            />
            <ActionRow
              icon={BookOpenCheck}
              title="Continue your training"
              copy="Use the focused operating guides to communicate clearly and confidently."
              action="Open drive school"
              onClick={onAcademy}
            />
          </div>
        </article>
        <article className="relative overflow-hidden associate-glass p-7 sm:p-9">
          <div className="absolute right-[-30px] top-[-30px] h-48 w-48 rounded-full border border-[var(--line)]" />
          <p className="relative text-[11px] font-bold uppercase tracking-[.2em] text-[var(--accent)]">Business pulse</p>
          <p className="relative mt-5 text-5xl font-bold tracking-[-.05em] text-[var(--ink)]">{money(recordedCommission)}</p>
          <p className="relative mt-2 text-sm text-[var(--muted)]">Recorded commissions</p>
          <div className="relative mt-9 flex flex-wrap gap-4 items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[.15em] text-[var(--muted)]">Wallet credit</p>
              <p className="mt-2 text-2xl font-bold text-[var(--accent)]">{money(walletCredit)}</p>
            </div>
            <button
              type="button"
              onClick={onCapital}
              className="flex min-h-10 items-center gap-2 border border-[var(--line)] px-3 text-xs font-bold text-[var(--accent)] hover:bg-rose-50"
            >
              View capital <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </section>
    </>
  );
}

function NetworkMode({
  referrals,
  leads,
  route,
  latestMilestone,
  copyState,
  onCopy,
  onShare,
  onLead,
  leadStatusDrafts,
  setLeadStatusDrafts,
  saveLeadStatus,
  saving,
  error,
}: {
  referrals: any[];
  leads: any[];
  route: string;
  latestMilestone: Map<number, any>;
  copyState: string;
  onCopy: () => void;
  onShare: () => void;
  onLead: () => void;
  leadStatusDrafts: Record<number, LeadStatus>;
  setLeadStatusDrafts: React.Dispatch<React.SetStateAction<Record<number, LeadStatus>>>;
  saveLeadStatus: (id: number, current: LeadStatus) => Promise<void>;
  saving: boolean;
  error?: string;
}) {
  return (
    <div className="pt-5 sm:pt-8">
      <section className="max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--accent)]">Network mode</p>
        <h1 className="mt-3 text-4xl font-bold tracking-[-.04em] text-[var(--ink)] sm:text-6xl">Your referral network</h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--muted)]">Share your referral link with permission and follow up with your contacts.</p>
      </section>
      <section id="associate-referrals" className="mt-8 grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
        <article className="associate-glass p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Your referral route</p>
          <h2 className="mt-3 text-2xl font-bold text-[var(--ink)]">Share your link</h2>
          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="w-fit bg-white p-2">
              <QRCodeSVG value={route || "https://dreamcarz-xrgtgznf.manus.space/login"} size={120} level="M" includeMargin={false} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="break-all border border-[var(--line)] bg-slate-50 p-3 text-[11px] leading-5 text-[var(--muted)]">
                {route || "Preparing secure referral route…"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={!route} onClick={onCopy} className="h-10 dp-primary px-3 text-xs font-bold disabled:opacity-50">
                  <Copy className="mr-1.5 inline h-3.5 w-3.5" />
                  {copyState}
                </button>
                <button
                  type="button"
                  disabled={!route}
                  onClick={onShare}
                  className="h-10 border border-[var(--line)] px-3 text-xs font-semibold text-[var(--ink)] disabled:opacity-50"
                >
                  <Share2 className="mr-1.5 inline h-3.5 w-3.5" />
                  Share
                </button>
              </div>
            </div>
          </div>
        </article>
        <article className="associate-glass p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Your referrals</p>
          <h2 className="mt-3 text-2xl font-bold text-[var(--ink)]">Recorded relationship status</h2>
          <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {referrals.length ? (
              referrals.slice(0, 5).map(referral => {
                const milestone = latestMilestone.get(referral.id);
                return (
                  <div key={referral.id} className="flex items-center justify-between gap-4 py-4">
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">Referral #{referral.id}</p>
                      <p className="mt-1 text-[11px] text-[var(--muted)]">
                        {milestone
                          ? `${title(milestone.eventType)} · ${new Date(milestone.createdAt).toLocaleDateString()}`
                          : "No conversion milestone recorded."}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">{title(referral.status)}</span>
                  </div>
                );
              })
            ) : (
              <p className="py-10 text-sm text-[var(--muted)]">No referral relationships are recorded yet.</p>
            )}
          </div>
          <p className="mt-4 text-[11px] leading-5 text-[var(--muted)]">
            Customer identity, application details, screening, and eligibility decisions remain private.
          </p>
        </article>
      </section>
      <section id="associate-leads" className="mt-4 associate-glass p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Contacts</p>
            <h2 className="mt-3 text-2xl font-bold text-[var(--ink)]">Your consented connections</h2>
          </div>
          <button type="button" onClick={onLead} className="h-10 dp-primary px-4 text-xs font-bold ">
            <Plus className="mr-1.5 inline h-3.5 w-3.5" />
            New lead
          </button>
        </div>
        <div className="mt-7 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {leads.length ? (
            leads.slice(0, 8).map(lead => {
              const current = lead.status as LeadStatus;
              const draft = leadStatusDrafts[lead.id] ?? current;
              return (
                <div key={lead.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">{lead.contactName}</p>
                    <p className="mt-1 text-[11px] text-[var(--muted)]">{title(lead.interestType)} · permission recorded</p>
                    {lead.consentToContact ? (
                      <p className="mt-2 text-xs text-[var(--muted)]">
                        {lead.contactEmail || "No email recorded"}
                        {lead.contactPhone ? ` · ${lead.contactPhone}` : ""}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wide ${leadTone[current]}`}>{title(current)}</span>
                    <select
                      aria-label={`Lead stage for ${lead.contactName}`}
                      value={draft}
                      onChange={event => setLeadStatusDrafts(items => ({ ...items, [lead.id]: event.target.value as LeadStatus }))}
                      className="h-9 border border-[var(--line)] bg-white px-2 text-xs text-[var(--ink)] outline-none"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="qualified">Qualified</option>
                      <option value="converted">Converted</option>
                      <option value="closed">Closed</option>
                    </select>
                    <button
                      type="button"
                      disabled={draft === current || saving}
                      onClick={() => void saveLeadStatus(lead.id, current)}
                      className="h-9 border border-[var(--line)] px-3 text-[11px] font-semibold text-[var(--muted)] disabled:opacity-35"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-14 text-center">
              <Users className="mx-auto h-6 w-6 text-[var(--accent)]" />
              <p className="mt-4 text-sm text-[var(--muted)]">No leads added yet.</p>
              <p className="mt-1 text-xs text-[var(--muted)]">Begin only when a person has agreed to be contacted.</p>
            </div>
          )}
        </div>
        {error ? <p className="mt-3 text-xs text-red-800">{error}</p> : null}
      </section>
    </div>
  );
}

function EarningsMode({
  commissionTotal,
  walletCredit,
  commissions,
  entries,
  pendingEntries,
  onWallet,
}: {
  commissionTotal: number;
  walletCredit: number;
  commissions: any[];
  entries: any[];
  pendingEntries: number;
  onWallet: () => void;
}) {
  return (
    <div className="pt-5 sm:pt-8">
      <section className="max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--accent)]">Capital mode</p>
        <h1 className="mt-3 text-4xl font-bold tracking-[-.04em] text-[var(--ink)] sm:text-6xl">Wallet and commissions</h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--muted)]">
          Review your account history. These entries do not predict payouts, eligibility or future earnings.
        </p>
      </section>
      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <article
          id="associate-wallet"
          className="relative overflow-hidden border border-[var(--line)] bg-[radial-gradient(circle_at_80%_15%,rgba(227,178,74,.2),transparent_30%),linear-gradient(145deg,#19150c,#0d0e10_65%)] p-8"
        >
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">DCP & wallet</p>
          <div className="mt-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-5xl font-bold tracking-[-.05em] text-[var(--ink)]">{money(walletCredit)}</p>
              <p className="mt-2 text-sm text-[var(--muted)]">Posted account credit</p>
            </div>
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-[7px] border-[var(--accent)] text-center">
              <Wallet className="h-6 w-6 text-[var(--accent)]" />
            </div>
          </div>
          <div className="mt-10 flex items-center justify-between border-t border-[var(--line)] pt-5">
            <span className="text-xs text-[var(--muted)]">
              {pendingEntries} pending record{pendingEntries === 1 ? "" : "s"}
            </span>
            <button type="button" onClick={onWallet} className="text-xs font-bold text-[var(--accent)]">
              Open wallet history <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
            </button>
          </div>
        </article>
        <article className="associate-glass p-8">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Recorded commissions</p>
          <p className="mt-8 text-5xl font-bold tracking-[-.05em] text-[var(--ink)]">{money(commissionTotal)}</p>
          <p className="mt-2 text-sm text-[var(--muted)]">Recorded total across the available ledger</p>
          <div className="mt-10 border-t border-[var(--line)] pt-5">
            <p className="text-xs leading-5 text-[var(--muted)]">
              Commission records are an account history. They are not payment instructions, payout approvals, or future earnings projections.
            </p>
          </div>
        </article>
      </section>
      <section id="associate-ledger" className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_.8fr]">
        <article className="associate-glass overflow-hidden">
          <div className="p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Commission ledger</p>
            <h2 className="mt-3 text-2xl font-bold text-[var(--ink)]">Recorded detail</h2>
          </div>
          <div className="overflow-x-auto border-t border-[var(--line)]">
            <table className="min-w-[700px] w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-[.12em] text-[var(--muted)]">
                <tr>
                  <th className="px-6 py-4 font-medium">Period</th>
                  <th className="px-3 py-4 font-medium">Referral</th>
                  <th className="px-3 py-4 font-medium">Residual</th>
                  <th className="px-3 py-4 font-medium">DCP match</th>
                  <th className="px-6 py-4 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {commissions.length ? (
                  commissions.map(record => (
                    <tr key={record.id} className="border-t border-[var(--line)] text-[var(--muted)]">
                      <td className="px-6 py-4 font-semibold text-[var(--ink)]">{record.month}</td>
                      <td className="px-3 py-4">{money(record.referralBonus)}</td>
                      <td className="px-3 py-4">{money(record.residualIncome)}</td>
                      <td className="px-3 py-4">{money(record.dcpMatching)}</td>
                      <td className="px-6 py-4 text-right font-bold text-[var(--accent)]">{money(record.total)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-14 text-center text-sm text-[var(--muted)]">
                      No recorded commission entries are available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
        <article aria-label="Recent wallet activity" className="associate-glass p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Recent activity</p>
          <h2 className="mt-3 text-2xl font-bold text-[var(--ink)]">Wallet trail</h2>
          <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {entries.slice(0, 5).length ? (
              entries.slice(0, 5).map(entry => (
                <div key={entry.id} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-xs font-semibold text-[var(--ink)]">{title(entry.entryType)}</p>
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      {new Date(entry.createdAt).toLocaleDateString()} · {title(entry.status)}
                    </p>
                  </div>
                  <p className="text-xs font-bold text-[var(--accent)]">{money(Math.abs(entry.amountCents))}</p>
                </div>
              ))
            ) : (
              <p className="py-10 text-sm text-[var(--muted)]">No wallet activity is recorded yet.</p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}

function AcademyMode() {
  return (
    <div className="pt-5 sm:pt-8">
      <section className="max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--accent)]">Drive school</p>
        <h1 className="mt-3 text-4xl font-bold tracking-[-.04em] text-[var(--ink)] sm:text-6xl">Associate training</h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--muted)]">
          Short, practical guides for permission-based outreach and accurate DreamCarz communication.
        </p>
      </section>
      <section className="mt-8 dp-academy">
        <AssociateTrainingHub />
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-bold uppercase tracking-[.15em] text-[var(--muted)]">{label}</p>
      <p className="mt-2 text-base font-bold text-[var(--ink)]">{value}</p>
    </div>
  );
}
function ActionRow({
  icon: Icon,
  title,
  copy,
  action,
  onClick,
}: {
  icon: typeof Users;
  title: string;
  copy: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="group flex w-full items-center gap-4 py-5 text-left">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--line)] text-[var(--accent)]">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[var(--ink)]">{title}</span>
        <span className="mt-1 block max-w-md text-xs leading-5 text-[var(--muted)]">{copy}</span>
      </span>
      <span className="hidden text-[11px] font-bold uppercase tracking-[.14em] text-[var(--accent)] sm:block">{action}</span>
      <ChevronRight className="h-4 w-4 text-[var(--accent)]" />
    </button>
  );
}

function LeadModal({
  value,
  setValue,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  value: typeof emptyLead;
  setValue: React.Dispatch<React.SetStateAction<typeof emptyLead>>;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => Promise<void>;
  pending: boolean;
  error?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:justify-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="associate-lead-title"
        className="max-h-[96dvh] overflow-y-auto w-full max-w-xl border border-[var(--line)] bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Permission-based outreach</p>
            <h2 id="associate-lead-title" className="mt-3 text-2xl font-bold text-[var(--ink)]">
              Add a consented lead
            </h2>
          </div>
          <button type="button" aria-label="Close lead form" onClick={onClose}>
            <X className="h-5 w-5 text-[var(--muted)] hover:text-[var(--accent)]" />
          </button>
        </div>
        <form onSubmit={event => void onSubmit(event)} className="mt-6 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={value.contactName}
              onChange={event => setValue(current => ({ ...current, contactName: event.target.value }))}
              aria-label="Contact name"
              placeholder="Contact name"
              className="h-11 border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            />
            <select
              value={value.interestType}
              aria-label="Interest type"
              onChange={event => setValue(current => ({ ...current, interestType: event.target.value as typeof current.interestType }))}
              className="h-11 border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            >
              <option value="general">General interest</option>
              <option value="membership">Membership</option>
              <option value="rental">Rental</option>
              <option value="purchase">Purchase</option>
              <option value="fleet_partner">Fleet Partner</option>
              <option value="associate">Associate</option>
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="email"
              value={value.contactEmail}
              onChange={event => setValue(current => ({ ...current, contactEmail: event.target.value }))}
              aria-label="Email (or phone)"
              placeholder="Email (or phone)"
              className="h-11 border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            />
            <input
              value={value.contactPhone}
              onChange={event => setValue(current => ({ ...current, contactPhone: event.target.value }))}
              aria-label="Phone (or email)"
              placeholder="Phone (or email)"
              className="h-11 border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            />
          </div>
          <textarea
            value={value.notes}
            onChange={event => setValue(current => ({ ...current, notes: event.target.value }))}
            aria-label="Private notes (optional)"
            placeholder="Private notes (optional)"
            className="min-h-[88px] border border-[var(--line)] bg-white p-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
          />
          <label className="flex gap-2 text-xs leading-5 text-[var(--muted)]">
            <input
              type="checkbox"
              checked={value.consentToContact}
              onChange={event => setValue(current => ({ ...current, consentToContact: event.target.checked }))}
              className="mt-1"
            />{" "}
            This person has agreed to be contacted by DreamCarz and this Associate.
          </label>
          <button
            disabled={!value.consentToContact || pending || (!value.contactEmail && !value.contactPhone)}
            className="mt-2 h-11 dp-primary text-sm font-bold text-black  disabled:opacity-40"
          >
            {pending ? "Saving…" : "Save consented lead"}
          </button>
          {error ? <p className="text-xs text-red-800">{error}</p> : null}
        </form>
      </div>
    </div>
  );
}

function DreamCarzBrand() {
  return (
    <span className="dp-logo">
      <img src="/manus-storage/logo-dark-mark-crop_f052e278.png" alt="" />
      <span>DreamCarz</span>
    </span>
  );
}

function LoadingScreen() {
  return (
    <div className="dc-site flex min-h-screen flex-col items-center justify-center">
      <DreamCarzBrand />
      <div className="mt-5 flex items-center">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
        <span className="ml-3 text-sm">Opening your Associate experience…</span>
      </div>
    </div>
  );
}
function AssociateAccessScreen({ onContinue, onEnroll, restricted = false }: { onContinue: () => void; onEnroll: () => void; restricted?: boolean }) {
  return (
    <AccessFrame
      image="/drives/winter-welcome.webp"
      title={
        restricted ? (
          <>
            Associate access <em>is not active.</em>
          </>
        ) : (
          <>
            Your Associate <em>workspace.</em>
          </>
        )
      }
      description={
        restricted
          ? "Associate access starts after a verified $149 enrollment payment and an active $49 monthly subscription. Existing role access remains protected."
          : "Sign in to manage your referrals and leads, review your wallet and commissions, and open your training materials."
      }
    >
      <div className="dp-actions">
        <button type="button" onClick={onContinue} className="dc-btn">
          {restricted ? "Return to account" : "Sign in"} <ArrowRight size={16} />
        </button>
        <button type="button" onClick={onEnroll} className="dc-btn dc-outline">
          Enroll as an Associate
        </button>
      </div>
    </AccessFrame>
  );
}
