import { dollars, getVehicleMileageRate, getVehicleRentalRate, mileagePlans } from "@/lib/rentalRates";

export function VehicleRentalRate({ vehicle, dark = false }: { vehicle: { make: string; model: string }; dark?: boolean }) {
  const rate = getVehicleRentalRate(vehicle);
  if (!rate) return null;
  return (
    <div className={`mt-4 rounded-lg border p-3 ${dark ? "border-white/20 bg-white/5 text-white" : "border-[#e1d6bd] bg-[#fbf8f0] text-[#171614]"}`}>
      <p className="text-xs font-semibold">{rate.name} · estimated class</p>
      <p className="mt-1 text-xl font-bold">From {dollars(rate.baseCents)}<span className="text-sm font-medium">/day</span></p>
      <p className="mt-1 text-xs">Pay As You Go · $0.49/mile · Deposit required</p>
      <div className="mt-2 grid gap-1 text-xs">
        {mileagePlans.slice(1).map(plan => <p key={plan.name} className="flex flex-wrap justify-between gap-x-2"><span>{plan.name}<span className="block text-xs opacity-80">{plan.description}</span></span><span className="font-semibold">{dollars(getVehicleMileageRate(vehicle, plan.name) ?? 0)}/day</span></p>)}
      </div>
      <p className="mt-2 text-xs opacity-80">Class and final terms confirmed at booking.</p>
    </div>
  );
}
