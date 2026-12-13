import { VehicleRentalRate } from "@/components/VehicleRentalRate";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { CalendarDays, BadgeDollarSign, CarFront, KeyRound, Route, MapPin } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useLocation } from "wouter";

const searchModes = [
  { value: "rent-to-own", label: "Rent to Own" },
  { value: "rent", label: "Rent" },
  { value: "buy", label: "Buy" },
] as const;

const featuredIds = new Set([
  "2024-chevrolet-malibu-gray",
  "2022-chevrolet-traverse-white",
  "2020-chevrolet-equinox-black",
]);
const featuredVehicles = confirmedInventory.filter(vehicle => featuredIds.has(vehicle.id));
const applicationPath = "/get-started?program=rent-to-own";

function SearchPanel() {
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<(typeof searchModes)[number]["value"]>("rent-to-own");
  const [location, setLocation] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [purchaseTiming, setPurchaseTiming] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const isPurchase = mode === "buy";
  const start = isPurchase ? purchaseTiming : pickupDate;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams({ mode, location });
    if (start) params.set("start", start);
    if (mode === "rent" && returnDate) params.set("end", returnDate);
    if (isPurchase && vehicleType) params.set("end", vehicleType);
    navigate(`/fleet?${params.toString()}`);
  }

  const field = "grid gap-1.5 rounded-lg border border-[#dbd8d2] bg-white px-3 py-2.5 text-sm font-semibold focus-within:border-[#9d741d]";
  const control = "min-w-0 w-full bg-white text-base text-[#181716] outline-none";

  return (
    <form id="vehicle-search" aria-label="Find a vehicle" onSubmit={submit} className="rounded-2xl bg-[#fdfcf9] p-3.5 text-[#181716] shadow-[0_20px_70px_#0006] sm:p-5">
      <div role="group" aria-label="Vehicle program" className="mb-3.5 flex flex-wrap gap-1 rounded-xl bg-[#edebe6] p-1 sm:w-fit">
        {searchModes.map(option => (
          <button key={option.value} type="button" aria-pressed={mode === option.value} onClick={() => setMode(option.value)} className={`rounded-lg px-3 py-2 text-sm font-bold transition-colors sm:px-5 ${mode === option.value ? "bg-[#1c1b19] text-white shadow-sm" : "text-[#59554c] hover:bg-white"}`}>
            {option.label}
          </button>
        ))}
      </div>
      <div className={`grid gap-2.5 sm:grid-cols-2 ${mode === "rent-to-own" ? "lg:grid-cols-[1.2fr_1fr_auto]" : "lg:grid-cols-[1.2fr_1fr_1fr_auto]"}`}>
        <label className={field}>
          <span className="flex items-center gap-2"><MapPin size={15} className="text-[#88631f]" /> Pickup location</span>
          <select value={location} onChange={event => setLocation(event.target.value)} className={control}>
            <option value="">Select pickup location</option>
            <option value="Houston, TX">Houston, TX</option>
            <option value="4500 Forbes Blvd, Lanham, MD 20706">Lanham, MD · 4500 Forbes Blvd</option>
          </select>
        </label>
        <label className={field}>
          <span className="flex items-center gap-2"><CalendarDays size={15} className="text-[#88631f]" /> {isPurchase ? "When are you looking?" : "Pickup date"}</span>
          <input type={isPurchase ? "text" : "date"} value={start} onChange={event => isPurchase ? setPurchaseTiming(event.target.value) : setPickupDate(event.target.value)} placeholder={isPurchase ? "As soon as possible" : undefined} className={control} />
        </label>
        {mode === "rent" && (
          <label className={field}>
            <span className="flex items-center gap-2"><CalendarDays size={15} className="text-[#88631f]" /> Return date</span>
            <input type="date" value={returnDate} onChange={event => setReturnDate(event.target.value)} className={control} />
          </label>
        )}
        {isPurchase && (
          <label className={field}>
            <span className="flex items-center gap-2"><CarFront size={15} className="text-[#88631f]" /> Vehicle type</span>
            <select value={vehicleType} onChange={event => setVehicleType(event.target.value)} className={control}>
              <option value="">Any vehicle</option>
              <option>SUV</option>
              <option>Sedan</option>
            </select>
          </label>
        )}
        <button type="submit" className="min-h-14 rounded-lg bg-[#d7ad52] px-7 font-bold text-[#1b1812] transition-colors hover:bg-[#edc873] lg:min-w-40">Search vehicles</button>
      </div>
    </form>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f8f7f3] text-[#171614]">
      <Navigation />
      <main>
        <section className="bg-[#131617] pt-[72px] text-white">
          <div className="mx-auto max-w-7xl px-4 pb-5 pt-5 sm:px-8 lg:px-12">
            <SearchPanel />
          </div>
          <div className="overflow-hidden">
            <img src="/dreamcarz-editorial/skyline-suv.webp" alt="Graphite SUV against the Houston skyline at dusk" fetchPriority="high" className="block aspect-[1.9] w-full object-cover object-center sm:aspect-[2.45] lg:aspect-[2.85]" />
            <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
              <div>
              <h1 className="font-display text-[clamp(1.7rem,3.5vw,3.5rem)] font-extrabold leading-[.98] tracking-[-.06em]">Rent to own your next car.</h1>
              <p className="mt-3 max-w-xl text-base text-white/95 sm:text-lg">For rideshare, your daily commute, and everyday driving.</p>
              </div>
              <Link href={applicationPath} className="mt-4 inline-flex rounded-lg bg-[#d7ad52] px-5 py-3 text-sm font-bold text-[#171512] hover:bg-[#edc873]">Apply for a vehicle</Link>
            </div>
          </div>
        </section>

        <section aria-label="Rent-to-own benefits" className="bg-[#d7ad52] text-[#171512]">
          <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9 lg:px-12">
            <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em]">Why choose DreamCarz?</p>
                <h2 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-5xl">Rent with a purpose.</h2>
                <p className="mt-3 max-w-3xl text-base font-semibold leading-6 sm:text-lg">Get competitive rental rates today. You may earn up to 50% of eligible rental payments as DreamCarz credit toward a future lease.</p>
                <p className="mt-2 text-xs font-medium text-[#4f3b15]">Your written agreement sets eligibility, qualifying payments, credit amount and lease terms.</p>
              </div>
              <div className="flex flex-wrap gap-3 md:max-w-64 md:flex-col md:items-end">
                <span className="rounded-full bg-[#171512] px-4 py-2 text-sm font-bold text-white">Rent-to-own · 25% down</span>
                <span className="rounded-full border border-[#171512]/50 px-4 py-2 text-sm font-bold">No personal credit check for rent-to-own</span>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-11 sm:px-8 sm:py-14 lg:px-12">
          <h2 className="mb-7 font-display text-3xl font-bold tracking-tight">How rental credit works</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: CarFront, title: "1. Rent", copy: "Compare available cars and rates, then choose a rental that fits your plans." },
              { icon: Route, title: "2. Drive", copy: "Use the car for errands, commuting or work approved under your agreement." },
              { icon: BadgeDollarSign, title: "3. Earn", copy: "Eligible payments may earn program credit. There’s no guarantee your personal credit score will change." },
              { icon: KeyRound, title: "4. Choose", copy: "When you’re ready to lease, you may use your credit toward a different vehicle, subject to availability and your agreement." },
            ].map(({ icon: Icon, title, copy }) => (
              <div key={title} className="flex gap-3 border-b border-[#dfdacd] pb-5 md:border-b-0 md:pb-0">
                <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-[#896322]" size={23} />
                <div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-[#59564e]">{copy}</p></div>
              </div>
            ))}
          </div>
          <Link href={applicationPath} className="mt-7 inline-flex rounded-lg bg-[#171512] px-5 py-3 text-sm font-bold text-white hover:bg-[#42392b]">Get started with DreamCarz</Link>
        </section>

        <section aria-label="Ways to drive with DreamCarz" className="mx-auto max-w-7xl space-y-5 px-5 pb-14 sm:px-8 sm:pb-20 lg:px-12">
          <article className="relative isolate flex min-h-[450px] flex-col justify-end overflow-hidden rounded-xl bg-[#25201a] p-6 text-white sm:min-h-[560px] sm:p-10">
            <img src="/dreamcarz-editorial/everyday-suv.webp" alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/15 to-transparent" />
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-.05em] sm:text-5xl">A car for your everyday life</h2>
            <p className="mt-2 max-w-lg text-white/90">From the morning commute to weekend errands, see how rent-to-own fits the way you drive.</p>
            <Link href="/rent-to-own" className="mt-4 w-fit rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-black hover:bg-[#ebce87]">How rent-to-own works</Link>
          </article>
          <article className="relative isolate flex min-h-[360px] flex-col justify-end overflow-hidden rounded-xl bg-[#272422] p-6 text-white sm:min-h-[470px] sm:p-10">
            <img src="/dreamcarz-editorial/city-sedan.webp" alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover object-[63%_center]" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/15 to-transparent" />
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-.05em] sm:text-5xl">Find your next ride</h2>
            <p className="mt-2 max-w-lg text-white/90">See available sedans and SUVs and decide what fits your needs.</p>
            <Link href="/fleet" className="mt-4 w-fit rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-black hover:bg-[#ebce87]">Browse the fleet</Link>
          </article>
        </section>

        <section className="bg-[#1c1d1e] text-white">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-4xl font-extrabold tracking-[-.055em] sm:text-5xl">Explore the fleet</h2>
              <Link href="/fleet" className="py-2 font-semibold text-[#f0d18c] underline underline-offset-4">View all vehicles</Link>
            </div>
            <div className="mt-7 grid gap-4 md:grid-cols-3">
              {featuredVehicles.map(vehicle => (
                <Link key={vehicle.id} href={`/vehicle?id=${vehicle.id}`} className="group overflow-hidden rounded-xl border border-white/15 bg-[#262728] transition-colors hover:border-[#d7ad52]">
                  <div className="aspect-[16/10] overflow-hidden bg-[#eeeae1]">
                    <img src={vehicle.image} alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
                  </div>
                  <div className="p-5">
                    <p className="text-sm text-[#d7ad52]">{vehicle.type}</p>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-tight">{vehicle.year} {vehicle.make} {vehicle.model}</h3>
                    <VehicleRentalRate vehicle={vehicle} dark />
                    <p className="mt-3 text-sm font-semibold underline underline-offset-4">View vehicle</p>
                  </div>
                </Link>
              ))}
            </div>
            <p className="mt-7 text-sm text-white/80">Need help choosing? <Link href="/concierge" className="font-semibold text-[#f0d18c] underline underline-offset-4">Ask DreamCarz</Link></p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
