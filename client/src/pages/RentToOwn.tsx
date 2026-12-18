import CreditBuilderCallout from "@/components/CreditBuilderCallout";
import { RentalCreditCallout } from "@/components/RentalCreditCallout";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { CarFront, ClipboardCheck, KeyRound } from "lucide-react";
import { Link } from "wouter";

const steps = [
  { icon: CarFront, title: "Tell us what you need", copy: "Start with your contact details. A DreamCarz team member can discuss where you drive, how you plan to use the car, and which vehicles are available." },
  { icon: ClipboardCheck, title: "Review the offer", copy: "Deposit required. A DreamCarz team member will confirm the final terms. Review the payment schedule, total cost, insurance, mileage and maintenance responsibilities, and the conditions for ownership." },
  { icon: KeyRound, title: "Work toward ownership", copy: "Follow the payment schedule and other terms in your agreement. The agreement explains when you qualify for title transfer and whether any final payment or fees apply." },
];

export default function RentToOwn() {
  return (
    <div className="min-h-screen bg-[#f8f4ed] text-[#171614]">
      <Navigation />
      <main>
        <section className="relative isolate overflow-hidden bg-[#111517] px-6 pb-20 pt-36 text-white sm:px-10 sm:pb-28">
          <img src="/chevrolet-traverse-dusk-garage.jpg" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[72%_center]" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/85 to-black/30" />
          <div className="mx-auto max-w-7xl">
            <h1 className="max-w-2xl font-display text-5xl font-bold leading-[.95] tracking-[-.06em] sm:text-7xl">Rent to own a car for everyday life.</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/85">Whether you drive for rideshare, commute to work, or need a car for family trips and errands, rent-to-own gives you a path to ownership with payment terms you can review before signing.</p>
            <p className="mt-4 font-semibold text-[#e0bb65]">Deposit required. No personal credit check.</p>
            <Link href="/get-started?program=rent-to-own" className="mt-8 inline-flex rounded-lg bg-[#d7ad52] px-6 py-3 font-bold text-[#171512] hover:bg-[#e6c36d]">Apply for a vehicle</Link>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-6 py-16 sm:px-10">
          <RentalCreditCallout className="mb-10" />
          <h2 className="font-display text-4xl font-bold tracking-tight">How rent-to-own works</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, copy }) => (
              <article key={title} className="rounded-xl border border-[#dfd5c7] bg-white p-6">
                <Icon aria-hidden="true" className="text-[#876317]" size={24} />
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-2 leading-relaxed text-[#59544c]">{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="questions" className="border-y border-[#e0d7ca] bg-white px-6 py-14 sm:px-10">
          <div className="mx-auto max-w-4xl">
            <h2 className="font-display text-4xl font-bold tracking-tight">Before you apply</h2>
            <dl className="mt-6 space-y-6">
              <div><dt className="font-bold">Can my rental payments earn DreamCarz credit?</dt><dd className="mt-1 text-[#59544c]">Eligible rental payments may earn up to 50% DreamCarz program credit toward a vehicle you choose when ready to lease. This is the maximum potential credit; actual credit can vary. Your written agreement governs eligibility, qualifying payments, the amount, permitted use, vehicle availability and lease terms.</dd></div>
              <div><dt className="font-bold">Does program credit improve my personal credit score?</dt><dd className="mt-1 text-[#59544c]">DreamCarz program credit is credit toward a vehicle under the program terms. It is not a promise to raise your personal credit score.</dd></div>
              <div><dt className="font-bold">Can I use the car for Uber or Lyft?</dt><dd className="mt-1 text-[#59544c]">Confirm that the agreement and insurance permit rideshare use and that your chosen platform accepts the vehicle and rental arrangement in your market.</dd></div>
              <div><dt className="font-bold">How much will I pay?</dt><dd className="mt-1 text-[#59544c]">Deposit required. A DreamCarz team member will confirm the final terms. Review the recurring payments, total cost to own, and any final payment or fees before signing.</dd></div>
              <div><dt className="font-bold">Is there a credit check?</dt><dd className="mt-1 text-[#59544c]">DreamCarz does not run a personal credit check for rent-to-own.</dd></div>
              <div><dt className="font-bold">What if I want to return the car early?</dt><dd className="mt-1 text-[#59544c]">Review the early-return terms, any charges, and what happens to payments you’ve already made before signing.</dd></div>
            </dl>
            <Link href="/get-started?program=rent-to-own" className="mt-8 inline-flex rounded-lg bg-[#171614] px-6 py-3 font-bold text-white hover:bg-[#34302a]">Apply for a vehicle</Link>
          </div>
        </section>
        <CreditBuilderCallout />
      </main>
      <Footer />
    </div>
  );
}
