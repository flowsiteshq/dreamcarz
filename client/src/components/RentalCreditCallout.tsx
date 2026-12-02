import { BadgeDollarSign } from "lucide-react";

type RentalCreditCalloutProps = {
  compact?: boolean;
  className?: string;
};

export function RentalCreditCallout({ compact = false, className = "" }: RentalCreditCalloutProps) {
  if (compact) {
    return (
      <div className={`flex items-start gap-2 rounded-lg bg-[#f4e7c6] px-3 py-2 text-[#3a2a0b] ${className}`}>
        <BadgeDollarSign aria-hidden="true" className="mt-0.5 shrink-0 text-[#8a6318]" size={16} />
        <p className="text-xs font-bold leading-5">Rent this vehicle and build down-payment credit toward any eligible DreamCarz vehicle.</p>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-[#d7ad52]/70 bg-[#fff9e9] p-5 text-[#241b0a] sm:p-6 ${className}`}>
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#d7ad52] text-[#1b160c]">
          <BadgeDollarSign aria-hidden="true" size={22} />
        </span>
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#80601e]">DreamCarz rental credit</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">Rent now. Build your down payment.</h2>
          <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-[#5d4a25] sm:text-base">Eligible rental payments build down-payment credit you can use toward any eligible DreamCarz vehicle—not only the one you are currently renting.</p>
          <p className="mt-2 text-xs leading-5 text-[#78643b]">Credit amount, eligibility, vehicle availability, and application are confirmed in your rental and purchase terms.</p>
        </div>
      </div>
    </div>
  );
}
