import { vehiclePreferences, withVehiclePreferences } from "@/lib/vehiclePreferences";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { VehicleRentalRate } from "@/components/VehicleRentalRate";
import { ArrowRight, Car, ChevronLeft, CircleCheck, Info, Maximize2, ShoppingBag } from "lucide-react";
import { Link, useLocation } from "wouter";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { RentalCreditCallout } from "@/components/RentalCreditCallout";
import { VehicleExperienceDialog } from "@/components/VehicleExperienceDialog";
import { useState } from "react";

export const allVehicles = confirmedInventory;

export default function VehicleDetail() {
  const [, navigate] = useLocation();
  const [experience, setExperience] = useState<"overview" | "rental" | "purchase" | null>(null);
  const query = new URLSearchParams(window.location.search);
  const selectedId = query.get("id");
  const { mode: requestMode, location, summary } = vehiclePreferences(query);
  const requestLocation = location || "Lanham, MD or Houston, TX";
  const backQuery = new URLSearchParams(query);
  backQuery.delete("id");
  const backToInventory = `/fleet${backQuery.size ? `?${backQuery.toString()}` : ""}`;
  const vehicle = allVehicles.find((item) => item.id === selectedId) ?? allVehicles[0];

  return (
    <div className="min-h-screen bg-white text-black">
      <Navigation />
      <main className="px-6 pb-20 pt-28 lg:px-10"><div className="mx-auto max-w-5xl">
        <button type="button" onClick={() => navigate(backToInventory)} className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition-colors hover:text-black"><ChevronLeft size={16} /> Back to vehicles</button>
        <section className="mt-8 grid gap-10 border-y border-gray-200 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center"><button type="button" onClick={() => setExperience("overview")} className="group relative flex min-h-[300px] items-center justify-center bg-[#f7f5f0] text-left"><img src={vehicle.image} alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.color}`} className="h-full min-h-[300px] w-full object-contain" /><span className="absolute bottom-5 right-5 inline-flex items-center gap-2 bg-black px-4 py-2 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100"><Maximize2 size={14} /> View full vehicle</span></button><div><p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Available DreamCarz vehicle</p><h1 className="mt-3 font-display text-5xl font-bold tracking-[-0.055em]">{vehicle.year} {vehicle.make}<br />{vehicle.model}</h1><p className="mt-4 text-sm leading-relaxed text-gray-600">{vehicle.type} · {vehicle.color} exterior · Pickup in {requestLocation}.</p>{requestMode && <p className="mt-3 inline-flex rounded-full bg-[#f5efe1] px-3 py-1 text-xs font-semibold capitalize text-[#7e6125]">Your search: {requestMode.replaceAll("-", " ")}</p>}{summary && <p className="mt-2 text-sm text-gray-600">{summary}</p>}<RentalCreditCallout compact className="mt-5" /><div className="mt-7 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-gray-200 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">Pricing</p><VehicleRentalRate vehicle={vehicle} /><Link href="/pricing" className="mt-2 inline-block text-sm font-semibold text-[#876317] underline underline-offset-4">View rental rates and rules</Link><p className="mt-1 text-xs leading-relaxed text-gray-500">Final rental, purchase, and recurring costs are reviewed before approval.</p></div><div className="rounded-xl border border-gray-200 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">Availability</p><p className="mt-2 text-sm font-semibold">{location ? `Requested pickup at ${location}` : "Confirm pickup with DreamCarz"}</p><p className="mt-1 text-xs leading-relaxed text-gray-500">A request does not charge you or guarantee a reservation.</p></div></div><div className="mt-8 flex flex-wrap gap-3"><Link href={withVehiclePreferences(`/get-started?program=rent-to-own&vehicle=${encodeURIComponent(vehicle.id)}`, query, "rent-to-own")} className="inline-flex items-center rounded-full bg-[#d7ad52] px-6 py-3 text-sm font-bold">Request rent-to-own</Link><button type="button" onClick={() => setExperience("rental")} className="inline-flex items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white"><Car size={15} /> Request to rent</button><button type="button" onClick={() => setExperience("purchase")} className="inline-flex items-center gap-2 rounded-full border border-black px-6 py-3 text-sm font-semibold text-black"><ShoppingBag size={15} /> Request to buy</button></div></div></section>
        <section className="mt-10 grid gap-6 md:grid-cols-3"><article className="border border-gray-200 p-5"><CircleCheck size={18} className="text-[#a8832d]" /><h2 className="mt-4 text-sm font-bold">What you are viewing</h2><p className="mt-2 text-sm leading-relaxed text-gray-500">Year, make, model, vehicle type, color, and available pickup options are shown above. Confirm availability with DreamCarz.</p></article><article className="border border-gray-200 p-5"><Info size={18} className="text-[#a8832d]" /><h2 className="mt-4 text-sm font-bold">Clear costs</h2><p className="mt-2 text-sm leading-relaxed text-gray-500">Vehicle-specific pricing, billing frequency, and insurance are labeled and confirmed before you commit.</p></article><article className="border border-gray-200 p-5"><Car size={18} className="text-[#a8832d]" /><h2 className="mt-4 text-sm font-bold">What happens next</h2><p className="mt-2 text-sm leading-relaxed text-gray-500">Choose a request path, share the needed details, and DreamCarz will confirm availability and the next step.</p></article></section>
      </div></main>
      <Footer />
      {experience && <VehicleExperienceDialog vehicle={vehicle} open={Boolean(experience)} initialView={experience} onOpenChange={(open) => !open && setExperience(null)} />}
    </div>
  );
}
