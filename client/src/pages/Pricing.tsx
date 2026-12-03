import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Link } from "wouter";

const vehicleClasses = [
  { name: "Economy", baseCents: 2995 },
  { name: "Midsize", baseCents: 3995 },
  { name: "Full-size", baseCents: 4995 },
  { name: "Small SUV", baseCents: 5995 },
  { name: "Midsize SUV", baseCents: 6995 },
  { name: "Large SUV", baseCents: 8995 },
  { name: "Premium SUV", baseCents: 12995 },
];

const mileagePlans = [
  { name: "0 miles/day", supplementCents: 0, depositCents: 40000 },
  { name: "100 miles/day", supplementCents: 500, depositCents: 30000 },
  { name: "Unlimited", supplementCents: 1000, depositCents: 20000 },
];

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dollars = (cents: number) => currency.format(cents / 100);

const rules = [
  { title: "Three-day total", description: "Three times the selected daily rate plus $30 per day." },
  { title: "Weekly total", description: "Seven times the selected daily rate." },
  { title: "Mileage", description: "Select a plan at booking and prepay estimated mileage. The 100-mile/day plan adds $5 per day and unlimited adds $10 per day. The 0-mile/day plan includes no mileage allowance." },
  { title: "Renewal", description: "Renew 0-mile and 100-mile/day contracts weekly or at the end of the contract so miles driven can be recorded." },
  { title: "Deposit", description: "Regular rental deposits are refundable. If the customer chooses Rent-to-Own, the deposit is nonrefundable and the customer begins building credit toward ownership." },
];

export default function Pricing() {
  return (
    <div className="min-h-screen bg-[#f8f4ed] text-[#171614]">
      <Navigation />
      <main>
        <section className="bg-[#151617] px-6 pb-12 pt-36 text-white sm:px-10">
          <div className="mx-auto max-w-7xl">
            <h1 className="font-display text-5xl font-bold tracking-tight sm:text-6xl">Rental rates</h1>
            <p className="mt-4 max-w-2xl text-lg text-gray-200">Daily, three-day and weekly pricing by vehicle class and mileage plan.</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <p className="rounded-lg bg-[#d7ad52] px-4 py-3 text-lg font-bold text-[#171614]">From $29.95/day</p>
              <Link href="/fleet?mode=rent" className="rounded-lg border border-white px-5 py-3 font-semibold text-white">Browse rental vehicles</Link>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-10 sm:py-14">
          <h2 className="font-display text-3xl font-bold tracking-tight">Choose your vehicle class and mileage plan</h2>
          <p className="mt-3 text-sm leading-6 text-gray-600">Rates are listed by class. DreamCarz confirms the class, availability and final rental agreement for your selected vehicle.</p>
          <div className="mt-6 space-y-5">
            {vehicleClasses.map(vehicle => (
              <article key={vehicle.name} className="overflow-hidden rounded-xl border border-[#ded6c9] bg-white">
                <h3 className="bg-[#242321] px-5 py-3 text-lg font-bold text-white">{vehicle.name}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-left text-sm tabular-nums">
                    <thead className="bg-[#f6f1e6] text-[#36322b]"><tr>
                      {["Mileage plan", "Daily rate", "Three-day total", "Weekly total", "Deposit"].map(label => <th key={label} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}
                    </tr></thead>
                    <tbody className="divide-y divide-[#e8e3db]">
                      {mileagePlans.map(plan => {
                        const daily = vehicle.baseCents + plan.supplementCents;
                        return <tr key={plan.name}>
                          <th scope="row" className="px-4 py-4 font-medium">{plan.name}</th>
                          <td className="px-4 py-4 font-bold">{dollars(daily)}</td>
                          <td className="px-4 py-4">{dollars(3 * (daily + 3000))}</td>
                          <td className="px-4 py-4">{dollars(7 * daily)}</td>
                          <td className="px-4 py-4">{dollars(plan.depositCents)}</td>
                        </tr>;
                      })}
                    </tbody>
                  </table>
                </div>
              </article>
            ))}
          </div>
          <section id="rental-rules" className="mt-10 rounded-xl border border-[#ded6c9] bg-white p-6 sm:p-8">
            <h2 className="font-display text-3xl font-bold">Pricing and rental rules</h2>
            <dl className="mt-5 grid gap-6 sm:grid-cols-2">
              {rules.map(rule => <div key={rule.title}><dt className="font-bold">{rule.title}</dt><dd className="mt-1 leading-6 text-gray-600">{rule.description}</dd></div>)}
            </dl>
            <p className="mt-6 border-t border-gray-200 pt-5 text-sm leading-6 text-gray-600">See the rent-to-own program for its vehicle-value down payment and ownership terms.</p>
            <Link href="/rent-to-own" className="mt-3 inline-flex font-semibold text-[#876317] underline underline-offset-4">Explore rent-to-own</Link>
          </section>
        </section>
      </main>
      <Footer />
    </div>
  );
}
