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
          <div className="relative isolate mx-auto max-w-[1600px] overflow-hidden">
            <div className="relative h-44 sm:h-60 lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[60%]">
              <img src="/dreamcarz-editorial/skyline-suv.webp" alt="Graphite SUV against the Houston skyline at dusk" fetchPriority="high" className="h-full w-full object-cover object-center" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#131617] via-transparent to-transparent lg:bg-gradient-to-r lg:via-[#131617]/10" />
              <div className="absolute right-5 top-5 rounded-xl border border-[#e4bf72]/50 bg-[#131617]/90 px-5 py-4 text-center shadow-xl sm:right-8 sm:top-8 lg:right-12 lg:top-12">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e4bf72]">Up to</p>
                <p className="font-display text-5xl font-extrabold leading-none tracking-tight text-[#f1cb7b] sm:text-6xl">50%</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">Possible credit</p>
              </div>
            </div>
            <div className="relative mx-auto max-w-7xl px-5 pb-6 sm:px-8 lg:px-12 lg:py-12">
              <div className="max-w-xl lg:max-w-[44%]">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e4bf72]">Why choose DreamCarz?</p>
                <h1 className="mt-3 font-display text-4xl font-extrabold leading-none tracking-[-0.05em] sm:text-6xl">Rent with a purpose.</h1>
                <p className="mt-4 text-lg leading-snug sm:text-xl">Get competitive rental rates today, and eligible rental payments may earn <strong className="text-[#f1cb7b]">up to 50% DreamCarz credit</strong> toward the vehicle you choose when you are ready to lease.</p>
                <p className="mt-2 text-sm leading-5 text-white/80">Program eligibility, qualifying payments, credit amount, vehicle availability and lease terms are governed by your written agreement.</p>
                <div className="mt-5 flex flex-wrap items-center gap-5">
                  <Link href={applicationPath} className="inline-flex rounded-lg bg-[#d7ad52] px-5 py-3 text-sm font-bold text-[#171512] hover:bg-[#edc873]">Apply for a vehicle</Link>
                  <a href="#why-choose" className="py-2 text-sm font-semibold text-white underline underline-offset-4 hover:text-[#e4bf72]">Why choose DreamCarz?</a>
                </div>
              </div>
            </div>
          </div>
          <div className="relative mx-auto max-w-7xl px-4 pb-6 sm:px-8 lg:px-12">
            <SearchPanel />
          </div>
        </section>
        <section aria-label="DreamCarz program highlights" className="bg-[#d7ad52] px-5 py-4 text-center text-sm font-bold text-[#171512]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-2 sm:flex-row sm:flex-wrap sm:gap-x-8">
            <span>Competitive rental rates</span>
            <span>Up to 50% possible credit</span>
            <span>No personal credit check for Rent-to-Own</span>
          </div>
        </section>

        <section id="why-choose" aria-labelledby="why-choose-heading" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#896322]">Why choose DreamCarz?</p>
          <h2 id="why-choose-heading" className="mt-3 max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">A rental can be more than a ride.</h2>
          <p className="mt-4 max-w-3xl leading-7 text-[#59564e]">A typical short-term rental is usually about the trip you are taking now. With DreamCarz, eligible rental payments may also build program credit toward a vehicle you choose when you are ready for your next move.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { icon: CarFront, title: "Get moving now", copy: "Competitive rental rates for the vehicle you need today." },
              { icon: BadgeDollarSign, title: "Build toward what is next", copy: "Up to 50% of eligible rental payments may earn program credit." },
              { icon: KeyRound, title: "Choose your next vehicle", copy: "Use eligible credit toward a vehicle you choose when ready to lease, subject to your agreement and availability." },
            ].map(({ icon: Icon, title, copy }) => (
              <article key={title} className="rounded-xl border border-[#dfdacd] bg-white p-6">
                <Icon aria-hidden="true" className="text-[#896322]" size={25} />
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#59564e]">{copy}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 overflow-hidden rounded-xl border border-[#dfdacd] bg-white">
            <table className="w-full table-fixed text-left text-sm sm:text-base">
              <caption className="sr-only">What you want from a rental and what DreamCarz offers</caption>
              <thead className="bg-[#202323] text-white"><tr><th scope="col" className="w-[46%] px-4 py-4 font-semibold sm:px-6">What you want from a rental</th><th scope="col" className="px-4 py-4 font-semibold text-[#f1cb7b] sm:px-6">DreamCarz</th></tr></thead>
              <tbody className="divide-y divide-[#e8e3d9]">
                {[
                  ["Get a car for your current needs", "Yes — at competitive rental rates"],
                  ["Possible credit from eligible rentals", "Up to 50% may earn program credit"],
                  ["Choose a different vehicle later", "Yes — subject to your agreement and availability"],
                  ["Personal credit check for Rent-to-Own", "No personal credit check"],
                ].map(([want, offer]) => <tr key={want}><th scope="row" className="px-4 py-4 align-top font-medium sm:px-6">{want}</th><td className="px-4 py-4 align-top text-[#59564e] sm:px-6">{offer}</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#6b655b]">Other rental providers and programs vary. DreamCarz program credit is subject to eligibility and your written agreement.</p>
        </section>

        <section className="border-y border-[#dfdacd] bg-[#eee9de]">
          <div className="mx-auto max-w-7xl px-5 py-11 sm:px-8 sm:py-14 lg:px-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#896322]">The path forward</p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">From today’s keys to tomorrow’s choice.</h2>
          <p className="mb-7 mt-3 max-w-3xl text-sm leading-6 text-[#59564e]">How rental credit works: your written agreement explains which payments qualify, the credit amount and how it may be used.</p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: CarFront, title: "1. Rent", copy: "Compare available cars and competitive rental rates, then choose a rental that fits your plans." },
              { icon: Route, title: "2. Drive", copy: "Use the car for errands, commuting or work approved under your agreement." },
              { icon: BadgeDollarSign, title: "3. Earn", copy: "Up to 50% of eligible rental payments may earn DreamCarz program credit." },
              { icon: KeyRound, title: "4. Choose", copy: "When ready to lease, choose your next vehicle and review its terms. Your agreement and vehicle availability apply." },
            ].map(({ icon: Icon, title, copy }) => (
              <div key={title} className="flex gap-3 border-b border-[#dfdacd] pb-5 md:border-b-0 md:pb-0">
                <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-[#896322]" size={23} />
                <div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-[#59564e]">{copy}</p></div>
              </div>
            ))}
          </div>
          <Link href={applicationPath} className="mt-7 inline-flex rounded-lg bg-[#171512] px-5 py-3 text-sm font-bold text-white hover:bg-[#42392b]">Get started with DreamCarz</Link>
          </div>
        </section>

        <section aria-labelledby="credit-terms-heading" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#896322]">Clear terms before you sign</p>
          <h2 id="credit-terms-heading" className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">Know what the program credit means.</h2>
          <dl className="mt-7 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {[
              ["Up to 50%", "Maximum potential credit from eligible rental payments. Actual credit can vary."],
              ["DreamCarz program credit", "Credit toward a vehicle under program terms; not a promise to raise a personal credit score."],
              ["No personal credit check", "DreamCarz does not run a personal credit check for Rent-to-Own."],
              ["Your vehicle choice", "Eligible credit may apply toward a vehicle you choose when ready to lease, subject to terms and availability."],
            ].map(([title, copy]) => <div key={title} className="border-t border-[#dfdacd] pt-4"><dt className="font-bold">{title}</dt><dd className="mt-2 text-sm leading-6 text-[#59564e]">{copy}</dd></div>)}
          </dl>
          <div className="mt-9 rounded-xl bg-[#202323] p-6 text-white sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e4bf72]">Ready to explore?</p>
            <h3 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">Rent with a purpose. Start your DreamCarz conversation.</h3>
            <Link href={applicationPath} className="mt-5 inline-flex rounded-lg bg-[#d7ad52] px-5 py-3 text-sm font-bold text-[#171512] hover:bg-[#edc873]">Explore your options</Link>
            <p className="mt-4 max-w-3xl text-xs leading-5 text-white/75">Program eligibility, qualifying payments, credit amount, vehicle availability and lease terms are governed by your written agreement.</p>
          </div>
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
