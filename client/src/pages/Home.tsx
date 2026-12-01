import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { CalendarDays, CarFront, ClipboardCheck, KeyRound, MapPin } from "lucide-react";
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
        <section className="relative isolate overflow-hidden bg-[#171715] pt-[92px] text-white sm:pt-[104px]">
          <img src="/chevrolet-traverse-dusk-garage.jpg" alt="" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center] sm:object-[65%_55%] lg:object-center" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#10100fee_0%,#10100fba_38%,#10100f35_72%),linear-gradient(180deg,#151514f2_0%,transparent_47%,#1515147a_100%)]" />
          <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
            <SearchPanel />
            <div className="max-w-[720px] pb-12 pt-14 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
              <h1 className="font-display text-[clamp(2.35rem,5.25vw,4.75rem)] font-extrabold leading-[.91] tracking-[-.065em]">Rent to own<br />your next car.</h1>
              <p className="mt-5 max-w-sm text-lg font-medium text-white/90">For rideshare, your daily commute, and everyday driving.</p>
              <div className="mt-7 flex flex-wrap items-center gap-4 sm:gap-6">
                <Link href={applicationPath} className="rounded-lg bg-[#d7ad52] px-5 py-3 font-bold text-[#171512] hover:bg-[#edc873]">Apply for a vehicle</Link>
                <Link href="/rent-to-own" className="py-2 font-semibold text-white underline decoration-[#d7ad52] underline-offset-4">How rent-to-own works</Link>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Rent-to-own terms" className="bg-[#d7ad52] text-[#171512]">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">25% of the vehicle’s value down</h2>
            <p className="text-lg font-bold">No credit check</p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-11 sm:px-8 sm:py-14 lg:px-12">
          <h2 className="sr-only">From vehicle search to ownership</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: CarFront, title: "Find a vehicle", copy: "Browse sedans and SUVs for work and everyday driving." },
              { icon: ClipboardCheck, title: "Review your agreement", copy: "Check the payment schedule, total cost, and insurance terms." },
              { icon: KeyRound, title: "Work toward ownership", copy: "Follow your agreement’s terms to qualify for title transfer." },
            ].map(({ icon: Icon, title, copy }) => (
              <div key={title} className="flex gap-3 border-b border-[#dfdacd] pb-5 md:border-b-0 md:pb-0">
                <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-[#896322]" size={23} />
                <div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-[#59564e]">{copy}</p></div>
              </div>
            ))}
          </div>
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
                    <p className="mt-3 text-sm font-semibold underline underline-offset-4">View vehicle</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-4 px-5 py-12 sm:px-8 sm:py-16 md:grid-cols-[1.25fr_1fr] lg:px-12">
          <article className="relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-2xl bg-[#211e19] p-6 text-white sm:p-8">
            <img src="https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/GcmlolOGiXZGYYDf.png" alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/65 to-black/10" />
            <h2 className="font-display text-4xl font-extrabold tracking-[-.05em]">A path to owning your car</h2>
            <p className="mt-2 max-w-md text-white/85">See what you’ll pay up front, what to review before signing, and how ownership works.</p>
            <Link href="/rent-to-own" className="mt-4 w-fit rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-black hover:bg-[#ebce87]">Explore rent-to-own</Link>
          </article>
          <article className="flex flex-col justify-center rounded-2xl border border-[#d9ceba] bg-[#eee7d9] p-6 sm:p-8">
            <h2 className="font-display text-4xl font-extrabold tracking-[-.05em]">Need help choosing?</h2>
            <p className="mt-3 max-w-sm leading-relaxed text-[#524c3e]">Ask about vehicle options, availability, or how to get started.</p>
            <Link href="/concierge" className="mt-5 w-fit rounded-lg bg-[#171614] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#383129]">Ask DreamCarz</Link>
          </article>
        </section>
      </main>
      <Footer />
    </div>
  );
}
