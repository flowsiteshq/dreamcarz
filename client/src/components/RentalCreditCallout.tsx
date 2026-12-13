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
        <p className="text-xs font-bold leading-5">Eligible rental payments may earn up to 50% DreamCarz program credit toward a vehicle you choose when ready to lease. Written agreement terms apply.</p>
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
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#80601e]">DreamCarz program credit</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">Rent with a purpose.</h2>
          <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-[#5d4a25] sm:text-base">Get competitive rental rates today. Eligible rental payments may earn up to 50% DreamCarz program credit toward a vehicle you choose when ready to lease, subject to availability and your agreement.</p>
          <p className="mt-2 text-xs leading-5 text-[#78643b]">Up to 50% is the maximum potential credit; actual credit can vary. Your written agreement governs eligibility, qualifying payments, credit amount, permitted use and lease terms. Program credit is not a promise to improve your personal credit score.</p>
        </div>
      </div>
    </div>
  );
}
