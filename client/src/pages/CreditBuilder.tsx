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
        message: "Please contact me about DreamCarz credit reporting updates.",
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
                Do rental payments <em>build credit?</em>
              </h1>
              <p>
                DreamCarz does not currently report rental payments to credit
                bureaus. On-time payments can help build your DreamCarz
                TrustScore™, which our team uses when reviewing your account.
              </p>
              <p>
                You can apply for a rental or rent-to-own vehicle below.
                Our team will confirm your deposit and payment terms before you sign.
              </p>
              <p className="dc-credit-disclosure">
                <strong>Credit Builder enrollment is closed.</strong> If reporting
                becomes available, we’ll ask for your separate consent before
                reporting any payments.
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
                Ask our team about credit reporting updates. We only need your
                name and email address.
              </p>
              {reference ? (
                <div role="status">
                  <CheckCircle2 size={25} className="mb-2 text-green-700" />
                  <strong>We received your request.</strong>
                  <p>
                    Our team can contact you with credit reporting updates.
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
                    Your request only gives us permission to contact you.
                    It does not authorize a credit check or credit reporting.
                  </p>
                </form>
              )}
            </div>
          </div>
        </section>
        <section className="dc-wrap dc-credit-details">
          <h2>
            How DreamCarz <em>uses your payment history</em>
          </h2>
          <div className="dc-credit-details-grid">
            <article>
              <ChartNoAxesCombined aria-hidden />
              <h3>Your DreamCarz TrustScore™</h3>
              <p>
                We use your verified payment history to review your progress
                toward ownership. Your TrustScore is separate from your
                personal credit score.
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

