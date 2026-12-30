import { assignedPickup } from "@shared/vehiclePickup";
import { celebrateStart } from "@/lib/startFireworks";
import { InstallDreamCarz } from "@/components/InstallDreamCarz";
import { RTO_APPLICATION_POLICY } from "@shared/rentalOnboarding";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { dollars, getVehicleRentalRate } from "@/lib/rentalRates";
import {
  ArrowDown,
  ArrowLeft,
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
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import "./purpose.css";
import "./home.css";

const featuredModels = [
  "2017-buick-lacrosse-white",
  "2022-chevrolet-traverse-white",
  "2021-nissan-rogue-white",
] as const;

const programs = [
  { id: "rent-to-own", label: "Rent to Own", icon: KeyRound },
  { id: "rent", label: "Rent", icon: CalendarDays },
  { id: "buy", label: "Buy", icon: ShoppingBag },
];

function NewYearShowcase() {
  return (
    <section className="dc-midnight" aria-labelledby="dc-midnight-title">
      <div className="dc-midnight-intro">
        <p className="dc-midnight-year">
          <span aria-hidden="true" /> Welcome 2027 <span aria-hidden="true" />
        </p>
        <h1 id="dc-midnight-title">
          New year. <em>New keys.</em>
        </h1>
        <div className="dc-midnight-actions">
          <Link onClick={celebrateStart} className="drive-action" href="/fleet">
            Explore vehicles <ArrowRight />
          </Link>
          <a className="drive-more" href="#why-choose">
            How it works <ArrowDown />
          </a>
        </div>
      </div>
      <div className="dc-midnight-scene">
        <picture>
          <source
            media="(max-width: 640px)"
            srcSet="/drives/midnight-mobile.webp"
            width="1122"
            height="1402"
          />
          <img
            src="/drives/midnight-fleet.webp"
            width="1921"
            height="819"
            fetchPriority="high"
            alt="Three white vehicles beneath golden New Year’s fireworks over the city skyline"
          />
        </picture>
        <div className="dc-midnight-lights" aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
        </div>
        {featuredModels.map((id, i) => {
          const car = confirmedInventory.find(vehicle => vehicle.id === id);
          if (!car) return null;
          return (
            <Link
              key={id}
              href={"/vehicle?id=" + id}
              aria-label={`View ${car.year} ${car.make} ${car.model}`}
              className={"dc-midnight-model dc-midnight-car-" + i}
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

const highlightId = "2018-volkswagen-jetta-gray";
const displayOrder: readonly string[] = [...featuredModels, highlightId];
const featuredCars = [
  ...displayOrder.flatMap(id => confirmedInventory.filter(car => car.id === id)),
  ...confirmedInventory.filter(car => !displayOrder.includes(car.id)),
];

function Featured() {
  const [category, setCategory] = useState("");
  const items = category
    ? featuredCars.filter(car => car.type === category)
    : featuredCars;
  const track = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ first: 0, visible: 3 });

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    row.scrollLeft = 0;
    const measure = () => {
      const stride = row.children[1]?.getBoundingClientRect().left -
        row.children[0]?.getBoundingClientRect().left;
      const visible = stride ? Math.max(1, Math.round(row.clientWidth / stride)) : items.length;
      const first = stride ? Math.min(items.length - visible, Math.max(0, Math.round(row.scrollLeft / stride))) : 0;
      setPosition(prev => prev.first === first && prev.visible === visible
        ? prev : { first, visible });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    row.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [category, items.length]);

  function page(direction: number) {
    const row = track.current;
    if (!row) return;
    const index = Math.max(0, Math.min(items.length - position.visible,
      position.first + direction * position.visible));
    const target = row.children[index] as HTMLElement;
    row.scrollTo({
      left: target.offsetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant" : "smooth",
    });
  }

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
      <div className="dc-picks-grid" ref={track} id="featured-models"
        role="region" aria-label="Browse featured vehicles" tabIndex={0}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            page(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        {items.map(v => {
          const rate = getVehicleRentalRate(v);
          return (
            <Link key={v.id} className="dc-pick" href={"/vehicle?id=" + v.id}>
              <div className="dc-pick-img">
                <span>{v.type}{assignedPickup(v.id) && " · Lanham, MD"}</span>
                {"representativeImage" in v && v.representativeImage && (
                  <small className="dc-model-image">Representative image</small>
                )}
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
                        {" · " + v.color}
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
      <div className="dc-gallery-tools">
        <div className="dc-gallery-progress" aria-hidden="true">
          <div style={{
            width: (100 * position.visible / items.length) + "%",
            transform: `translateX(${100 * position.first / position.visible}%)`,
          }} />
        </div>
        <span aria-live="polite" aria-atomic="true">
          {position.first + 1}{position.visible > 1 && `–${position.first + position.visible}`} of {items.length}
        </span>
        <button type="button" onClick={() => page(-1)} aria-label="Previous vehicles"
          aria-controls="featured-models" disabled={position.first === 0}>
          <ArrowLeft size={18} aria-hidden />
        </button>
        <button type="button" onClick={() => page(1)} aria-label="Next vehicles"
          aria-controls="featured-models" disabled={position.first + position.visible >= items.length}>
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>
      <p className="dc-terms">
        Base rental estimates use Pay As You Go ($0.49/mile, no daily mileage surcharge). Deposit required. Confirm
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
        src="/drives/midnight-keys.webp"
        loading="lazy"
        alt="A smiling driver holding up her keys in front of a white SUV"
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
              before you sign. {RTO_APPLICATION_POLICY}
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
        <NewYearShowcase />
        <Finder />
        <div className="dc-home-install"><InstallDreamCarz /></div>
        <div className="dc-purpose dc-program-content">
          <section className="dc-program-purpose" aria-labelledby="program-purpose-title"><div className="wrap">
<p className="eyebrow">DreamCarz Rent to Own</p>
<h2 id="program-purpose-title">Rent with <span>a purpose.</span></h2>
<p className="program-message">Start 2027 behind the wheel in Houston or Lanham. With Rent to Own, up to 50% of eligible rental payments may count toward a future lease under your written agreement.</p>
<div className="actions"><Link onClick={celebrateStart} className="btn primary" href="/get-started?program=rent-to-own">Apply now</Link><Link className="btn ghost" href="/concierge">Ask our AI Concierge</Link></div>
<div className="pills"><span>No credit check to apply for Rent-to-Own</span><span>Build your TrustScore™</span><span>Earn toward ownership</span></div>
</div></section>
          <div className="strip"><div className="wrap">
<h2 className="payment-benefit-title">What your rental can offer</h2>
<div className="benefit-strip payment-benefits">
<div><strong><span className="benefit-num">1.</span> Build your Dream Carz TrustScore™ with verified, on-time payments.</strong></div>
<div><strong><span className="benefit-num">2.</span> Earn eligible credits toward ownership.</strong></div>
<div><strong><span className="benefit-num">3.</span> Lower an eligible deposit by $100 with optional Credit Builder™ enrollment.</strong></div>
</div><p className="payment-note">Complete enrollment in your application before we issue a quote or you request a deposit hold. Credit bureau reporting is inactive and would require separate consent.</p>
</div></div>

        </div>
        <Featured />
        <ProgramGuide />
        <div className="dc-purpose dc-program-content dc-program-secondary">
          <section id="concierge" className="concierge"><div className="wrap concierge-grid">
<div className="concierge-copy"><p className="eyebrow">Your personal Dream Carz AI Concierge</p><h2>Have questions?<br/><span>We have answers.</span></h2><p>Not sure which program fits your needs? Let our Concierge guide you through your options and help you take the next step. Tell us a little about yourself first so we can personalize your experience and follow up with you.</p><a className="btn primary concierge-trigger"  data-topic="general" href="/concierge">Start a conversation</a></div>
<div className="question-panel"><h3>What can we help you with?</h3><div className="question-grid">
<a  className="question concierge-trigger" data-topic="rent" href="/concierge?ask=How does Rent-to-Own work?">How does Rent-to-Own work?</a>
<a  className="question concierge-trigger" data-topic="trust" href="/concierge?ask=How do I build my TrustScore?">How do I build my TrustScore?</a>
<Link className="question" href="/credit-builder">How can I lower my deposit by $100?</Link>
<a  className="question concierge-trigger" data-topic="down" href="/concierge?ask=What goes toward ownership?">What goes toward ownership?</a>
<a  className="question concierge-trigger" data-topic="rates" href="/concierge?ask=What are the rental rates?">What are the rental rates?</a>
<a  className="question concierge-trigger" data-topic="vehicle" href="/concierge?ask=Which vehicle is right for me?">Which vehicle is right for me?</a>
</div><p className="question-caption">Get help with vehicles, payments, deposits, mileage, Credit Builder and ownership.</p></div>
</div></section>

          <section id="trustscore" className="trust"><div className="wrap trust-wrap">
<div className="trust-copy"><p className="eyebrow">Dream Carz TrustScore™</p><h2>Your rental payments<br/><span>tell your story.</span></h2>
<p>Dream Carz TrustScore™ tracks your payment history with us. Our team can review that record when you ask about ownership.</p>
<ul className="checks">
<li><span className="check">✓</span><span>Build your internal score through verified, consistent rental payments.</span></li>
<li><span className="check">✓</span><span>Ask our team to review your payment history and ownership progress.</span></li>
<li><span className="check">✓</span><span>Work toward eligibility for internal vehicle ownership review, subject to applicable requirements.</span></li>
</ul>
<a className="btn primary concierge-trigger"  data-topic="trust" href="/concierge?ask=How do I build my TrustScore?">Discover my path to ownership</a>
<p className="note">TrustScore is an internal measure of rental payment reliability. It is separate from your credit bureau file. Ownership eligibility depends on applicable payment history, down payment, affordability, vehicle and lender requirements.</p>
</div>
<div className="dashboard" aria-label="How Dream Carz TrustScore works">
<div className="dash-top"><strong>Dream Carz TrustScore™</strong><span className="status">Internal</span></div>
<div className="dash-title">Build your road to ownership.</div>
<p>Your payment habits can move you closer to your next vehicle.</p>
<div className="trust-stages">
<div className="trust-stage"><div className="stage-icon">✓</div><div><h3>Pay on time</h3><p>Verified payments establish a dependable record with Dream Carz.</p></div></div>
<div className="trust-stage"><div className="stage-icon">↗</div><div><h3>Build your TrustScore</h3><p>Consistent performance helps strengthen your internal credit standing.</p></div></div>
<div className="trust-stage"><div className="stage-icon">★</div><div><h3>Unlock your opportunity</h3><p>Review your progress with Dream Carz and learn about applicable program requirements.</p></div></div>
</div>
<div className="dash-note">Track your progress and work toward a vehicle you can call your own. Qualification and approval are not guaranteed.</div>
</div>
</div></section>

          <section id="credit-builder" className="credit"><div className="wrap"><div className="credit-card">
<div><p className="eyebrow">DreamCarz Credit Builder™</p><h2>Lower your deposit<br/>by $100.</h2><p>Join during your rental or rent-to-own application before we issue your quote or you request a deposit hold. Only drivers who join enter the last four digits of their Social Security number. You can skip enrollment and continue with the standard deposit.</p><Link className="btn light" href="/credit-builder">See how to enroll</Link><p className="fine">The reduction applies to eligible deposits. Credit bureau reporting is inactive and would require your separate consent. A credit score increase is not guaranteed.</p></div>
<div className="credit-list"><div>Dream Carz TrustScore™ tracks your payment history with us.</div><div>Ownership credits can count toward a future vehicle under your agreement.</div><div>Credit Builder™ reduces your eligible deposit by $100. Your rental rate stays the same.</div></div>
</div></div></section>

          <section className="compare"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">A different way to drive</p><h2>Not just a better rental.<br/>A better opportunity.</h2></div></div>
<div className="table-wrap"><table><thead><tr><th>What you're working toward</th><th>Typical short-term rental</th><th>Dream Carz Rent-to-Own</th></tr></thead><tbody><tr><td>Use of a rental vehicle</td><td>Yes</td><td>Yes</td></tr><tr><td>Eligible rental payments toward future ownership</td><td>Not typically included</td><td>Up to 50%, subject to agreement</td></tr><tr><td>Internal payment-performance tracking toward ownership</td><td>Not typically included</td><td>Build your Dream Carz TrustScore™</td></tr><tr><td>Credit Builder™ deposit reduction</td><td>Not typically included</td><td>$100 on eligible deposits with optional enrollment</td></tr></tbody></table></div>
</div></section>

          <section><div className="wrap faq"><div><p className="eyebrow">Your questions, answered</p><h2>Ready to make your next move?</h2><p className="note">Ask our personal Concierge about any question, and discover how Dream Carz can help you move forward.</p><a className="btn primary concierge-trigger"  data-topic="general" style={{marginTop:"20px"}} href="/concierge">Ask our Concierge</a></div><div>
<div className="faq-prompts">
<a  className="question concierge-trigger" data-topic="rent" href="/concierge?ask=Do I need good credit to rent?">Do I need good credit to rent?</a>
<a  className="question concierge-trigger" data-topic="down" href="/concierge?ask=How much of my payments can go toward ownership?">How much of my payments can go toward ownership?</a>
<a  className="question concierge-trigger" data-topic="trust" href="/concierge?ask=Is TrustScore my personal credit bureau score?">Is TrustScore my personal credit bureau score?</a>
<a  className="question concierge-trigger" data-topic="qualify" href="/concierge?ask=Does reaching a certain score guarantee ownership?">Does reaching a certain score guarantee ownership?</a>
<a  className="question concierge-trigger" data-topic="vehicle" href="/concierge?ask=Where can I get started?">Where can I get started?</a>
</div></div></div></section>

        </div>
        <section className="dc-finale" aria-labelledby="drive-into-2027">
          <div className="dc-finale-inner">
            <div className="dc-finale-copy">
              <h2 id="drive-into-2027">Where will <em>2027</em><br />take you?</h2>
              <p>Choose your car online or <Link href="/concierge">ask our concierge</Link> to help you find the right fit.</p>
              <div className="dc-finale-actions">
                <Link onClick={celebrateStart} className="drive-action" href="/get-started?program=rent-to-own">
                  Start your journey <ArrowRight />
                </Link>
                <Link className="drive-more" href="/appointments">Book a visit <ArrowUpRight /></Link>
              </div>
            </div>
            <Link className="dc-finale-scene" href={"/vehicle?id=" + highlightId}
              aria-label="View the gray 2018 Volkswagen Jetta for pickup in Lanham, Maryland">
              <img src="/drives/ny-finale.webp" loading="lazy" alt="" />
              <span>2018 Volkswagen Jetta <ArrowUpRight size={16} />
                <small>Lanham, MD · Representative image</small>
              </span>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
