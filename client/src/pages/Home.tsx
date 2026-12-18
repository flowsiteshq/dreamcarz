import CreditBuilderCallout from "@/components/CreditBuilderCallout";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { dollars, getVehicleRentalRate } from "@/lib/rentalRates";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, CarFront, ChevronLeft, ChevronRight, KeyRound, MapPin, Search } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useLocation } from "wouter";
import "./home.css";

const featuredIds = ["2024-chevrolet-malibu-gray", "2022-chevrolet-traverse-white", "2020-chevrolet-equinox-black"];
const featured = featuredIds.flatMap(id => confirmedInventory.filter(vehicle => vehicle.id === id));
const slides = [
  { url: "/chevrolet-traverse-dusk-garage.jpg", alt: "Chevrolet Traverse in a city garage at sunset" },
  { url: "/dreamcarz-editorial/city-sedan.webp", alt: "Sedan in the city" },
  { url: "/dreamcarz-editorial/everyday-suv.webp", alt: "An SUV for everyday driving" },
];
function localToday() { const date = new Date(); return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10); }

function SearchPanel() {
  const [, go] = useLocation();
  const [mode, setMode] = useState("rent-to-own");
  const [location, setLocation] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [type, setType] = useState("");
  const [timing, setTiming] = useState("");
  const nextDay = new Date((start || localToday())+"T00:00:00Z"); nextDay.setUTCDate(nextDay.getUTCDate()+1);
  function submit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams({mode});
    if (location) params.set("location", location);
    if (mode === "buy" ? timing : start) params.set("start",mode === "buy"?timing:start);
    if (mode === "rent" && end) params.set("end",end);
    if (type) { params.set("type",type); if (mode === "buy") params.set("end",type); }
    go("/fleet?"+params.toString());
  }
  return <form className="dc-search dc-width" id="vehicle-search" aria-label="Find a vehicle" onSubmit={submit}>
    <label><KeyRound/><span>Program<select value={mode} onChange={e=>setMode(e.target.value)}><option value="rent-to-own">Rent to Own</option><option value="rent">Rent</option><option value="buy">Buy</option></select></span></label>
    <label><MapPin/><span>Pickup location<select value={location} onChange={e=>setLocation(e.target.value)}><option value="">All locations</option><option value="Houston, TX">Houston, TX</option><option value="4500 Forbes Blvd, Lanham, MD 20706">Lanham, MD</option></select></span></label>
    <label><CalendarDays/><span>{mode==="buy"?"Purchase timing":"Pickup date"}{mode==="buy"?<select value={timing} onChange={e=>setTiming(e.target.value)}><option value="">Any time</option><option>As soon as possible</option><option>Within a month</option><option>Later</option></select>:<input type="date" aria-label="Pickup date" min={localToday()} value={start} onChange={e=>{setStart(e.target.value); if(e.target.value>=end)setEnd("");}}/>}</span></label>
    {mode==="rent"&&<label><CalendarDays/><span>Return date<input type="date" aria-label="Return date" min={nextDay.toISOString().slice(0,10)} value={end} onChange={e=>setEnd(e.target.value)}/></span></label>}
    <label><CarFront/><span>Vehicle type<select value={type} onChange={e=>setType(e.target.value)}><option value="">All vehicles</option><option>Sedan</option><option>SUV</option></select></span></label>
    <button type="submit"><Search size={20}/> Search vehicles</button>
  </form>;
}

export default function Home() {
  const [slide, setSlide] = useState(0);
  return <div className="dc-home"><Navigation/><main>
    <section className="dc-hero">
      <div className={"dc-hero-visual dc-hero-visual-"+slide}><img src={slides[slide].url} alt={slides[slide].alt} fetchPriority="high"/></div>
      <div className="dc-width dc-hero-content">
        <h1>Rent with<br/><em>a purpose.</em></h1>
        <p>You could earn <strong>up to 50%</strong> of eligible rental payments as credit toward a future lease. <Link href="/rent-to-own">Terms apply.</Link></p>
        <div className="dc-hero-actions">
          <Link href="/fleet" className="dc-gold">Browse vehicles <ArrowRight size={20}/></Link>
          <a href="#why-choose" className="dc-secondary">How it works <ArrowDown size={18}/></a>
        </div>
      </div>
      <div className="dc-slider dc-width">
        <div className="dc-slide-dots">{slides.map((_,i)=><button key={i} type="button" aria-label={"Show image "+(i+1)} aria-pressed={slide===i} onClick={()=>setSlide(i)}/>)}</div>
        <button type="button" aria-label="Previous photo" onClick={()=>setSlide((slide+slides.length-1)%slides.length)}><ChevronLeft/></button>
        <button type="button" aria-label="Next photo" onClick={()=>setSlide((slide+1)%slides.length)}><ChevronRight/></button>
      </div>
    </section>
    <SearchPanel/>
    <div className="dc-credit-home"><CreditBuilderCallout /></div>
    <section className="dc-featured dc-width" aria-labelledby="featured-title">
      <div className="dc-section-heading"><h2 id="featured-title">Featured vehicles</h2><Link href="/fleet">View all vehicles <ArrowRight size={18}/></Link></div>
      <div className="dc-featured-grid">
        {featured.map(vehicle=>{const rate=getVehicleRentalRate(vehicle);return <Link className="dc-car" key={vehicle.id} href={"/vehicle?id="+vehicle.id}>
          <div className="dc-car-photo"><span>{vehicle.type}</span><img src={vehicle.image} alt={vehicle.year+" "+vehicle.make+" "+vehicle.model} loading="lazy"/></div>
          <div className="dc-car-info"><div><h3>{vehicle.year} {vehicle.make} {vehicle.model}</h3><p>{rate?<>Rental from <b>{dollars(rate.baseCents)}/day</b></>:"Request rental rates"}</p></div><span className="dc-car-arrow"><ArrowUpRight size={20}/></span></div>
        </Link>})}
      </div>
      <p className="dc-smallprint">Estimated base rates include 0 miles per day. Deposit required. Confirm vehicle class and availability at booking. <Link href="/pricing">Compare mileage plans.</Link></p>
    </section>
    <section className="dc-process" id="why-choose"><div className="dc-width dc-process-grid">
      <img src="/dreamcarz-editorial/everyday-suv.webp" alt="A driver preparing for her next trip" loading="lazy"/>
      <div><h2>How it works</h2><ol>
        <li><span>1</span><div><h3>Pick a vehicle</h3><p>Compare sedans and SUVs, choose a mileage plan and tell us where you’d like to pick up.</p></div></li>
        <li><span>2</span><div><h3>Review your agreement</h3><p>Confirm the deposit, payments and insurance with our team. Rent to Own requires no personal credit check.</p></div></li>
        <li><span>3</span><div><h3>Build credit toward a future lease</h3><p>You may earn up to 50% of eligible rental payments as DreamCarz credit. Your written agreement determines eligibility, the amount and how you can use it toward an available vehicle. It does not guarantee a change to your personal credit score.</p></div></li>
      </ol><Link href="/rent-to-own" className="dc-text-link">Explore Rent to Own <ArrowRight size={18}/></Link></div>
    </div></section>
    <section className="dc-width dc-visit"><div><h2>Want to see a car in person?</h2><p>Schedule a visit or <Link href="/concierge">ask our concierge</Link> for help choosing a vehicle.</p></div><Link href="/appointments" className="dc-gold">Book a visit <ArrowUpRight size={20}/></Link></section>
  </main><Footer/></div>;
}
