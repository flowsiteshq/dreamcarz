import { celebrateStart } from "@/lib/startFireworks";
import { RTO_APPLICATION_POLICY } from "@shared/rentalOnboarding";
import CreditBuilderCallout from "@/components/CreditBuilderCallout";
import { RentalCreditCallout } from "@/components/RentalCreditCallout";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CarFront,
  Check,
  ClipboardCheck,
  KeyRound,
  Plus,
} from "lucide-react";
import { Link } from "wouter";
import "./plans.css";

const steps = [
  {
    icon: CarFront,
    title: "Tell us what you need",
    copy: "Start with your contact details. Our team will ask where you drive and how you plan to use the car so we can check which vehicles are available.",
  },
  {
    icon: ClipboardCheck,
    title: "Review the offer",
    copy: "We’ll confirm your deposit, payment schedule, total cost and ownership terms. Review your insurance, mileage and maintenance responsibilities before signing.",
  },
  {
    icon: KeyRound,
    title: "Work toward ownership",
    copy: "Follow your agreement’s payment schedule and other terms. It explains when you qualify for title transfer and whether a final payment or fees apply.",
  },
];

const questions = [
  {
    question: "Can my rental payments earn DreamCarz credit?",
    answer:
      "Eligible rental payments may earn up to 50% DreamCarz program credit toward a vehicle you choose when ready to lease. This is the maximum potential credit. Your actual credit may vary. Your written agreement governs eligibility, qualifying payments, the amount, permitted use, vehicle availability and lease terms.",
  },
  {
    question: "Does program credit improve my personal credit score?",
    answer:
      "DreamCarz program credit applies toward a vehicle under your program terms. It does not guarantee an improvement in your personal credit score.",
  },
  {
    question: "Can I use the car for Uber or Lyft?",
    answer:
      "Confirm that your agreement and insurance permit rideshare use and that your chosen platform accepts the vehicle and rental arrangement in your market.",
  },
  {
    question: "How much will I pay?",
    answer:
      "Deposit required. A DreamCarz team member will confirm the final terms. Review the recurring payments, total cost to own, and any final payment or fees before signing.",
  },
  {
    question: "Do I need a credit check to apply?",
    answer: RTO_APPLICATION_POLICY + " We verify your identity, driver’s license and insurance. A deposit is required, and our team reviews each application.",
  },
  {
    question: "What if I want to return the car early?",
    answer:
      "Before you sign, review the early-return terms, any charges, and what happens to payments you’ve already made.",
  },
];

export default function RentToOwn() {
  return (
    <div className="dc-site dc-plans">
      <Navigation />
      <main>
        <section className="dc-plan-hero dc-plan-ownership">
          <img src="/drives/midnight-drive.webp" alt="" fetchPriority="high" />
          <div className="dc-wrap">
            <h1 className="dc-title">
              Rent to own <em>for everyday life.</em>
            </h1>
            <p>
              Whether you drive for rideshare, commute to work or take the
              family on road trips, rent-to-own gives you a path to ownership
              with payment terms you can review before signing.
            </p>
            <ul>
              <li>
                <Check aria-hidden />
                No credit check to apply
              </li>
              <li>
                <Check aria-hidden />
                Deposit required
              </li>
            </ul>
            <div className="dc-plan-links">
              <Link onClick={celebrateStart} href="/get-started?program=rent-to-own" className="dc-btn">
                Apply for a vehicle <ArrowRight size={18} aria-hidden />
              </Link>
              <Link href="/fleet?mode=rent-to-own" className="dc-plan-link">
                Explore vehicles <ArrowUpRight size={17} aria-hidden />
              </Link>
            </div>
          </div>
        </section>
        <div className="dc-wrap">
          <section className="dc-plan-steps">
            <h2>How rent-to-own works</h2>
            <ol>
              {steps.map(({ icon: Icon, title, copy }, i) => (
                <li key={title}>
                  <div>
                    <Icon aria-hidden size={25} />
                    <span>Step {i + 1}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </li>
              ))}
            </ol>
          </section>
          <RentalCreditCallout />
          <section id="questions" className="dc-plan-info">
            <div>
              <h2>Before you apply</h2>
              <Link
                onClick={celebrateStart} href="/get-started?program=rent-to-own"
                className="dc-btn dc-dark"
              >
                Apply for a vehicle <ArrowRight aria-hidden size={18} />
              </Link>
            </div>
            <div>
              {questions.map(({ question, answer }) => (
                <details key={question}>
                  <summary>
                    {question} <Plus aria-hidden size={21} />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
        <a className="dc-btn dc-dark" href="/concierge?ask=How does Rent-to-Own work?">Ask our AI Concierge</a>
        <CreditBuilderCallout />
      </main>
      <Footer />
    </div>
  );
}

