import { vehiclePreferences, withVehiclePreferences } from "@/lib/vehiclePreferences";
import { VehicleRentalRate } from "@/components/VehicleRentalRate";
import { ComingSoonPhoto } from "@/components/ComingSoonPhoto";
import { ArrowRight, BookmarkPlus, Filter } from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { RentalCreditCallout } from "@/components/RentalCreditCallout";
import { VehicleExperienceDialog, type InventoryVehicle } from "@/components/VehicleExperienceDialog";
import { useState } from "react";
import { COMING_SOON_CATEGORY_VISUALS, COMING_SOON_VEHICLE_CATEGORIES, comingSoonVehicleCatalog } from "@shared/comingSoonVehicles";

import { confirmedInventory } from "@/lib/confirmedFleet";

const comingSoonVehicles = comingSoonVehicleCatalog;
const filters = ["All", "Sedan", "SUV", ...COMING_SOON_VEHICLE_CATEGORIES.filter((category) => category !== "Sedan" && category !== "SUV")] as const;
type FilterType = (typeof filters)[number];
const accessFilters = ["all", "entry", "mid-range", "elite"] as const;
type AccessFilter = (typeof accessFilters)[number];
type FleetVehicle = InventoryVehicle & { access: Exclude<AccessFilter, "all">; availability: "confirmed" | "coming-soon" };

function accessLabel(access: AccessFilter) { return access === "all" ? "All vehicle access" : access === "mid-range" ? "Mid-Range access" : `${access[0].toUpperCase()}${access.slice(1)} access`; }

function VehicleCard({ vehicle, onSelect }: { vehicle: FleetVehicle; onSelect: (vehicle: FleetVehicle, view: "overview" | "rental" | "purchase" | "reserve") => void }) {
  const comingSoon = vehicle.availability === "coming-soon";
  return <article className="vehicle-card group !rounded-2xl !border-[#e0e3dd] !bg-white p-5 sm:p-6">
    <Link href={comingSoon ? `/fleet?reserve=${encodeURIComponent(vehicle.id)}` : `/vehicle?id=${vehicle.id}${window.location.search ? `&${new URLSearchParams(window.location.search).toString()}` : ""}`} onClick={event => {
      if (!comingSoon || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onSelect(vehicle, "reserve");
    }} className="block w-full text-left focus:outline-none">
      <div className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-[#f5f1e9]">
        {comingSoon ? <ComingSoonPhoto src={Object.values(COMING_SOON_CATEGORY_VISUALS).includes(vehicle.image) ? "" : vehicle.image} name={`${vehicle.year} ${vehicle.make} ${vehicle.model}`} className="h-full w-full object-contain" /> : <img src={vehicle.image} alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.color}`} className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105" />}
      </div>
      <p className={`mt-6 text-[11px] font-bold uppercase tracking-[0.15em] ${comingSoon ? "text-[#a8832d]" : "text-gray-500"}`}>{comingSoon ? "Coming Soon" : "Confirmed inventory"} · {vehicle.type}</p>
      <h2 className="mt-2 font-display text-xl font-bold tracking-[-0.04em] underline-offset-4 group-hover:underline">{vehicle.year} {vehicle.make} {vehicle.model}</h2>
      <p className="mt-3 text-sm text-gray-500">{comingSoon ? "Exterior to be confirmed" : `Exterior: ${vehicle.color}`}</p>
      {!comingSoon && <VehicleRentalRate vehicle={vehicle} />}
      {!comingSoon && <RentalCreditCallout compact className="mt-4" />}
      <p className="mt-2 text-xs font-semibold text-gray-700">{comingSoon ? "View reserve option" : "View full vehicle"}</p>
    </Link>
    {!comingSoon && <Link href="/pricing" className="mt-3 inline-block text-xs font-semibold underline underline-offset-4">Full rental rates & rules</Link>}
    <div className="mt-5 border-t border-[#e9e2d7] pt-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-gray-400">{comingSoon ? "Future access" : "Choose your path"}</p>
      {comingSoon ? <button type="button" onClick={() => onSelect(vehicle, "reserve")} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">Join waiting list <BookmarkPlus size={14} /></button> : <div className="mt-3 flex flex-wrap gap-3"><Link href={withVehiclePreferences(`/get-started?program=rent-to-own&vehicle=${encodeURIComponent(vehicle.id)}`, new URLSearchParams(window.location.search), "rent-to-own")} className="text-sm font-bold underline underline-offset-4">Request rent-to-own</Link><button type="button" onClick={() => onSelect(vehicle, "rental")} className="text-sm font-semibold underline underline-offset-4">Rent this vehicle</button><button type="button" onClick={() => onSelect(vehicle, "purchase")} className="text-sm font-semibold underline underline-offset-4">Buy this vehicle</button></div>}
    </div>
  </article>;
}

export default function Fleet() {
  const requestedType = new URLSearchParams(window.location.search).get("type") ?? new URLSearchParams(window.location.search).get("end");
  const [filter, setFilter] = useState<FilterType>(filters.includes(requestedType as FilterType) ? requestedType as FilterType : "All");
  const searchParams = new URLSearchParams(window.location.search);
  const requestedAccess = searchParams.get("access");
  const requestedReserveVehicleId = searchParams.get("reserve");
  const { mode: requestedMode, location: requestedLocation, summary } = vehiclePreferences(searchParams);
  const [accessFilter, setAccessFilter] = useState<AccessFilter>(accessFilters.includes(requestedAccess as AccessFilter) ? requestedAccess as AccessFilter : "all");
  const [selectedVehicle, setSelectedVehicle] = useState<{ vehicle: FleetVehicle; view: "overview" | "rental" | "purchase" | "reserve" } | null>(() => {
    const reserveVehicle = (comingSoonVehicles as readonly FleetVehicle[]).find(vehicle => vehicle.id === requestedReserveVehicleId);
    return reserveVehicle ? { vehicle: reserveVehicle, view: "reserve" } : null;
  });
  const matches = (vehicle: FleetVehicle) => (filter === "All" || vehicle.type === filter) && (accessFilter === "all" || vehicle.access === accessFilter);
  const currentVehicles = (confirmedInventory as readonly FleetVehicle[]).filter(matches);
  const reserveVehicles = (comingSoonVehicles as readonly FleetVehicle[]).filter(matches);

  return <div className="min-h-screen bg-[#fbfaf7] text-[#24221f]"><Navigation /><main>
    <section className="border-b border-[#e9e2d7] bg-[#151918] text-white px-6 pb-14 pt-32 lg:px-10"><div className="mx-auto max-w-7xl"><p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#a8832d]">Browse vehicles</p><div className="mt-5 grid gap-8 lg:grid-cols-[1fr_0.85fr] lg:items-end"><div><h1 className="font-display text-5xl font-bold tracking-[-0.055em] md:text-7xl">Find your next car.</h1><p className="mt-5 max-w-xl text-base leading-relaxed text-white/75">Browse vehicles available to rent, buy, or rent to own. Open any vehicle for details and request options.</p></div><div className="rounded-2xl border border-white/15 bg-white/5 p-6"><p className="text-sm font-semibold">{requestedMode ? `${requestedMode.replaceAll("-", " ")} search` : "Your vehicle search"}{requestedLocation ? ` · ${requestedLocation}` : ""}</p>{summary && <p className="mt-2 text-sm text-white/90">{summary}</p>}<p className="mt-2 text-sm leading-relaxed text-white/75">Availability, pricing, and final terms are reviewed for each vehicle before a request is confirmed.</p></div></div></div></section>
    <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#ded6c9] bg-white p-5"><p className="font-semibold">Rental rates from $29.95/day by vehicle class and mileage plan.</p><Link href="/pricing" className="font-bold text-[#876317] underline underline-offset-4">View rental rates and rules</Link></div>
      <RentalCreditCallout className="mb-10" />
      <div className="flex flex-col justify-between gap-5 border-b border-[#e9e2d7] pb-7"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><p className="text-sm text-gray-500">{currentVehicles.length} current vehicle{currentVehicles.length === 1 ? "" : "s"}{accessFilter !== "all" ? ` in the ${accessLabel(accessFilter)}` : ""} · {reserveVehicles.length} Coming Soon waiting-list option{reserveVehicles.length === 1 ? "" : "s"}</p><div className="flex flex-wrap items-center gap-2"><Filter size={15} className="text-gray-400" />{filters.map((item) => <button type="button" key={item} onClick={() => setFilter(item)} className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${filter === item ? "bg-[#1f1e1b] text-white" : "border border-[#ddd5c8] bg-white text-gray-600 hover:border-[#8d6e2a] hover:text-black"}`}>{item}</button>)}</div></div><div className="flex flex-wrap gap-2">{accessFilters.map((access) => <button type="button" key={access} onClick={() => setAccessFilter(access)} className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${accessFilter === access ? "bg-[#b28d3b] text-white" : "border border-[#ddd5c8] bg-white text-gray-600"}`}>{accessLabel(access)}</button>)}</div></div>
      <div className="pt-12"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Available to request now</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">Confirmed DreamCarz inventory</h2><div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{currentVehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} onSelect={(selected, view) => setSelectedVehicle({ vehicle: selected, view })} />)}</div></div>
      {reserveVehicles.length > 0 && <div className="mt-20 border-t border-[#e9e2d7] pt-12"><div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Expand your path</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">Coming Soon · join the waiting list</h2></div><p className="max-w-xl text-sm leading-6 text-gray-500">{comingSoonVehicles.length} planned options across {COMING_SOON_VEHICLE_CATEGORIES.length} categories. These are not part of current DreamCarz inventory; photos shown are representative, and every interest request is reviewed before any next step.</p></div><div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{reserveVehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} onSelect={(selected, view) => setSelectedVehicle({ vehicle: selected, view })} />)}</div></div>}
      <div className="mt-12 border-t border-[#e9e2d7] pt-8 text-center"><p className="mx-auto max-w-2xl text-sm leading-relaxed text-gray-500">Do not see the vehicle you need? The displayed current inventory is complete as provided, while Coming Soon options can be reserved for future review.</p><Link href="/contact" className="btn-primary mt-5">Contact DreamCarz <ArrowRight size={14} /></Link></div>
    </section>
  </main><Footer />{selectedVehicle && <VehicleExperienceDialog vehicle={selectedVehicle.vehicle} open initialView={selectedVehicle.view} onOpenChange={(open) => !open && setSelectedVehicle(null)} />}</div>;
}
