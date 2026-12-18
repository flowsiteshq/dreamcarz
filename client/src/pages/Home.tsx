import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { dollars, getVehicleRentalRate } from "@/lib/rentalRates";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  ChevronDown,
  Headphones,
  KeyRound,
  MapPin,
  Search,
  ShoppingBag,
  Timer,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useLocation } from "wouter";
import "./home.css";

const holidayModels = [
  "2017-buick-lacrosse-white",
  "2022-chevrolet-traverse-white",
  "2021-nissan-rogue-white",
] as const;

const programs = [
  { id: "rent-to-own", label: "Rent to Own", icon: KeyRound },
  { id: "rent", label: "Rent", icon: CalendarDays },
  { id: "buy", label: "Buy", icon: ShoppingBag },
];

function HolidayShowcase() {
  return (
    <section className="dc-winter" aria-labelledby="dc-winter-title">
      <div className="dc-winter-intro">
        <h1 id="dc-winter-title">
          Drive home <em>for the holidays.</em>
        </h1>
        <div className="dc-winter-actions">
          <Link className="drive-action" href="/fleet">
            Explore vehicles <ArrowRight />
          </Link>
          <a className="drive-more" href="#why-choose">
            How it works <ArrowDown />
          </a>
        </div>
      </div>
      <div className="dc-winter-scene">
        <picture>
          <source
            media="(max-width: 640px)"
            srcSet="/drives/holiday-collection-mobile.webp"
            width="1080"
            height="1350"
          />
          <img
            src="/drives/holiday-collection.webp"
            width="1942"
            height="809"
            fetchPriority="high"
            alt="Three white cars with red gift bows in a snowy evergreen forest"
          />
        </picture>
        {holidayModels.map((id, i) => {
          const car = confirmedInventory.find(vehicle => vehicle.id === id);
          if (!car) return null;
          return (
            <Link
              key={id}
              href={"/vehicle?id=" + id}
              aria-label={`View ${car.year} ${car.make} ${car.model}`}
              className={"dc-winter-model dc-winter-car-" + i}
            >
              <span>
                {car.model} <ArrowUpRight size={15} aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function DateField({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: string;
  min: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="dc-field">
      <CalendarDays />
      <span>
        {label}
        <strong>
          {value
            ? new Date(value + "T12:00:00").toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Select date"}
        </strong>
      </span>
      <ChevronDown />
      <input
        type="date"
        min={min}
        value={value}
        aria-label={label}
        onChange={e => onChange(e.target.value)}
        onClick={e => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            /* Native date input remains usable. */
          }
        }}
      />
    </label>
  );
}

function Finder() {
  const [, go] = useLocation();
  const [mode, setMode] = useState("rent-to-own");
  const [location, setLocation] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [type, setType] = useState("");
  const [timing, setTiming] = useState("");
  const nextDay = new Date((start || today()) + "T00:00:00Z");
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  function submit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams({ mode });
    if (location) params.set("location", location);
    const first = mode === "buy" ? timing : start;
    if (first) params.set("start", first);
    if (mode === "rent" && end) params.set("end", end);
    if (type) params.set("type", type);
    go("/fleet?" + params.toString());
  }
  return (
    <form
      onSubmit={submit}
      id="vehicle-search"
      aria-label="Find a vehicle"
      className="dc-finder dc-width"
    >
      <div className="dc-program-bar">
        <div role="group" aria-label="Program" className="dc-programs">
          {programs.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
        <Link href="/concierge" className="dc-finder-assist">
          <Headphones /> Ask our concierge
        </Link>
      </div>
      <div className={"dc-fields dc-fields-" + mode}>
        <label className="dc-field">
          <MapPin />
          <span>
            Pickup location
            <strong>
              {location.startsWith("4500")
                ? "Lanham, MD"
                : location || "All locations"}
            </strong>
          </span>
          <ChevronDown />
          <select
            aria-label="Pickup location"
            value={location}
            onChange={e => setLocation(e.target.value)}
          >
            <option value="">All locations</option>
            <option>Houston, TX</option>
            <option value="4500 Forbes Blvd, Lanham, MD 20706">
              Lanham, MD
            </option>
          </select>
        </label>
        {mode === "buy" ? (
          <label className="dc-field">
            <Timer />
            <span>
              Purchase timing
              <strong>
                {timing === "As soon as possible"
                  ? "ASAP"
                  : timing || "Any time"}
              </strong>
            </span>
            <ChevronDown />
            <select
              aria-label="Purchase timing"
              value={timing}
              onChange={e => setTiming(e.target.value)}
            >
              <option value="">Any time</option>
              <option>As soon as possible</option>
              <option>Within a month</option>
              <option>Later</option>
            </select>
          </label>
        ) : (
          <DateField
            label="Pickup date"
            min={today()}
            value={start}
            onChange={day => {
              setStart(day);
              if (day >= end) setEnd("");
            }}
          />
        )}
        {mode === "rent" && (
          <DateField
            label="Return date"
            min={nextDay.toISOString().slice(0, 10)}
            value={end}
            onChange={setEnd}
          />
        )}
        <label className="dc-field">
          <CarFront />
          <span>
            Vehicle type<strong>{type || "All vehicles"}</strong>
          </span>
          <ChevronDown />
          <select
            aria-label="Vehicle type"
            value={type}
            onChange={e => setType(e.target.value)}
          >
            <option value="">All vehicles</option>
            <option>Sedan</option>
            <option>SUV</option>
          </select>
        </label>
        <button type="submit" className="drive-action dc-find">
          <Search /> Search vehicles
        </button>
      </div>
    </form>
  );
}

function Featured() {
  const [category, setCategory] = useState("");
  const items = (
    category
      ? confirmedInventory.filter(v => v.type === category)
      : holidayModels.flatMap(id =>
          confirmedInventory.filter(car => car.id === id)
        )
  ).slice(0, 3);
  return (
    <section className="dc-picks dc-width" aria-labelledby="picks-title">
      <div className="dc-picks-heading">
        <h2 id="picks-title">Featured vehicles</h2>
        <div
          className="dc-picks-filters"
          role="group"
          aria-label="Filter featured vehicles"
        >
          {[
            ["", "All"],
            ["Sedan", "Sedans"],
            ["SUV", "SUVs"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <Link
          href={category ? "/fleet?type=" + category : "/fleet"}
          className="drive-more"
        >
          View all
          {category === "Sedan"
            ? " sedans"
            : category
              ? " SUVs"
              : " vehicles"}{" "}
          <ArrowUpRight />
        </Link>
      </div>
      <div className="dc-picks-grid">
        {items.map(v => {
          const rate = getVehicleRentalRate(v);
          return (
            <Link key={v.id} className="dc-pick" href={"/vehicle?id=" + v.id}>
              <div className="dc-pick-img">
                <span>{v.type}</span>
                <img
                  src={v.image}
                  loading="lazy"
                  alt={v.color + " " + v.make + " " + v.model}
                />
              </div>
              <div className="dc-pick-details">
                <div>
                  <h3>
                    {v.year} {v.make} {v.model}
                  </h3>
                  <p>
                    {rate ? (
                      <>
                        From <b>{dollars(rate.baseCents)}</b> / day
                      </>
                    ) : (
                      "Request rental rates"
                    )}
                  </p>
                </div>
                <span>
                  <ArrowUpRight />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="dc-terms">
        Base rental estimates include 0 miles per day. Deposit required. Confirm
        rates and availability when booking.{" "}
        <Link href="/pricing">Compare mileage plans</Link>
      </p>
    </section>
  );
}

function ProgramGuide() {
  return (
    <section className="dc-guide dc-width" id="why-choose">
      <img
        src="/drives/holiday-keys.webp"
        loading="lazy"
        alt="A smiling driver holding her keys beside a white SUV with a red bow"
      />
      <div>
        <h2>How it works</h2>
        <ol>
          <li>
            <h3>Choose your car</h3>
            <p>
              Choose a sedan or SUV, a mileage plan, and a pickup date in
              Houston, TX or Lanham, MD.
            </p>
          </li>
          <li>
            <h3>Review your terms</h3>
            <p>
              We’ll confirm availability, your deposit, payments, and insurance
              before you sign. Rent to Own requires no personal credit check.
            </p>
          </li>
          <li>
            <h3>Work toward a future lease</h3>
            <p>
              Up to 50% of eligible rental payments may count toward a future
              lease. Your written agreement sets the amount and how you can use
              it.
            </p>
          </li>
        </ol>
        <Link href="/rent-to-own" className="drive-more">
          Explore Rent to Own <ArrowRight />
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="dc-home">
      <Navigation />
      <main>
        <HolidayShowcase />
        <Finder />
        <Featured />
        <ProgramGuide />
        <section
          className="dc-builder dc-width"
          aria-labelledby="dc-builder-title"
        >
          <img src="/drives/traverse.webp" alt="" loading="lazy" />
          <div>
            <p>Coming soon · Dream Carz Credit Builder™</p>
            <h2 id="dc-builder-title">
              Drive today. Build credit.
              <br />
              <em>Own tomorrow.™</em>
            </h2>
            <p>
              Join the priority list for updates on our planned program to help
              drivers build personal credit history through qualifying accounts.
            </p>
            <Link href="/credit-builder" className="drive-action">
              Join the priority list <ArrowUpRight />
            </Link>
            <small>
              Pricing, eligibility, bureau participation and benefits are
              subject to confirmation. Credit score improvements are not
              guaranteed. DreamCarz ownership credits are separate from personal
              credit reporting.
            </small>
          </div>
        </section>
        <section className="dc-visit dc-width">
          <div>
            <h2>See it in person.</h2>
            <p>
              Schedule a visit or{" "}
              <Link href="/concierge">ask our concierge</Link> for help choosing
              a car.
            </p>
          </div>
          <Link className="drive-action" href="/appointments">
            Book a visit <ArrowUpRight />
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
