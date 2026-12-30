import { dollars, getVehicleRentalRate } from "@/lib/rentalRates";
import { assignedPickup } from "@shared/vehiclePickup";
import {
  ArrowRight,
  CalendarDays,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  CreditCard,
  FileText,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  WalletCards,
} from "lucide-react";
import { Link } from "wouter";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { ActiveRentalSummary } from "@/components/ActiveRentalSummary";
import { APPROVED_TRANSACTION_VEHICLES } from "@shared/transactionLifecycle";


const FEATURED_VEHICLE_IDS = [
  "2024-chevrolet-malibu-gray",
  "2022-chevrolet-traverse-white",
  "2024-ford-fusion-gray",
  "2020-chevrolet-equinox-black",
] as const;

const dashboardActions = [
  { icon: Car, label: "Rent a vehicle", detail: "Choose a car and dates.", href: "/concierge?intent=rental" },
  { icon: ClipboardCheck, label: "Buy a vehicle", detail: "Find a car to buy.", href: "/concierge?intent=purchase" },
  { icon: Star, label: "Rent to own", detail: "See how it works.", href: "/rent-to-own" },
  { icon: Compass, label: "Plan my journey", detail: "See your next steps.", href: "/dashboard/dream-journey" },
] as const;

const quickActions = [
  { icon: CalendarDays, label: "Schedule appointment", href: "/dashboard/appointments" },
  { icon: ShieldCheck, label: "Verify identity", href: "/dashboard/dreamcarz-id" },
  { icon: FileText, label: "Upload documents", href: "/dashboard/rental-setup" },
  { icon: CreditCard, label: "Payments", href: "/dashboard/payments" },
  { icon: CalendarDays, label: "Reservations", href: "/dashboard/reservations" },
  { icon: CheckCircle2, label: "Contact support", href: "/dashboard/support" },
] as const;

type ApprovedVehicleId = keyof typeof APPROVED_TRANSACTION_VEHICLES;

function findVehicle(vehicleId: string | null | undefined) {
  if (!vehicleId || !(vehicleId in APPROVED_TRANSACTION_VEHICLES)) return null;
  const approved = APPROVED_TRANSACTION_VEHICLES[vehicleId as ApprovedVehicleId];
  const image = confirmedInventory.find(item => item.id === vehicleId)?.image ?? approved.image;
  return { ...approved, image };
}

function humanize(value: string | null | undefined) {
  return value ? value.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase()) : "Not started";
}

export default function Dashboard() {
  const { user } = useAuth();
  const overview = trpc.dreamcarzId.overview.useQuery(undefined, { staleTime: 30_000 });
  const masterProgram = trpc.masterProgram.publicConfiguration.useQuery(undefined, { staleTime: 5 * 60_000 });
  const firstName = user?.name?.split(" ")[0] || "Member";
  const openTransaction = overview.data?.transactions.find(transaction => !["settled", "cancelled", "closed", "completed", "canceled", "declined"].includes(transaction.status)) ?? null;
  const transactionVehicle = findVehicle(openTransaction?.vehicleId);
  const savedVehicle = findVehicle(overview.data?.conciergeJourney?.selectedVehicleId);
  const request = trpc.dreamcarzId.requestedVehicle.useQuery(undefined, {
    enabled: !!user && !!overview.data && !openTransaction && !savedVehicle,
    staleTime: 30_000,
    retry: false,
  });
  const requestedCar = !openTransaction && !savedVehicle && request.data &&
    !overview.data?.transactions.some(item => +new Date(item.updatedAt) >= +new Date(request.data!.requestedAt))
    ? confirmedInventory.find(car => car.id === request.data?.vehicleId)
    : undefined;
  const requestRate = requestedCar && getVehicleRentalRate(requestedCar);
  const requestPath = requestedCar ? `/vehicle?id=${requestedCar.id}` : null;
  const focusVehicle = transactionVehicle ?? savedVehicle ?? findVehicle(requestedCar?.id);
  const membership = overview.data?.membership ?? null;
  const journeyIntent = overview.data?.conciergeJourney?.intent;
  const memberStatus = overview.data?.accountStanding ? humanize(overview.data.accountStanding) : "Loading";
  const configuredPlan = membership ? masterProgram.data?.membershipPlans.find(plan => plan.code === membership.plan.code.toUpperCase()) ?? null : null;

  return (
    <DashboardShell title="My Dashboard">
      <div className="mx-auto max-w-[1500px] space-y-5 pb-7 lg:space-y-6">
        <section className="dc-account-welcome">
          <div>
            <h2>Welcome back, <em>{firstName}.</em></h2>
            <p>
              {requestedCar
                ? `Review your requested ${requestedCar.year} ${requestedCar.make} ${requestedCar.model} and choose your next step.`
                : focusVehicle
                ? `Continue with your ${focusVehicle.vehicleName}. Review your saved details and next steps.`
                : "Find a vehicle, plan your pickup or check your application."}
            </p>
            <div className="dc-account-buttons">
              <Link
                className="dc-account-action"
                href={openTransaction
                  ? `/dashboard/transactions?ref=${encodeURIComponent(openTransaction.reference)}`
                  : savedVehicle ? "/concierge" : requestPath ?? "/fleet"}
              >
                {openTransaction ? "Review next steps" : savedVehicle ? "Continue with Concierge" : requestedCar ? "Review requested vehicle" : "Explore vehicles"}
                <ArrowRight size={17} />
              </Link>
              <Link href="/dashboard/appointments">Book a visit <CalendarDays size={16} /></Link>
            </div>
          </div>
          <figure>
            <img src="/drives/midnight-keys.webp" alt="" />
            <figcaption>Editorial image · not current inventory</figcaption>
          </figure>
        </section>

        <section aria-label="Member actions" className="dc-member-actions">
          {dashboardActions.map(({ icon: Icon, label, detail, href }) => (
            <Link key={label} href={href}>
              <Icon size={21} aria-hidden />
              <span><strong>{label}</strong><small>{detail}</small></span>
              <ArrowRight size={16} aria-hidden />
            </Link>
          ))}
        </section>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
          <div className="space-y-5">
            <section aria-label="Current member journey" className="grid overflow-hidden border border-[#e5e1d9] bg-white lg:grid-cols-[0.82fr_1.18fr]">
              <div className="min-h-[268px] bg-[#f7f5f0] p-5 sm:p-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">My current journey</p>
                {focusVehicle ? <>
                  <img src={focusVehicle.image} alt={focusVehicle.vehicleName} className="mx-auto mt-4 h-28 w-full object-contain" />
                  <h3 className="mt-2 font-display text-2xl font-bold tracking-[-0.04em] text-black">{focusVehicle.vehicleName}</h3>
                  {requestedCar ? (
                    <div className="mt-2 space-y-1 text-xs leading-5 text-gray-600">
                      <p>{requestedCar.color}{requestRate && ` · From ${dollars(requestRate.baseCents)}/day`}</p>
                      {assignedPickup(requestedCar.id) && <p>Pickup at {assignedPickup(requestedCar.id)}</p>}
                      <p>Vehicle requested. Availability and final terms are pending.</p>
                      {"representativeImage" in requestedCar && requestedCar.representativeImage && <p>Representative image</p>}
                    </div>
                  ) : <p className="mt-2 text-xs leading-5 text-gray-500">{openTransaction ? `Journey status: ${humanize(openTransaction.status)}.` : "Saved vehicle preference."}</p>}
                  <Link href={openTransaction ? `/dashboard/transactions?ref=${encodeURIComponent(openTransaction.reference)}` : requestPath ?? "/concierge"} className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-black underline decoration-[#b28d3b] decoration-2 underline-offset-4">{openTransaction ? "Manage my journey" : requestedCar ? "Review vehicle and rates" : "Continue with Concierge"}<ArrowRight size={14} /></Link>
                </> : <>
                  <span className="mt-7 grid h-12 w-12 place-items-center rounded-full bg-black text-[#d1ad54]"><Car size={21} /></span>
                  <h3 className="mt-5 font-display text-2xl font-bold tracking-[-0.04em] text-black">Choose your next vehicle.</h3>
                  <p className="mt-3 text-xs leading-5 text-gray-500">No vehicle is saved to this account yet. Start with a confirmed DreamCarz vehicle.</p>
                  <Link href="/concierge?intent=rental" className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-black underline decoration-[#b28d3b] decoration-2 underline-offset-4">Find a vehicle <ArrowRight size={14} /></Link>
                </>}
              </div>
              <div className="flex min-h-[268px] flex-col justify-between p-5 sm:p-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Journey status</p>
                  <h3 className="mt-3 font-display text-3xl font-bold tracking-[-0.05em] text-[#161514]">{openTransaction ? humanize(openTransaction.currentStep) : journeyIntent ? `${humanize(journeyIntent)} discovery` : "Ready when you are"}</h3>
                  <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">{openTransaction ? "Review your next step and available records in your account." : "Your vehicle, membership and transaction choices stay separate. Review your reservations or start planning your drive."}</p>
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Link href="/dashboard/reservations" className="flex items-center justify-between border-t border-gray-200 pt-3 text-xs font-semibold text-[#272522]">Reservations <ArrowRight size={14} /></Link>
                  <Link href="/dashboard/dream-journey" className="flex items-center justify-between border-t border-gray-200 pt-3 text-xs font-semibold text-[#272522]">Dream Journey <ArrowRight size={14} /></Link>
                </div>
              </div>
            </section>

            <section className="grid gap-5 lg:grid-cols-2">
              <article className="overflow-hidden border border-[#e5e1d9] bg-white p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">DCP wallet structure</p><h3 className="mt-2 font-display text-2xl font-bold tracking-[-0.04em]">Recorded by wallet.</h3></div><span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--account-rose)] text-[#a8832d]"><WalletCards size={19} /></span></div>
                {configuredPlan ? <><p className="mt-5 text-3xl font-bold tracking-[-0.05em] text-black">{configuredPlan.walletCodes.length} stream{configuredPlan.walletCodes.length === 1 ? "" : "s"}</p><p className="mt-2 text-xs font-semibold text-[#4e4538]">{configuredPlan.walletCodes.join(" · ")}</p><p className="mt-3 text-xs leading-5 text-gray-500">A DCP balance appears after eligible activity is recorded. DCP is eligible DreamCarz transportation value, not cash.</p></> : <><p className="mt-5 text-xl font-bold tracking-[-0.04em] text-black">No active DCP stream</p><p className="mt-3 text-xs leading-5 text-gray-500">Your wallet details appear here once your active membership is linked.</p></>}
                <Link href="/dashboard/rewards" className="mt-5 inline-flex items-center gap-2 text-xs font-bold underline decoration-[#b28d3b] decoration-2 underline-offset-4">Review activity <ArrowRight size={14} /></Link>
              </article>
              <article className="overflow-hidden bg-white border border-gray-200 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">{membership ? "My membership" : "Rent-to-own"}</p><h3 className="mt-2 font-display text-2xl font-bold tracking-[-0.04em]">{membership?.plan.name ?? "Explore rent to own"}</h3></div><span className="grid h-10 w-10 place-items-center rounded-full border bg-[var(--account-rose)] text-[#a8832d]"><Star size={18} /></span></div>
                <p className="mt-5 text-xs leading-5 text-gray-500">{membership ? "Your active plan and recorded benefits are available for review." : "Explore a vehicle with a path to ownership."}</p>
                {membership?.benefits?.length ? <p className="mt-4 border-t border-gray-200 pt-3 text-[11px] font-semibold text-[#a8832d]">{membership.benefits.slice(0, 2).map(benefit => benefit.label).join(" · ")}</p> : null}
                <Link href={membership ? "/dashboard/membership" : "/rent-to-own"} className="mt-5 inline-flex items-center gap-2 text-xs font-bold underline decoration-[#b28d3b] decoration-2 underline-offset-4">{membership ? "Manage membership" : "Review options"}<ArrowRight size={14} /></Link>
              </article>
            </section>

            <Link href="/dashboard/payments" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e5e1d9] bg-white p-5 shadow-sm"><div><div className="flex items-center gap-2"><ShieldCheck size={20} className="text-[#a6382e]" /><h3 className="font-display text-xl font-bold text-black">DreamCarz TrustScore™</h3></div><p className="mt-2 text-xs text-gray-600">Track verified rental payment progress toward your ownership journey.</p></div><span className="inline-flex items-center gap-2 rounded-full bg-black px-4 py-2 text-xs font-semibold text-white">View TrustScore <ArrowRight size={14}/></span></Link>
            <ActiveRentalSummary />

            <section aria-label="Confirmed DreamCarz vehicles" className="border-t border-[#ded8cc] pt-6">
              <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Confirmed inventory</p><h3 className="mt-2 font-display text-3xl font-bold tracking-[-0.05em] text-black">Explore vehicles.</h3></div><Link href="/fleet" className="inline-flex items-center gap-2 text-xs font-bold underline decoration-[#b28d3b] decoration-2 underline-offset-4">View all inventory <ArrowRight size={14} /></Link></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                {FEATURED_VEHICLE_IDS.map(vehicleId => {
                  const vehicle = findVehicle(vehicleId);
                  if (!vehicle) return null;
                  return <Link key={vehicleId} href={`/vehicle?id=${vehicleId}`} className="group overflow-hidden border border-[#e5e1d9] bg-white transition-shadow hover:shadow-[0_12px_25px_rgba(0,0,0,0.07)]"><div className="h-28 bg-[#f6f4ef] p-2"><img src={vehicle.image} alt={vehicle.vehicleName} className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105" /></div><div className="flex items-center justify-between gap-3 px-3 py-3"><p className="min-w-0 text-xs font-bold text-black">{vehicle.vehicleName}</p><ArrowRight size={14} className="shrink-0 text-[#a8832d]" /></div></Link>;
                })}
              </div>
            </section>

            <section className="grid gap-4 border-t border-[#ded8cc] pt-6 sm:grid-cols-[1fr_auto] sm:items-end">
              <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Growing with DreamCarz</p><p className="mt-2 text-xs font-semibold text-[#252321]">Join → Drive → Build → Use</p><p className="mt-2 max-w-2xl text-[11px] leading-5 text-gray-500">Final vehicle, membership, activity, compensation, fleet, and program terms are governed by the applicable documentation and agreements.</p></div>
              <Link href="/opportunity#fleet-partner" className="inline-flex items-center gap-2 text-xs font-bold underline decoration-[#b28d3b] decoration-2 underline-offset-4">Fleet Partner Path <ArrowRight size={14} /></Link>
            </section>
          </div>

          <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
            <section className="border border-[#e5e1d9] bg-white p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Quick actions</p><div className="mt-3 divide-y divide-gray-100">{quickActions.map(({ icon: Icon, label, href }) => <Link key={label} href={href} className="flex items-center gap-3 py-3 text-xs font-semibold text-[#2c2a27] transition-colors hover:text-[var(--account-red)]"><Icon size={16} className="text-gray-500" /><span className="flex-1">{label}</span><ArrowRight size={14} /></Link>)}</div></section>
            <section className="border border-[#e5e1d9] bg-[#fbfaf7] p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Account status</p><p className="mt-3 text-lg font-bold tracking-[-0.03em] text-black">{memberStatus}</p><p className="mt-2 text-xs leading-5 text-gray-500">Review your DreamCarz ID for saved information and current verification status.</p><Link href="/dashboard/dreamcarz-id" className="mt-4 inline-flex items-center gap-2 text-xs font-bold underline decoration-[#b28d3b] decoration-2 underline-offset-4">Open DreamCarz ID <ArrowRight size={14} /></Link></section>
            <section className="overflow-hidden rounded-[20px] bg-[var(--account-sky)] p-5"><MapPin size={19} className="text-[#d9b756]" /><h3 className="mt-4 font-display text-2xl font-bold tracking-[-0.04em]">Pickup locations</h3><p className="mt-3 text-xs leading-5 text-gray-500">Find DreamCarz locations and nearby services.</p><Link href="/dashboard/locations" className="mt-5 inline-flex items-center gap-2 rounded-full bg-black px-4 py-2.5 text-xs font-bold text-white">Explore locations <ArrowRight size={14} /></Link></section>
            <section className="border border-[#e5e1d9] bg-white p-5"><div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black text-[#d9b756]"><Sparkles size={16} /></span><div><p className="text-sm font-bold text-black">Need help?</p><p className="mt-1 text-xs leading-5 text-gray-500">Ask DreamCarz about confirmed vehicles and your available next steps.</p></div></div><Link href="/concierge" className="mt-4 inline-flex items-center gap-2 text-xs font-bold underline decoration-[#b28d3b] decoration-2 underline-offset-4">Open Concierge <ArrowRight size={14} /></Link></section>
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
}
