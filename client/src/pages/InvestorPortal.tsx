import "./partnership.css";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, BarChart3, BriefcaseBusiness, CircleDollarSign, FileCheck2, LineChart, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { estimateFleetAcquisitionCash } from "@shared/fleetPilot";
import { FundingPlanner } from "@/pages/dashboard/FleetPilot";
import { confirmedInventory, pilotAcquisitionCosts, pilotVehicleMsrp } from "@/lib/confirmedFleet";
import { useEffect, useMemo, useRef, useState } from "react";

const money = (cents: number | null | undefined) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format((cents ?? 0) / 100);
const percentage = (basisPoints: number) => `${(basisPoints / 100).toFixed(basisPoints % 100 ? 2 : 0)}%`;

const acquisitionMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const pilotPath = "/investor/fleet-pilot";

function FleetPilotLink() {
  return (
    <Link href={pilotPath} className="mt-6 dc-btn dc-dark">
      Sparta Nation Fleet Pilot <ArrowRight size={15} />
    </Link>
  );
}

function InvestorFleetPilot() {
  const [selectedId, setSelectedId] = useState<string | null>(confirmedInventory[0].id);
  const [showAll, setShowAll] = useState(false);
  const spotlight = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  function selectVehicle(id: string | null) {
    setSelectedId(id);
    spotlight.current?.scrollIntoView({ block: "start", behavior: reducedMotion ? "instant" : "smooth" });
  }
  const [scenarioPrices, setScenarioPrices] = useState<Record<string, string>>({});
  const selected = confirmedInventory.find(vehicle => vehicle.id === selectedId);
  const featured = confirmedInventory.slice(0, 4);
  const vehicles = showAll ? confirmedInventory : selected && !featured.includes(selected) ? [...featured.slice(0, 3), selected] : featured;
  const scenarioId = selected?.id ?? "custom";
  const confirmedCost = selected ? pilotAcquisitionCosts[selected.id] : undefined;
  const estimatedCashValue = selected?.estimatedCashValueCents ?? null;
  const estimatedAcquisitionCash = estimatedCashValue === null ? undefined : estimateFleetAcquisitionCash(estimatedCashValue);
  const initialPurchase = confirmedCost ?? estimatedAcquisitionCash;
  const scenarioPrice = scenarioPrices[scenarioId] ?? (initialPurchase === undefined ? "" : String(initialPurchase / 100));
  const selectedName = selected ? `${selected.year} ${selected.make} ${selected.model}` : "Custom funding scenario";

  return (
    <main className="dc-site dp-work dp-invest px-5 py-10 text-[var(--ink)] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/investor" className="text-sm font-semibold text-[var(--accent)]">
          ← Investor workspace
        </Link>
        <h1 className="mt-6 text-4xl font-bold sm:text-5xl">Sparta Nation Fleet Pilot</h1>
        <p className="mb-8 mt-4 max-w-3xl text-sm leading-6 text-[var(--muted)]">
          Choose a vehicle, then compare sharing the funding with other participants or covering the full target yourself. Figures are for planning only.
          This workspace accepts no funds or commitments.
        </p>
        <section aria-labelledby="pilot-vehicles" className="mb-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="pilot-vehicles" className="text-2xl font-bold">
              Choose a vehicle to model
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={selectedId === null}
                onClick={() => selectVehicle(null)}
                className={`border border-[var(--line)] px-4 py-2 text-sm font-semibold ${selectedId === null ? "dp-primary" : "text-[var(--accent)]"}`}
              >
                No vehicle · Custom scenario
              </button>
              <button
                type="button"
                aria-expanded={showAll}
                className="border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--accent)]"
                onClick={() => setShowAll(value => !value)}
              >
                {showAll ? "Show fewer vehicles" : `Show all ${confirmedInventory.length} vehicles`}
              </button>
            </div>
          </div>
          <p className="mb-4 text-sm text-[var(--muted)]">
            DreamCarz fleet photos for scenario planning. Vehicle-specific funding terms and commitments are pending.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {vehicles.map(vehicle => {
              const active = selectedId === vehicle.id;
              const cost = pilotAcquisitionCosts[vehicle.id];
              const scenario = Number(scenarioPrices[vehicle.id]);
              const estimated = vehicle.estimatedCashValueCents === null ? null : estimateFleetAcquisitionCash(vehicle.estimatedCashValueCents);
              const priceLabel =
                cost !== undefined
                  ? `Acquisition price ${acquisitionMoney.format(cost / 100)}`
                  : scenario > 0
                    ? `Scenario price ${acquisitionMoney.format(scenario)}`
                    : estimated === null
                      ? "Acquisition price pending"
                      : `Est. acquisition cash ${acquisitionMoney.format(estimated / 100)}`;
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectVehicle(vehicle.id)}
                  className={`group overflow-hidden border bg-white text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${active ? "border-[var(--accent)]" : "border-[var(--line)] hover:border-[var(--accent)]"}`}
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-50">
                    <img
                      className="h-full w-full object-contain transition-transform group-hover:scale-105"
                      src={vehicle.image}
                      alt={`${vehicle.color} ${vehicle.make} ${vehicle.model}`}
                      loading="lazy"
                    />
                  </div>
                  <div className="space-y-1 p-4">
                    <p className="text-xs text-[var(--muted)]">
                      {vehicle.type} · {vehicle.color}
                    </p>
                    <p className="font-semibold">
                      {vehicle.year} {vehicle.make} {vehicle.model}
                    </p>
                    <p className="text-sm text-[var(--muted)]">{priceLabel}</p>
                    <p className="text-sm font-semibold text-[var(--accent)]">
                      {vehicle.estimatedCashValueCents === null
                        ? "Cash estimate pending model-year verification"
                        : `Est. cash value ${money(vehicle.estimatedCashValueCents)}`}
                    </p>
                    <p className="pt-2 text-sm font-semibold text-[var(--accent)]">{active ? "Selected for planning" : "Select vehicle"}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
        <section aria-labelledby="selected-pilot-vehicle">
          <div ref={spotlight} className="relative mb-6 scroll-mt-6 overflow-hidden border border-[var(--line)] bg-white">
            {selected ? (
              <motion.div
                key={selected.id}
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.28 }}
                className="relative text-center"
              >
                <div className="relative isolate grid h-48 place-items-center overflow-hidden bg-slate-50 sm:h-72 lg:h-80">
                  <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,#fff_0%,#e2ebf7_75%)]" />
                  <motion.img
                    initial={reducedMotion ? false : { scale: 0.86, y: 18 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 20 }}
                    src={selected.image}
                    alt={`${selected.color} ${selectedName}`}
                    className="h-full min-h-0 w-full max-w-4xl object-contain px-4"
                  />
                </div>
                <div className="px-4 py-5">
                  <p className="text-sm text-[var(--accent)]">
                    {selected.type} · {selected.color}
                  </p>
                  <h2 id="selected-pilot-vehicle" className="mt-1 text-2xl font-bold sm:text-3xl" aria-live="polite">
                    {selectedName}
                  </h2>
                  <dl className="mt-3">
                    <dt className="text-sm text-[var(--muted)]">Estimated cash value</dt>
                    <dd className="mt-1 text-xl font-semibold text-[var(--accent)]">
                      {selected.estimatedCashValueCents === null ? "Pending model-year verification" : money(selected.estimatedCashValueCents)}
                    </dd>
                  </dl>
                  <p className="mx-auto mt-2 max-w-xl text-xs text-[var(--muted)]">
                    Based on Kelley Blue Book private-party benchmarks by model year. Actual value varies by trim, mileage, condition, and location.
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="px-5 py-6">
                <h2 id="selected-pilot-vehicle" className="text-2xl font-bold">
                  Custom funding scenario
                </h2>
                <p className="mt-2 text-sm text-[var(--muted)]">Set your own acquisition costs, funding target, and monthly assumptions.</p>
              </div>
            )}
          </div>
          <div className="dp-planner">
            <FundingPlanner
              key={scenarioId}
              investorPlanning
              msrpCents={selected ? pilotVehicleMsrp[selected.id] : undefined}
              vehicleInventoryCents={estimatedCashValue ?? undefined}
              estimatedPurchase={confirmedCost === undefined && estimatedAcquisitionCash !== undefined}
              vehiclePrice={{
                value: scenarioPrice,
                onChange: value => setScenarioPrices(current => ({ ...current, [scenarioId]: value })),
              }}
            />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function InvestorPortal() {
  const [pathname] = useLocation();
  const isFleetPilot = pathname === pilotPath;
  const { isAuthenticated, loading } = useAuth();
  const utils = trpc.useUtils();
  const overview = trpc.investorPortal.overview.useQuery(undefined, { enabled: isAuthenticated, retry: false, refetchOnWindowFocus: false });
  const savePlanningAmount = trpc.investorPortal.savePlanningAmount.useMutation({ onSuccess: () => void utils.investorPortal.overview.invalidate() });
  const [amountDollars, setAmountDollars] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      window.location.assign(isFleetPilot ? `/login?next=${encodeURIComponent(pilotPath)}` : "/investor-access");
    }
  }, [isAuthenticated, loading, isFleetPilot]);

  useEffect(() => {
    const saved = overview.data?.interest?.indicatedAmountCents;
    if (saved) setAmountDollars(String(saved / 100));
  }, [overview.data?.interest?.indicatedAmountCents]);

  const proposedCents = Math.max(0, Math.round(Number(amountDollars || 0) * 100));
  const targetRaiseCents = overview.data?.targetRaiseCents ?? 25_000_000;
  const localAllocationBps = Math.min(10_000, Math.round((proposedCents / targetRaiseCents) * 10_000));
  const currentAllocationBps = overview.data?.projection?.allocationBps ?? localAllocationBps;
  const latestMonthlyProfit = overview.data?.reports.at(-1)?.distributableProfitCents ?? null;
  const projectedMonthlyCents = latestMonthlyProfit === null ? null : Math.round(latestMonthlyProfit * (currentAllocationBps / 10_000));
  const chartData = useMemo(
    () =>
      (overview.data?.reports ?? []).map(report => ({
        period: report.periodMonth,
        reportedProfit: (report.distributableProfitCents ?? 0) / 100,
        illustrativePayout: Math.round((report.distributableProfitCents ?? 0) * (currentAllocationBps / 10_000)) / 100,
      })),
    [currentAllocationBps, overview.data?.reports]
  );

  const savePlan = async () => {
    if (!overview.data?.opportunity || proposedCents < 10_000) {
      setNote("Enter a planning amount of at least $100.");
      return;
    }
    try {
      setNote("");
      await savePlanningAmount.mutateAsync({ opportunityId: overview.data.opportunity.id, indicatedAmountCents: proposedCents });
      setNote("Your personal planning amount has been saved. This is not an investment, payment, reservation, or ownership allocation.");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Your planning amount could not be saved. Please try again.");
    }
  };

  if (loading || overview.isLoading)
    return (
      <div className="dc-site dp-work dp-invest text-[var(--ink)] grid place-items-center">
        <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
          <Loader2 className="h-5 w-5 animate-spin" />
          Opening protected investor workspace…
        </div>
      </div>
    );

  if (overview.error)
    return (
      <main className="dc-site dp-work dp-invest px-5 py-12 text-[var(--ink)]">
        <section className="mx-auto max-w-2xl border border-[var(--line)] bg-white p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">DreamCarz Investor Access</p>
          <h1 className="mt-3 text-4xl font-bold">Investor access is pending.</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--muted)]">
            This workspace is available only to verified DreamCarz accounts with an active Investor role. Create an account or sign in, then have a
            DreamCarz administrator grant Investor access.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/investor-access" className="dc-btn">
              Investor access <ArrowRight size={15} />
            </Link>
            <Link href="/" className="dc-btn dc-outline">
              Return to DreamCarz
            </Link>
          </div>
        </section>
      </main>
    );

  if (!isAuthenticated || !overview.isSuccess) return null;
  if (isFleetPilot) return <InvestorFleetPilot />;

  const { opportunity } = overview.data;
  if (!opportunity)
    return (
      <main className="dc-site dp-work dp-invest px-5 py-12 text-[var(--ink)]">
        <section className="mx-auto max-w-3xl border border-[var(--line)] bg-white p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Investor workspace</p>
          <h1 className="mt-3 text-4xl font-bold">Opportunity information is being prepared.</h1>
          <p className="mt-4 text-sm leading-6 text-[var(--muted)]">There is no investor opportunity available for this account to review at this time.</p>
          <FleetPilotLink />
        </section>
      </main>
    );

  return (
    <main className="dc-site dp-work dp-invest text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="dp-logo">
            <img src="/manus-storage/logo-dark-mark-crop_f052e278.png" alt="" />
            DreamCarz
          </Link>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--accent)]">
            <LockKeyhole size={14} /> Investor workspace
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-10 lg:py-14">
        <div className="mb-6">
          <FleetPilotLink />
        </div>
        <section className="grid gap-8 border-b border-[var(--line)] pb-10 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">Preliminary opportunity review</p>
            <h1 className="mt-3 text-4xl font-bold tracking-[-0.04em] sm:text-6xl">{opportunity.title}</h1>
            <p className="mt-5 max-w-2xl text-sm leading-6 text-[var(--muted)]">
              Review your personal planning allocation and published reporting in one controlled workspace. No investment, purchase, equity issuance, or
              payment is available on this page.
            </p>
          </div>
          <div className="border-l-2 border-[var(--accent)] pl-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--muted)]">Target raise</p>
            <p className="mt-1 text-4xl font-bold">{money(opportunity.targetRaiseCents)}</p>
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
              Status: <span className="font-semibold text-[var(--accent)]">{opportunity.status.replaceAll("_", " ")}</span>
            </p>
          </div>
        </section>

        <section className="mt-8 grid gap-5 md:grid-cols-3">
          <article className="border border-[var(--line)] bg-white p-5">
            <BriefcaseBusiness className="h-5 w-5 text-[var(--accent)]" />
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--muted)]">Your planning amount</p>
            <p className="mt-1 text-3xl font-bold">{money(proposedCents)}</p>
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Saved only to your private planning profile.</p>
          </article>
          <article className="border border-[var(--line)] bg-white p-5">
            <CircleDollarSign className="h-5 w-5 text-[var(--accent)]" />
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--muted)]">Illustrative allocation</p>
            <p className="mt-1 text-3xl font-bold">{percentage(currentAllocationBps)}</p>
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Planning amount ÷ stated target raise. Not equity or a binding allocation.</p>
          </article>
          <article className="border border-[var(--line)] bg-white p-5">
            <LineChart className="h-5 w-5 text-[var(--accent)]" />
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--muted)]">Illustrative monthly share</p>
            <p className="mt-1 text-3xl font-bold">{projectedMonthlyCents === null ? "—" : money(projectedMonthlyCents)}</p>
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Available only after DreamCarz publishes a reported distributable-profit figure.</p>
          </article>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
          <article className="border border-[var(--line)] bg-white p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">Allocation planner</p>
            <h2 className="mt-2 text-3xl font-bold">Explore your contribution level.</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
              Use this private tool to see the mathematical percentage represented by a planning amount. It does not take funds or create a commitment.
            </p>
            <label className="mt-6 block text-xs font-semibold text-[var(--muted)]">
              Planning amount (USD)
              <input
                value={amountDollars}
                onChange={event => setAmountDollars(event.target.value.replace(/[^0-9.]/g, ""))}
                inputMode="decimal"
                placeholder="Example: 5000"
                className="mt-2 h-12 w-full border border-[var(--line)] bg-white px-4 text-base text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              />
            </label>
            <button
              type="button"
              disabled={savePlanningAmount.isPending}
              onClick={() => void savePlan()}
              className="mt-4 inline-flex min-h-11 items-center gap-2 dp-primary px-4 text-xs font-bold disabled:opacity-50"
            >
              {savePlanningAmount.isPending ? "Saving…" : "Save my planning amount"} <ArrowRight size={14} />
            </button>
            {note && <p className="mt-4 text-xs leading-5 text-[var(--muted)]">{note}</p>}
            <div className="mt-6 border-t border-[var(--line)] pt-5 text-[11px] leading-5 text-[var(--muted)]">
              <ShieldCheck className="mr-2 inline h-4 w-4 text-[var(--accent)]" />
              No card, bank, wire, wallet, or payment information is requested or accepted in this workspace.
            </div>
          </article>
          <article className="border border-[var(--line)] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">Published reporting</p>
                <h2 className="mt-2 text-3xl font-bold">Performance and illustration.</h2>
              </div>
              <BarChart3 className="h-6 w-6 text-[var(--accent)]" />
            </div>
            {chartData.length ? (
              <>
                <p className="mt-3 text-xs leading-5 text-[var(--muted)]">
                  Reported distributable profit is shown alongside the mathematical illustration for your saved planning allocation. Past results do not
                  predict future outcomes.
                </p>
                <div className="mt-6 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 8, right: 10, bottom: 0, left: -20 }}>
                      <defs>
                        <linearGradient id="reportedProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.55} />
                          <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#e3e6ec" vertical={false} />
                      <XAxis dataKey="period" stroke="#737c8e" tick={{ fill: "#545c6e", fontSize: 11 }} tickLine={false} axisLine={false} />
                      <YAxis
                        stroke="#737c8e"
                        tick={{ fill: "#545c6e", fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={value => `$${Math.round(value / 1000)}k`}
                      />
                      <Tooltip
                        contentStyle={{ background: "#fff", border: "1px solid #e3e6ec", color: "#10151f" }}
                        formatter={(value: number, name: string) => [
                          `$${value.toLocaleString()}`,
                          name === "reportedProfit" ? "Reported distributable profit" : "Illustrative monthly share",
                        ]}
                      />
                      <Area type="monotone" dataKey="reportedProfit" stroke="var(--accent)" fill="url(#reportedProfit)" strokeWidth={2} />
                      <Area type="monotone" dataKey="illustrativePayout" stroke="#1c4469" fill="transparent" strokeWidth={2} strokeDasharray="5 5" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="mt-6 grid min-h-72 place-items-center border border-dashed border-[var(--line)] bg-slate-50 p-6 text-center">
                <div>
                  <FileCheck2 className="mx-auto h-7 w-7 text-[var(--accent)]" />
                  <p className="mt-4 text-sm font-semibold">No published financial report yet.</p>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[var(--muted)]">
                    The chart and any payout illustration remain unavailable until an authorized DreamCarz administrator publishes a sourced monthly
                    report.
                  </p>
                </div>
              </div>
            )}
          </article>
        </section>

        <section className="mt-8 border border-[var(--line)] bg-white p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">Important notice</p>
          <p className="mt-3 max-w-5xl text-xs leading-6 text-[var(--muted)]">
            This portal is an information and planning workspace only. It is not an offer to sell, a solicitation to buy, a prospectus, an investment
            contract, or a guarantee of any return. An illustrative percentage is simply a mathematical comparison of a planning amount to the stated
            target raise. Any actual offering, investor eligibility review, legal documentation, transfer of funds, equity issuance, or distribution
            requires separately approved legal, compliance, accounting, and payment processes.
          </p>
        </section>
      </div>
    </main>
  );
}
