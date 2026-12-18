import { BadgeDollarSign } from "lucide-react";
import "./credit-builder.css";

type RentalCreditCalloutProps = {
  compact?: boolean;
  className?: string;
};

export function RentalCreditCallout({
  compact = false,
  className = "",
}: RentalCreditCalloutProps) {
  if (compact) {
    return (
      <div className={`dc-rental-credit-short ${className}`}>
        <BadgeDollarSign aria-hidden size={17} />
        <p>
          Eligible rental payments may earn up to 50% DreamCarz program credit
          toward a vehicle you choose when ready to lease. Written agreement
          terms apply.
        </p>
      </div>
    );
  }

  return (
    <aside className={`dc-rental-credit ${className}`}>
      <div>
        <p className="dc-eyebrow">DreamCarz program credit</p>
        <h2>Rent with a purpose.</h2>
      </div>
      <div>
        <p>
          Eligible rental payments may earn{" "}
          <strong>up to 50% DreamCarz program credit</strong> toward a vehicle
          you choose when ready to lease, subject to availability and your
          agreement.
        </p>
        <small>
          Up to 50% is the maximum potential credit. Actual credit can vary.
          Your written agreement governs eligibility, qualifying payments,
          credit amount, permitted use and lease terms. Program credit does not
          guarantee an improvement in your personal credit score.
        </small>
      </div>
    </aside>
  );
}
