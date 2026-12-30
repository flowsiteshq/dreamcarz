import { celebrateStart } from "@/lib/startFireworks";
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
  const contact = trpc.supportRequests.contact.useMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (contact.isPending) return;
    setError("");
    if (!consent) {
      setError("Please confirm that we may contact you about the program.");
      return;
    }
    try {
      const result = await contact.mutateAsync({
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
                DreamCarz Credit Builder™
              </p>
              <h1 className="dc-title">
                Lower your deposit <em>by $100.</em>
              </h1>
              <p>
                Choose Credit Builder in your rental or rent-to-own application.
                Complete enrollment before we issue your quote or you request
                a deposit hold to reduce your eligible deposit by $100.
                Your rental rate stays the same.
              </p>
              <p>
                Only drivers who join need to enter the last four digits of
                their Social Security number. You can skip this step and
                continue with the standard deposit.
              </p>
              <p className="dc-credit-disclosure">
                <strong>Credit bureau reporting is inactive.</strong> DreamCarz
                would ask for your separate consent before reporting any
                payments. A credit score increase is not guaranteed.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link onClick={celebrateStart} href="/dashboard/rental-setup" className="dc-btn dc-dark">
                  Apply for a rental <ArrowRight size={17} aria-hidden />
                </Link>
                <Link onClick={celebrateStart} href="/dashboard/rent-to-own-application" className="dc-btn dc-outline">
                  Apply for rent-to-own <ArrowRight size={17} aria-hidden />
                </Link>
              </div>
              <a className="dc-credit-skip" href="#request-details">
                Request details <ArrowDown size={17} aria-hidden />
              </a>
              <img
                src="/drives/midnight-keys.webp"
                width={1122}
                height={1402}
                alt="A smiling driver holding up her keys in front of a white SUV"
              />
            </div>
            <div className="dc-credit-form" id="request-details">
              <h2>Request details</h2>
              <p>
                Use this form to ask our team about the program. Please leave
                out all Social Security number digits.
              </p>
              {reference ? (
                <div role="status">
                  <CheckCircle2 size={25} className="mb-2 text-green-700" />
                  <strong>We received your request.</strong>
                  <p>
                    Our team can contact you with details. To enroll, choose
                    Credit Builder in your application.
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
                      details. See the{" "}
                      <Link href="/privacy-policy">Privacy Policy</Link>.
                    </span>
                  </label>
                  {error && <p role="alert">{error}</p>}
                  <button
                    type="submit"
                    className="dc-btn dc-credit-cta"
                    disabled={contact.isPending}
                  >
                    {contact.isPending ? "Sending…" : "Request details"}{" "}
                    <ArrowRight size={18} />
                  </button>
                  <p className="text-xs text-gray-500">
                    Requesting details does not enroll you, reduce your
                    deposit or authorize credit reporting.
                  </p>
                </form>
              )}
            </div>
          </div>
        </section>
        <section className="dc-wrap dc-credit-details">
          <h2>
            What changes <em>when you join?</em>
          </h2>
          <div className="dc-credit-details-grid">
            <article>
              <ChartNoAxesCombined aria-hidden />
              <h3>Your deposit</h3>
              <p>
                For example, an eligible $300 deposit drops to $200.
                Existing quotes and previously requested holds stay unchanged.
              </p>
            </article>
            <article>
              <KeyRound aria-hidden />
              <h3>Vehicle ownership</h3>
              <p>
                Build a payment history with DreamCarz and earn eligible credits
                toward a future vehicle under your written agreement. Our{" "}
                <Link href="/rent-to-own">rent-to-own program</Link> lets
                eligible drivers apply without a credit check.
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

