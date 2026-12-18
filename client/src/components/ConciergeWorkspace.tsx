import { ArrowRight, Bookmark, CarFront, CircleUserRound, CreditCard, FileText, Headphones, RotateCcw, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import Navigation from "./Navigation";
import "./concierge.css";
import { Link } from "wouter";

type SavedPath = {
  vehicleName: string | null;
  vehicleImage: string | null;
  intent: "rental" | "purchase" | null | undefined;
  timeline: "exploring" | "soon" | "this_week" | null | undefined;
  nextStep: string | null | undefined;
};

type ConciergeWorkspaceProps = {
  dashboard: boolean;
  intent: "rental" | "purchase" | null;
  userName: string | null | undefined;
  isAuthenticated: boolean;
  hasSavedPath: boolean;
  savedPath: SavedPath;
  canResume: boolean;
  onResume: () => void;
  onNewConversation: () => void;
  onChoosePath: (path: "rental" | "purchase") => void;
  onChangeVehicle: () => void;
  onAccount: () => void;
  children: ReactNode;
};

const timelineLabel = (timeline: SavedPath["timeline"]) => timeline === "this_week" ? "This week" : timeline === "soon" ? "Soon" : timeline === "exploring" ? "Exploring" : null;
const savedPathHeading = (path: SavedPath["intent"], activePath: ConciergeWorkspaceProps["intent"]) => path && activePath && path !== activePath ? `Saved ${path === "rental" ? "rental" : "purchase"} path` : "Your saved path";
const resumeLabel = (path: SavedPath["intent"], activePath: ConciergeWorkspaceProps["intent"]) => path && activePath && path !== activePath ? `Resume ${path === "rental" ? "rental" : "purchase"}` : "Resume";

export function ConciergeWorkspace({
  dashboard,
  intent,
  userName,
  isAuthenticated,
  hasSavedPath,
  savedPath,
  canResume,
  onResume,
  onNewConversation,
  onChoosePath,
  onChangeVehicle,
  onAccount,
  children,
}: ConciergeWorkspaceProps) {
  const firstName = userName?.trim().split(/\s+/)[0] || "there";
  const pathHeading = savedPathHeading(savedPath.intent, intent);
  const continueLabel = resumeLabel(savedPath.intent, intent);

  return (
    <div className="dc-site dc-assist-page">
      <Navigation />
      <main aria-label={dashboard ? "DreamCarz Concierge dashboard" : "DreamCarz Concierge"}>
        <header className="dc-assist-bar">
          <div className="dc-wrap">
            <div><Headphones size={20}/> Concierge</div>
            {dashboard && isAuthenticated && <button type="button" onClick={onAccount} className="hidden sm:flex"><CircleUserRound size={16}/> {firstName}</button>}
            {hasSavedPath && !dashboard && <button type="button" onClick={onResume} className="hidden sm:flex"><Bookmark size={15}/> Saved</button>}
            {canResume && <button type="button" onClick={onResume}>Resume <ArrowRight size={14} /></button>}
            <button type="button" onClick={onNewConversation} aria-label="New DreamCarz Concierge conversation">
              <RotateCcw size={16} /> <span className="hidden sm:inline">New conversation</span><span className="sm:hidden">Reset</span>
            </button>
          </div>
        </header>
        <div className={dashboard ? "dc-assist-board" : ""}>
          {dashboard && <aside className="dc-assist-sidebar">
            <p>Ready to guide your next step.</p>
            <nav aria-label="Concierge actions">
              <button type="button" onClick={() => onChoosePath("rental")} aria-pressed={intent === "rental"}><CarFront /> Rent a vehicle</button>
              <button type="button" onClick={() => onChoosePath("purchase")} aria-pressed={intent === "purchase"}><CarFront /> Buy a vehicle</button>
              <button type="button" onClick={onChangeVehicle}><Bookmark /> Change vehicle</button>
              <Link href="/rent-to-own"><Sparkles /> Rent to Own</Link>
              <Link href="/dashboard/vehicles"><CarFront /> My vehicles / rentals</Link>
              <Link href="/dashboard/payments"><CreditCard /> Payments</Link>
              <button type="button" onClick={onAccount}><FileText /> Account &amp; documents</button>
              <Link href="/dashboard/support"><Headphones /> Help</Link>
            </nav>
            <p>Ask a question anytime. Your enrollment stays at the exact next step.</p>
          </aside>}
          <section className="min-w-0">{children}</section>
          {dashboard && <aside className="dc-assist-summary">
            <div className="rounded-2xl border border-[#e3e6ec] bg-white p-4">
              <div className="flex items-center justify-between gap-3"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#ad102b]">{pathHeading}</p>{canResume ? <button type="button" onClick={onResume} className="text-xs font-semibold text-black">{continueLabel}</button> : null}</div>
              {savedPath.vehicleImage ? <img src={savedPath.vehicleImage} alt="" className="mx-auto mt-3 h-24 w-full object-contain" /> : null}
              {savedPath.vehicleName ? <p className="mt-2 text-sm font-semibold leading-5">{savedPath.vehicleName}</p> : <p className="mt-3 text-sm text-gray-500">Choose a vehicle to start your path.</p>}
              <div className="mt-4 grid gap-2 border-t border-[#eeeeee] pt-3 text-xs text-gray-600">
                {savedPath.intent ? <p><strong className="text-black">Path</strong> · {savedPath.intent === "rental" ? "Renting" : "Buying"}</p> : null}
                {timelineLabel(savedPath.timeline) ? <p><strong className="text-black">Timing</strong> · {timelineLabel(savedPath.timeline)}</p> : null}
                {savedPath.nextStep ? <p><strong className="text-black">Next</strong> · {savedPath.nextStep}</p> : null}
              </div>
              {isAuthenticated ? <button type="button" onClick={onAccount} className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-black">My dashboard <ArrowRight size={13} /></button> : <button type="button" onClick={onAccount} className="mt-4 rounded-full bg-black px-3 py-2 text-xs font-semibold text-white">Create your dashboard</button>}
            </div>
          </aside>}
        </div>
      </main>
    </div>
  );
}
