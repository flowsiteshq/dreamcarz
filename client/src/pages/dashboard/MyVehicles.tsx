import { assignedPickup } from "@shared/vehiclePickup";
import { VehicleRentalRate } from "@/components/VehicleRentalRate";
import { ArrowRight, CircleCheck, ClipboardCheck, Info } from "lucide-react";
import { Link } from "wouter";
import DashboardShell from "@/components/DashboardShell";
import { VehicleExperienceDialog } from "@/components/VehicleExperienceDialog";
import { useState } from "react";

import { confirmedInventory } from "@/lib/confirmedFleet";

export default function MyVehicles() {
  const [selectedVehicle, setSelectedVehicle] = useState<
    (typeof confirmedInventory)[number] | null
  >(null);
  return (
    <DashboardShell title="My Vehicles">
      <div className="mx-auto max-w-6xl space-y-8">
        <section className="grid gap-7 border-b border-gray-200 pb-8 lg:grid-cols-[1fr_0.85fr] lg:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">
              Vehicle access
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-[-0.05em] text-black">
              Choose your <em>next vehicle.</em>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-gray-500">
              Compare vehicles and rental rates. A vehicle appears in your
              active account once DreamCarz confirms your reservation.
            </p>
          </div>
          <div className="border-l-2 border-[#a8832d] pl-5">
            <p className="text-sm font-semibold">Need to request a vehicle?</p>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Complete rental readiness first. Then contact DreamCarz to confirm
              rental or sale options for the vehicle you want.
            </p>
            <Link
              href="/dashboard/rental-setup"
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4"
            >
              Open rental readiness <ArrowRight size={14} />
            </Link>
          </div>
        </section>
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {confirmedInventory.map(vehicle => (
            <article
              key={vehicle.id}
              className="overflow-hidden rounded-[20px] border border-gray-200 bg-white p-5 transition-shadow hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setSelectedVehicle(vehicle)}
                className="block w-full text-left"
              >
                <div className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-gray-50">
                  <img
                    src={vehicle.image}
                    loading="lazy"
                    alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.color}`}
                    className="h-full w-full object-contain transition-transform duration-200 hover:scale-105"
                  />
                </div>
                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a8832d]">
                  {vehicle.type}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold tracking-[-0.04em]">
                  {vehicle.year} {vehicle.make}
                  <br />
                  {vehicle.model}
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Exterior: {vehicle.color}{assignedPickup(vehicle.id) && " · Lanham, MD"}
                  {"representativeImage" in vehicle && vehicle.representativeImage && " · Representative image"}
                </p>
                <VehicleRentalRate vehicle={vehicle} />
                <p className="mt-3 text-xs font-semibold text-black underline underline-offset-4">
                  View full vehicle · Rent or buy
                </p>
              </button>
            </article>
          ))}
        </section>
        <section className="grid gap-5 rounded-[20px] bg-[var(--account-sky)] p-6 lg:grid-cols-3">
          <div>
            <CircleCheck size={18} className="text-[#a8832d]" />
            <h3 className="mt-4 text-sm font-bold">Confirmed before display</h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Active reservations and vehicle status are shown only after
              DreamCarz confirms them.
            </p>
          </div>
          <div>
            <ClipboardCheck size={18} className="text-[#a8832d]" />
            <h3 className="mt-4 text-sm font-bold">Rental readiness first</h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Keep your profile and eligibility review current before asking for
              a vehicle.
            </p>
          </div>
          <div>
            <Info size={18} className="text-[#a8832d]" />
            <h3 className="mt-4 text-sm font-bold">No estimated terms</h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Pricing, vehicle condition, availability, and any sale terms are
              confirmed directly by the DreamCarz team.
            </p>
          </div>
        </section>
      </div>
      {selectedVehicle && (
        <VehicleExperienceDialog
          vehicle={selectedVehicle}
          open={Boolean(selectedVehicle)}
          onOpenChange={open => !open && setSelectedVehicle(null)}
        />
      )}
    </DashboardShell>
  );
}
