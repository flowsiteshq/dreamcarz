import { VehicleRentalRate } from "@/components/VehicleRentalRate";
import { ArrowRight, Car, CircleCheck, ClipboardCheck, Info } from "lucide-react";
import { Link } from "wouter";
import DashboardShell from "@/components/DashboardShell";
import { VehicleExperienceDialog } from "@/components/VehicleExperienceDialog";
import { useState } from "react";

const confirmedInventory = [
  { id: "2024-chevrolet-malibu-gray", year: 2024, make: "Chevrolet", model: "Malibu", color: "Gray", type: "Sedan", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/ogLykrxMFWpmsTbU.png" },
  { id: "2022-chevrolet-traverse-white", year: 2022, make: "Chevrolet", model: "Traverse", color: "White", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/uLwJSHBxRyWslZQQ.png" },
  { id: "2024-ford-fusion-gray", year: 2024, make: "Ford", model: "Fusion", color: "Gray", type: "Sedan", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/qRKjtXjkrFUfxMqh.png" },
  { id: "2020-chevrolet-traverse-gray", year: 2020, make: "Chevrolet", model: "Traverse", color: "Gray", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/mFFrLJBzyJWqricP.png" },
  { id: "2019-chevrolet-malibu-black", year: 2019, make: "Chevrolet", model: "Malibu", color: "Black", type: "Sedan", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/njSpzrWxcQZbiWBb.png" },
  { id: "2015-ford-taurus-gray", year: 2015, make: "Ford", model: "Taurus", color: "Gray", type: "Sedan", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/BDcxxQLQxENUVvqj.png" },
  { id: "2020-chevrolet-equinox-gray", year: 2020, make: "Chevrolet", model: "Equinox", color: "Gray", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/QuCANehFYgQjJKfm.png" },
  { id: "2020-chevrolet-equinox-black", year: 2020, make: "Chevrolet", model: "Equinox", color: "Black", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/TAiKEadRDaSWeYcf.png" },
  { id: "2022-chevrolet-traverse-white-unit-2", year: 2022, make: "Chevrolet", model: "Traverse", color: "White", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/ibNpYLtoMWyXtPYw.png" },
  { id: "2017-ford-fusion-silver", year: 2017, make: "Ford", model: "Fusion", color: "Silver", type: "Sedan", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/MJscoVpsHBOwqjYM.png" },
  { id: "2020-chevrolet-traverse-silver-unit-2", year: 2020, make: "Chevrolet", model: "Traverse", color: "Silver", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/EFLRddTiajWoQmmp.png" },
  { id: "2017-buick-lacrosse-white", year: 2017, make: "Buick", model: "LaCrosse", color: "White", type: "Sedan", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/ggykZyKcfAvaeDoj.png" },
  { id: "2021-nissan-rogue-white", year: 2021, make: "Nissan", model: "Rogue", color: "White", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/GYAvvZnLmaGvpgfs.png" },
  { id: "2017-gmc-acadia-silver", year: 2017, make: "GMC", model: "Acadia", color: "Silver", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/WCXSwGUMEeKTyfbX.png" },
  { id: "2020-buick-enclave-black", year: 2020, make: "Buick", model: "Enclave", color: "Black", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/WTcVGAqmVazArBBX.png" },
  { id: "2017-chevrolet-tahoe-gray", year: 2017, make: "Chevrolet", model: "Tahoe", color: "Gray", type: "SUV", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/CTgaDpgPRgxUhEIe.png" },
  { id: "2019-chevrolet-impala-silver", year: 2019, make: "Chevrolet", model: "Impala", color: "Silver", type: "Sedan", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/gzRvLaQjOrkVkUDO.png" },
] as const;

export default function MyVehicles() {
  const [selectedVehicle, setSelectedVehicle] = useState<(typeof confirmedInventory)[number] | null>(null);
  return (
    <DashboardShell title="My Vehicles">
      <div className="mx-auto max-w-6xl space-y-8">
        <section className="grid gap-7 border-b border-gray-200 pb-8 lg:grid-cols-[1fr_0.85fr] lg:items-end"><div><p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Vehicle access</p><h2 className="mt-3 font-display text-4xl font-bold tracking-[-0.05em] text-black">Confirmed inventory. Clear next steps.</h2><p className="mt-4 max-w-xl text-sm leading-relaxed text-gray-500">The vehicles below are the complete current DreamCarz inventory. A vehicle appears in your active account only after DreamCarz confirms your reservation.</p></div><div className="border-l-2 border-[#a8832d] pl-5"><p className="text-sm font-semibold">Need to request a vehicle?</p><p className="mt-2 text-sm leading-relaxed text-gray-500">Complete rental readiness first. Then contact DreamCarz to confirm rental or sale options for the vehicle you want.</p><Link href="/dashboard/rental-setup" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">Open rental readiness <ArrowRight size={14} /></Link></div></section>
        <section className="grid grid-cols-1 border-t border-gray-200 sm:grid-cols-2 lg:grid-cols-4">{confirmedInventory.map((vehicle) => <article key={vehicle.id} className="border-b border-gray-200 py-6 sm:px-5 sm:odd:border-l lg:border-b-0 lg:border-l lg:first:border-l-0"><button type="button" onClick={() => setSelectedVehicle(vehicle)} className="block w-full text-left"><div className="flex h-28 items-center justify-center overflow-hidden bg-transparent"><img src={vehicle.image} alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.color}`} className="h-full w-full object-contain transition-transform duration-200 hover:scale-105" /></div><p className="mt-5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a8832d]">{vehicle.type}</p><h3 className="mt-2 font-display text-xl font-bold tracking-[-0.04em]">{vehicle.year} {vehicle.make}<br />{vehicle.model}</h3><p className="mt-2 text-sm text-gray-500">Exterior: {vehicle.color}</p><VehicleRentalRate vehicle={vehicle} /><p className="mt-3 text-xs font-semibold text-black underline underline-offset-4">View full vehicle · Rent or buy</p></button></article>)}</section>
        <section className="grid gap-5 bg-[#f7f5f0] p-6 lg:grid-cols-3"><div><CircleCheck size={18} className="text-[#a8832d]" /><h3 className="mt-4 text-sm font-bold">Confirmed before display</h3><p className="mt-2 text-sm leading-relaxed text-gray-500">Active reservations and vehicle status are shown only after DreamCarz confirms them.</p></div><div><ClipboardCheck size={18} className="text-[#a8832d]" /><h3 className="mt-4 text-sm font-bold">Rental readiness first</h3><p className="mt-2 text-sm leading-relaxed text-gray-500">Keep your profile and eligibility review current before asking for a vehicle.</p></div><div><Info size={18} className="text-[#a8832d]" /><h3 className="mt-4 text-sm font-bold">No estimated terms</h3><p className="mt-2 text-sm leading-relaxed text-gray-500">Pricing, vehicle condition, availability, and any sale terms are confirmed directly by the DreamCarz team.</p></div></section>
      </div>
      {selectedVehicle && <VehicleExperienceDialog vehicle={selectedVehicle} open={Boolean(selectedVehicle)} onOpenChange={(open) => !open && setSelectedVehicle(null)} />}
    </DashboardShell>
  );
}
