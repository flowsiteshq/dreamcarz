import { assignedPickup, matchesPickup } from "@shared/vehiclePickup";
import { celebrateStart } from "@/lib/startFireworks";
import { useState } from "react";
import { Link, useSearchParams } from "wouter";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookmarkPlus,
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { ComingSoonPhoto } from "@/components/ComingSoonPhoto";
import { RentalCreditCallout } from "@/components/RentalCreditCallout";
import {
  VehicleExperienceDialog,
  type InventoryVehicle,
} from "@/components/VehicleExperienceDialog";
import {
  vehiclePreferences,
  withVehiclePreferences,
} from "@/lib/vehiclePreferences";
import { confirmedInventory } from "@/lib/confirmedFleet";
import {
  dollars,
  getVehicleRentalRate,
  mileagePlans,
  vehicleClasses,
} from "@/lib/rentalRates";
import {
  COMING_SOON_CATEGORY_VISUALS,
  COMING_SOON_VEHICLE_CATEGORIES,
  comingSoonVehicleCatalog,
} from "@shared/comingSoonVehicles";
import "./fleet.css";

const filters = ["All", ...COMING_SOON_VEHICLE_CATEGORIES];
const accessFilters = ["all", "entry", "mid-range", "elite"] as const;
type AccessFilter = (typeof accessFilters)[number];
type FleetVehicle = InventoryVehicle & {
  access: Exclude<AccessFilter, "all">;
  availability: "confirmed" | "coming-soon";
};
type Selection = {
  vehicle: FleetVehicle;
  view: "rental" | "purchase" | "reserve";
};

function accessLabel(access: AccessFilter) {
  return access === "all"
    ? "All vehicle access"
    : access === "mid-range"
      ? "Mid-Range access"
      : `${access[0].toUpperCase()}${access.slice(1)} access`;
}

function VehicleCard({
  vehicle,
  query,
  onSelect,
}: {
  vehicle: FleetVehicle;
  query: URLSearchParams;
  onSelect: (selection: Selection) => void;
}) {
  const maryland = assignedPickup(vehicle.id);
  const comingSoon = vehicle.availability === "coming-soon";
  const rate = !comingSoon && getVehicleRentalRate(vehicle);
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const href = comingSoon
    ? `/fleet?reserve=${encodeURIComponent(vehicle.id)}`
    : `/vehicle?id=${vehicle.id}${query.size ? "&" + query : ""}`;
  return (
    <article className="vehicle-card dc-fleet-card">
      <Link
        href={href}
        onClick={event => {
          if (!comingSoon) return;
          event.preventDefault();
          onSelect({ vehicle, view: "reserve" });
        }}
        className="dc-fleet-open"
      >
        <div className="dc-fleet-photo">
          <span>{vehicle.type}{maryland && " · Lanham, MD"}</span>
          {vehicle.representativeImage && <small className="dc-model-image">Representative image</small>}
          {comingSoon ? (
            <ComingSoonPhoto
              src={
                Object.values(COMING_SOON_CATEGORY_VISUALS).includes(
                  vehicle.image
                )
                  ? ""
                  : vehicle.image
              }
              name={name}
              className="h-full w-full object-contain"
            />
          ) : (
            <img
              src={vehicle.image}
              alt={`${name} in ${vehicle.color}`}
              loading="lazy"
            />
          )}
        </div>
        <div className="dc-fleet-description">
          <div>
            <h3>{name}</h3>
            {comingSoon ? (
              <p>Coming soon · Exterior to be confirmed</p>
            ) : (
              <p>
                {vehicle.color} exterior
                {rate && (
                  <>
                    {" "}
                    · From <b>{dollars(rate.baseCents)} / day</b>
                  </>
                )}
              </p>
            )}
          </div>
          <span className="dc-fleet-arrow">
            <span className="sr-only">
              {comingSoon ? "View reserve option" : "View full vehicle"}
            </span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </span>
        </div>
      </Link>
      {comingSoon ? (
        <button
          type="button"
          onClick={() => onSelect({ vehicle, view: "reserve" })}
          className="dc-fleet-wait"
        >
          <BookmarkPlus size={16} /> Join waiting list
        </button>
      ) : (
        <>
          <div className="dc-fleet-paths">
            <Link
              aria-label="Request rent-to-own"
              onClick={celebrateStart}
              href={withVehiclePreferences(
                `/get-started?program=rent-to-own&vehicle=${encodeURIComponent(vehicle.id)}`,
                query,
                "rent-to-own"
              )}
            >
              Rent to Own
            </Link>
            <button
              type="button"
              aria-label="Rent this vehicle"
              onClick={() => onSelect({ vehicle, view: "rental" })}
            >
              Rent
            </button>
            <button
              type="button"
              aria-label="Buy this vehicle"
              onClick={() => onSelect({ vehicle, view: "purchase" })}
            >
              Buy
            </button>
          </div>
          <details className="dc-fleet-rates">
            <summary>
              Rates &amp; mileage <ChevronDown size={15} />
            </summary>
            {rate && (
              <>
                <p>{rate.name} estimate · Deposit required</p>
                {mileagePlans.map(plan => (
                  <div className="dc-fleet-row" key={plan.name}>
                    <span>{plan.name}<small className="block">{plan.description}</small></span>
                    <b>{dollars(rate.baseCents + plan.supplementCents)}/day</b>
                  </div>
                ))}
                <p>Class and final terms confirmed at booking.</p>
              </>
            )}
            <Link href="/pricing">Full rental rates &amp; rules</Link>
            <RentalCreditCallout compact />
          </details>
        </>
      )}
    </article>
  );
}

export default function Fleet() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedReserveVehicleId = searchParams.get("reserve");
  const [selection, setSelection] = useState<Selection | null>(() => {
    const vehicle = comingSoonVehicleCatalog.find(
      v => v.id === requestedReserveVehicleId
    );
    return vehicle ? { vehicle, view: "reserve" } : null;
  });
  const { mode, location, summary } = vehiclePreferences(searchParams);
  const requestedType = searchParams.get("type") ?? searchParams.get("end");
  const filter = filters.find(item => item === requestedType) ?? "All";
  const accessFilter =
    accessFilters.find(item => item === searchParams.get("access")) ?? "all";
  const search = searchParams.get("q") || "";
  const terms = search.toLowerCase().replace(/\bgrey\b/g, "gray").trim().split(/\s+/);
  const matches = (vehicle: FleetVehicle) => {
    const label =
      `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.color} ${vehicle.make === "Volkswagen" ? "VW" : ""} ${assignedPickup(vehicle.id) ? "Lanham Maryland MD" : ""}`.toLowerCase();
    return (
      matchesPickup(vehicle.id, location) &&
      (filter === "All" || vehicle.type === filter) &&
      (accessFilter === "all" || vehicle.access === accessFilter) &&
      terms.every(term => label.includes(term))
    );
  };
  const currentVehicles = confirmedInventory.filter(matches);
  const reserveVehicles = comingSoonVehicleCatalog.filter(matches);
  // Keep the original pickup, dates and purchase timing when filters change or a visitor returns from a listing.
  const query = new URLSearchParams(searchParams);
  query.delete("reserve");
  query.delete("id");
  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(query);
    if (filters.some(item => item === next.get("end"))) next.delete("end");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next, { replace: true });
  }
  const clear = () => update({ type: "", access: "", q: "" });
  const hasFilters = filter !== "All" || accessFilter !== "all" || !!search;
  const cards = (vehicles: FleetVehicle[]) => (
    <div className="dc-fleet-grid">
      {vehicles.map(vehicle => (
        <VehicleCard
          key={vehicle.id}
          vehicle={vehicle}
          query={query}
          onSelect={setSelection}
        />
      ))}
    </div>
  );

  return (
    <div className="dc-site">
      <Navigation />
      <main className="dc-fleet">
        <section className="dc-fleet-banner">
          <div className="dc-wrap">
            <h1 className="dc-title">
              Find your <em>next car.</em>
            </h1>
            <p>Rent, buy, or rent to own in Lanham or Houston.</p>
            <Link href="/pricing">
              Explore rental rates <ArrowRight size={17} />
            </Link>
          </div>
          <img
            src="/drives/midnight-fleet.webp"
            alt=""
            width="1921"
            height="819"
            fetchPriority="high"
          />
        </section>
        <div className="dc-wrap">
          <div
            className="dc-fleet-tools"
            role="search"
            aria-label="Filter vehicles"
          >
            <label>
              <Search size={20} />
              <input
                type="search"
                value={search}
                aria-label="Search vehicles"
                placeholder="Search make or model"
                maxLength={80}
                onChange={event => update({ q: event.target.value })}
              />
            </label>
            <div
              className="dc-fleet-types"
              role="group"
              aria-label="Vehicle type"
            >
              {filters.map(item => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={item === filter}
                  onClick={() => update({ type: item === "All" ? "" : item })}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          {(mode || location || summary) && (
            <div className="dc-fleet-search">
              <b>
                {mode ? `${mode.replaceAll("-", " ")} search` : "Your search"}
              </b>
              {location && <span>{location}</span>}
              {summary && <span>{summary}</span>}
              <button
                type="button"
                onClick={() =>
                  update({ mode: "", location: "", start: "", end: "" })
                }
              >
                <X size={15} /> Clear search preferences
              </button>
            </div>
          )}
          <section className="dc-fleet-current">
            <div className="dc-fleet-section-head">
              <h2>
                Current vehicles <span>({currentVehicles.length})</span>
              </h2>
              <div
                className="dc-fleet-access"
                role="group"
                aria-label="Vehicle access"
              >
                <SlidersHorizontal size={15} />
                {accessFilters.map(access => (
                  <button
                    key={access}
                    type="button"
                    aria-label={accessLabel(access)}
                    aria-pressed={accessFilter === access}
                    onClick={() =>
                      update({ access: access === "all" ? "" : access })
                    }
                  >
                    {access === "all"
                      ? "All access"
                      : accessLabel(access).replace(" access", "")}
                  </button>
                ))}
              </div>
            </div>
            <div className="dc-fleet-info">
              <p>
                Base rates use Pay As You Go ($0.49/mile, no daily mileage surcharge). Deposit required. Confirm
                availability and terms before booking.
              </p>
              {!!reserveVehicles.length && (
                <a href="#coming-soon">
                  Coming soon ({reserveVehicles.length}) <ArrowDown size={15} />
                </a>
              )}
            </div>
            <p className="sr-only" aria-live="polite">
              {currentVehicles.length} current vehicles and{" "}
              {reserveVehicles.length} waiting-list options.
            </p>
            {currentVehicles.length ? (
              cards(currentVehicles)
            ) : (
              <div className="dc-fleet-empty">
                <p>
                  {reserveVehicles.length
                    ? "These vehicles are only on the waiting list right now."
                    : "No vehicles match your search."}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    className="dc-btn dc-outline"
                    onClick={clear}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
            {!!currentVehicles.length && (
              <div className="dc-fleet-pricing">
                <p>
                  Rental rates from {dollars(vehicleClasses[0].baseCents)}/day
                  by vehicle class and mileage plan.
                </p>
                <Link href="/pricing">
                  View rental rates and rules <ArrowRight size={16} />
                </Link>
              </div>
            )}
            <RentalCreditCallout />
          </section>
          {!!reserveVehicles.length && (
            <section className="dc-fleet-soon" id="coming-soon">
              <h2>Coming Soon · join the waiting list</h2>
              <p>
                These planned vehicles are outside our current inventory. Photos
                are representative. We’ll review your request and follow up
                about availability.
              </p>
              {cards(reserveVehicles)}
            </section>
          )}
          <section className="dc-fleet-help">
            <h2>Looking for a different vehicle?</h2>
            <Link href="/contact" className="dc-btn">
              Contact DreamCarz <ArrowRight size={17} />
            </Link>
          </section>
        </div>
      </main>
      <Footer />
      {selection && (
        <VehicleExperienceDialog
          vehicle={selection.vehicle}
          open
          initialView={selection.view}
          onOpenChange={open => {
            if (!open) {
              setSelection(null);
              if (requestedReserveVehicleId)
                setSearchParams(query, { replace: true });
            }
          }}
        />
      )}
    </div>
  );
}
