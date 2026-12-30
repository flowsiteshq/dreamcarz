import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { RentalCreditCallout } from "@/components/RentalCreditCallout";
import { ArrowRight, ArrowUpRight, Info } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { vehicleClasses, mileagePlans, dollars } from "@/lib/rentalRates";
import "./plans.css";

const rules = [
  {
    title: "Three-day total",
    description: "Three times the selected daily rate plus $30 per day.",
  },
  {
    title: "Weekly total",
    description: "Seven times the selected daily rate.",
  },
  {
    title: "Mileage",
    description:
      "Pay As You Go includes zero miles and charges $0.49 per mile driven, with no daily mileage surcharge. Limited Mileage adds $10/day, includes 100 miles per day and charges $0.49 for each additional mile. Unlimited Mileage adds $20/day with no mileage overage.",
  },
  {
    title: "Renewal",
    description:
      "Renew Pay As You Go and Limited Mileage contracts weekly or at the end of the contract so miles driven can be recorded.",
  },
  {
    title: "Deposit required",
    description:
      "Regular rental deposits are refundable. If you choose Rent-to-Own, the deposit is nonrefundable. Your written agreement explains the deposit and ownership terms.",
  },
];

export default function Pricing() {
  const [plan, setPlan] = useState<(typeof mileagePlans)[number]>(
    mileagePlans[0]
  );
  return (
    <div className="dc-site dc-plans">
      <Navigation />
      <main>
        <section className="dc-plan-hero dc-plan-pricing">
          <img
            src="/drives/midnight-fleet.webp"
            alt=""
            width={1921}
            height={819}
            fetchPriority="high"
          />
          <div className="dc-wrap">
            <h1 className="dc-title">
              Rental rates{" "}
              <em>from {dollars(vehicleClasses[0].baseCents)}/day</em>
            </h1>
            <p>
              Compare daily, three-day and weekly rates by vehicle class and
              mileage plan.
            </p>
            <Link href="/fleet?mode=rent" className="dc-btn">
              Browse rental vehicles <ArrowRight aria-hidden size={18} />
            </Link>
          </div>
        </section>
        <div className="dc-wrap">
          <section className="dc-rate-comparison">
            <div className="dc-rate-heading">
              <h2>Compare rental rates</h2>
              <fieldset>
                <legend className="sr-only">Mileage plan</legend>
                {mileagePlans.map(option => (
                  <label key={option.name}>
                    <input
                      type="radio"
                      name="mileage"
                      value={option.name}
                      checked={plan === option}
                      onChange={() => setPlan(option)}
                      className="sr-only"
                    />
                    <span>{option.name}</span>
                  </label>
                ))}
              </fieldset>
            </div>
            <p className="mt-3 text-sm font-semibold">{plan.description}</p>
            <div className="dc-rates">
              <table>
                <caption className="sr-only">
                  Rental rates by vehicle class for {plan.name}
                </caption>
                <thead>
                  <tr>
                    {[
                      "Class or model",
                      "Daily rate",
                      "Three-day total",
                      "Weekly total",
                    ].map(label => (
                      <th key={label} scope="col">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {vehicleClasses.map(vehicle => {
                    const daily = vehicle.baseCents + plan.supplementCents;
                    return (
                      <tr key={vehicle.name}>
                        <th scope="row">{vehicle.name}</th>
                        <td>{dollars(daily)}</td>
                        <td>{dollars(3 * (daily + 3000))}</td>
                        <td>{dollars(7 * daily)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p>
                <Info size={18} aria-hidden />
                <span>
                  Deposit required for every class. DreamCarz confirms the
                  class, availability and final rental agreement for your
                  selected vehicle. <a href="#rental-rules">See rental rules</a>
                </span>
              </p>
            </div>
          </section>
          <RentalCreditCallout />
          <section id="rental-rules" className="dc-plan-info">
            <div>
              <h2>Pricing and rental rules</h2>
              <p>
                See the rent-to-own program for its payment and ownership terms.
              </p>
              <Link href="/rent-to-own" className="dc-plan-link">
                Explore rent-to-own <ArrowUpRight aria-hidden size={18} />
              </Link>
            </div>
            <dl>
              {rules.map(rule => (
                <div key={rule.title}>
                  <dt>{rule.title}</dt>
                  <dd>{rule.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
