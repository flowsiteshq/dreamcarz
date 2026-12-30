import { assignedPickup } from "@shared/vehiclePickup";
import { celebrateStart } from "@/lib/startFireworks";
import { useState } from "react";
import {
  ArrowRight,
  CarFront,
  ChevronLeft,
  CircleCheck,
  Info,
  MapPin,
  Maximize2,
  ShoppingBag,
} from "lucide-react";
import { Link, useLocation, useSearchParams } from "wouter";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { RentalCreditCallout } from "@/components/RentalCreditCallout";
import { VehicleExperienceDialog } from "@/components/VehicleExperienceDialog";
import {
  vehiclePreferences,
  withVehiclePreferences,
} from "@/lib/vehiclePreferences";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { dollars, getVehicleMileageRate, getVehicleRentalRate, mileagePlans } from "@/lib/rentalRates";
import "./fleet.css";

export const allVehicles = confirmedInventory;

export default function VehicleDetail() {
  const [, navigate] = useLocation();
  const [experience, setExperience] = useState<
    "overview" | "rental" | "purchase" | null
  >(null);
  const [query] = useSearchParams();
  const selectedId = query.get("id");
  const { mode: requestMode, location, summary } = vehiclePreferences(query);
  const requestLocation = location || "Lanham, MD or Houston, TX";
  const backQuery = new URLSearchParams(query);
  backQuery.delete("id");
  const backToInventory = `/fleet${backQuery.size ? `?${backQuery}` : ""}`;
  const vehicle =
    allVehicles.find(item => item.id === selectedId) ?? allVehicles[0];
  const rate = getVehicleRentalRate(vehicle);

  return (
    <div className="dc-site">
      <Navigation />
      <main className="dc-vehicle">
        <div className="dc-wrap">
          <button
            type="button"
            onClick={() => navigate(backToInventory)}
            className="dc-vehicle-back"
          >
            <ChevronLeft size={17} /> Back to vehicles
          </button>
          <section className="dc-vehicle-spec">
            <button
              type="button"
              onClick={() => setExperience("overview")}
              className="dc-vehicle-stage"
            >
              <img
                src={vehicle.image}
                alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.color}`}
                fetchPriority="high"
              />
              {"representativeImage" in vehicle && vehicle.representativeImage && (
                <small className="dc-model-image">Representative image</small>
              )}
              <span>
                <Maximize2 size={15} /> View full vehicle
              </span>
            </button>
            <div className="dc-vehicle-copy">
              <p className="dc-vehicle-meta">
                {vehicle.year} · {vehicle.type} · {vehicle.color} exterior
              </p>
              <h1 className="dc-title">
                <span className="sr-only">{vehicle.year} </span>
                {vehicle.make} <em>{vehicle.model}</em>
              </h1>
              <p className="dc-vehicle-location">
                <MapPin size={17} />{" "}
                {assignedPickup(vehicle.id)
                  ? `Maryland pickup only · ${location}`
                  : location
                  ? `Requested pickup at ${location}`
                  : `Pickup in ${requestLocation}`}
              </p>
              {(requestMode || summary) && (
                <div className="dc-vehicle-search">
                  {requestMode && (
                    <b>{requestMode.replaceAll("-", " ")} search</b>
                  )}
                  {summary && <p>{summary}</p>}
                </div>
              )}
              <div className="dc-vehicle-cost">
                {rate && (
                  <>
                    <h2>
                      Rental rates <span>{rate.name} estimate</span>
                    </h2>
                    {mileagePlans.map(plan => (
                      <div className="dc-fleet-row" key={plan.name}>
                        <span>{plan.name}<small className="block">{plan.description}</small></span>
                        <span>
                          <b>
                            {dollars(getVehicleMileageRate(vehicle, plan.name) ?? 0)}
                          </b>{" "}
                          / day
                        </span>
                      </div>
                    ))}
                    <p>
                      Deposit required. Class and final terms confirmed at
                      booking.
                    </p>
                  </>
                )}
                <Link href="/pricing">
                  View rental rates and rules <ArrowRight size={16} />
                </Link>
              </div>
              <div className="dc-vehicle-actions">
                <Link
                  onClick={celebrateStart}
                  href={withVehiclePreferences(
                    `/get-started?program=rent-to-own&vehicle=${encodeURIComponent(vehicle.id)}`,
                    query,
                    "rent-to-own"
                  )}
                  className="dc-btn"
                >
                  Request rent-to-own <ArrowRight size={17} />
                </Link>
                <button
                  type="button"
                  onClick={() => setExperience("rental")}
                  className="dc-btn dc-dark"
                >
                  <CarFront size={16} /> Request to rent
                </button>
                <button
                  type="button"
                  onClick={() => setExperience("purchase")}
                  className="dc-btn dc-outline"
                >
                  <ShoppingBag size={15} /> Request to buy
                </button>
              </div>
              <p className="dc-vehicle-terms">
                A request does not charge you or guarantee a reservation.
              </p>
            </div>
          </section>
          <section className="dc-vehicle-next">
            <article>
              <CircleCheck size={22} />
              <h2>Availability</h2>
              <p>
                We’ll check that the vehicle is available at your preferred
                pickup location.
              </p>
            </article>
            <article>
              <Info size={22} />
              <h2>Clear costs</h2>
              <p>
                Review the price, billing frequency, and insurance for this
                vehicle before you commit.
              </p>
            </article>
            <article>
              <CarFront size={22} />
              <h2>What happens next</h2>
              <p>
                Choose a request option and share your details. DreamCarz will
                follow up about next steps.
              </p>
            </article>
          </section>
          <RentalCreditCallout />
        </div>
      </main>
      <Footer />
      {experience && (
        <VehicleExperienceDialog
          vehicle={vehicle}
          open
          initialView={experience}
          onOpenChange={open => !open && setExperience(null)}
        />
      )}
    </div>
  );
}
