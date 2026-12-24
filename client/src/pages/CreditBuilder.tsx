import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowDown,
  ChartNoAxesCombined,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { trpc } from "@/lib/trpc";
import "@/components/credit-builder.css";

export default function CreditBuilder() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const join = trpc.supportRequests.contact.useMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (join.isPending) return;
    setError("");
    if (!consent) {
      setError("Please confirm that we may contact you about the program.");
      return;
    }
    try {
      const result = await join.mutateAsync({
        name,
        email,
        phone,
        message:
          "Please contact me about Credit Builder eligibility.",
        topic: "credit_builder_priority",
        consentToContact: true,
      });
      if (result.success) {
        setReference(result.reference);
        setName("");
        setEmail("");
        setPhone("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We could not save your request. Please try again."
      );
    }
  }

  return (
    <div className="dc-site dc-credit-page">
      <Navigation />
      <main>
        <section className="dc-credit-hero">
          <div className="dc-wrap dc-credit-hero-grid">
            <div className="dc-credit-hero-copy">
              <p className="dc-eyebrow">
                Dream Carz Credit Builder™
              </p>
              <h1 className="dc-title">
                Your past doesn't have to <em>define your future.</em>
              </h1>
              <p>
                Our Credit Builder program aims to help you build
                personal credit history through qualifying accounts as you work
                toward owning a vehicle.
              </p>
              <a className="dc-credit-skip" href="#priority-list">
                Request details <ArrowDown size={17} aria-hidden />
              </a>
              <img
                src="/drives/holiday-keys.webp"
                width={1150}
                height={1150}
                alt="A smiling driver holding her keys beside a white SUV with a red bow"
              />
              <p className="dc-credit-disclosure">
                <strong>Credit bureau reporting is pending approval. No payments are currently submitted to credit bureaus through DreamCarz.</strong> This form does not enroll you in reporting. Pricing,
                eligibility, credit bureau participation and program benefits
                are subject to final confirmation. Credit score improvements are
                not guaranteed.
              </p>
            </div>
            <div className="dc-credit-form" id="priority-list">
              <h2>Request details</h2>
              <p>
                Ask about qualifying accounts, terms and reporting. No payment or credit check is required to
                register interest.
              </p>
              {reference ? (
                <div role="status">
                  <CheckCircle2 size={25} className="mb-2 text-green-700" />
                  <strong>We received your request.</strong>
                  <p>
                    We have recorded your interest. Our team can contact you
                    with program updates.
                  </p>
                  <p>Reference: {reference}</p>
                  <Link
                    href="/fleet"
                    className="mt-4 inline-block font-semibold"
                  >
                    Explore vehicles
                  </Link>
                </div>
              ) : (
                <form onSubmit={submit}>
                  <label>
                    Full name
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={120}
                      value={name}
                      onChange={e => setName(e.target.value)}
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />
                  </label>
                  <label>
                    Phone (optional)
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={35}
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                    />
                  </label>
                  <label className="dc-credit-consent">
                    <input
                      required
                      type="checkbox"
                      checked={consent}
                      onChange={e => setConsent(e.target.checked)}
                    />
                    <span>
                      I agree that DreamCarz may contact me about Credit Builder
                      and program availability. See the{" "}
                      <Link href="/privacy-policy">Privacy Policy</Link>.
                    </span>
                  </label>
                  {error && <p role="alert">{error}</p>}
                  <button
                    type="submit"
                    className="dc-btn dc-credit-cta"
                    disabled={join.isPending}
                  >
                    {join.isPending ? "Sending…" : "Request details"}{" "}
                    <ArrowRight size={18} />
                  </button>
                  <p className="text-xs text-gray-500">
                    Registering interest is free and does not enroll you in a
                    financial product or authorize credit reporting. No
                    sensitive financial or identification information is
                    required.
                  </p>
                </form>
              )}
            </div>
          </div>
        </section>
        <section className="dc-wrap dc-credit-details"><Link className="dc-btn dc-dark" href="/concierge?ask=How can I build personal credit?">Ask our AI Concierge</Link>
          <h2>
            Drive today. Build credit. <em>Own tomorrow.™</em>
          </h2>
          <div className="dc-credit-details-grid">
            <article>
              <ChartNoAxesCombined aria-hidden />
              <h3>Personal credit</h3>
              <p>
                Qualifying reported payments may help
                you establish a personal credit history through qualifying
                accounts and track your payment progress.
              </p>
            </article>
            <article>
              <KeyRound aria-hidden />
              <h3>Vehicle ownership</h3>
              <p>
                Build a payment history with DreamCarz and earn eligible credits
                toward a future vehicle under your written agreement. Our{" "}
                <Link href="/rent-to-own">rent-to-own program</Link> lets
                eligible drivers apply without a hard credit check.
              </p>
            </article>
          </div>
          <p className="dc-credit-final">
            DreamCarz ownership credits are separate from personal credit bureau
            reporting.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}

