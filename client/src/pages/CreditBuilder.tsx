import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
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
    if (!consent) { setError("Please confirm that we may contact you about the program."); return; }
    try {
      const result = await join.mutateAsync({
        name, email, phone, message: "Please add me to the Dream Carz Credit Builder priority list.",
        topic: "credit_builder_priority", consentToContact: true,
      });
      if (result.success) { setReference(result.reference); setName(""); setEmail(""); setPhone(""); }
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not save your request. Please try again.");
    }
  }

  return (
    <div className="dc-credit-page">
      <Navigation />
      <main>
        <section className="dc-credit-hero">
          <div className="dc-credit-wrap dc-credit-hero-grid">
            <div className="dc-credit-hero-copy">
              <p className="dc-credit-status">Coming soon · Dream Carz Credit Builder™</p>
              <h1>Your past doesn't have to define your future.</h1>
              <p><strong>Drive Today. Build Credit. Own Tomorrow.™</strong></p>
              <p>Bad credit? No credit? Starting over? Discover the planned Dream Carz Credit Builder program, designed to help you build personal credit history through qualifying accounts while working toward your transportation and vehicle ownership goals.</p>
              <img src="/dreamcarz-editorial/everyday-suv.webp" alt="A driver stepping toward her vehicle" />
              <p className="!text-sm">Credit reporting is not available yet. Pricing, eligibility, credit bureau participation and program benefits are subject to final confirmation. Credit score improvements are not guaranteed.</p>
            </div>
            <div className="dc-credit-form" id="priority-list">
              <h2>Join the priority list</h2>
              <p>Be among the first to hear about Dream Carz Credit Builder when details are confirmed. No payment or credit check is required to register interest.</p>
              {reference ? <div role="status"><CheckCircle2 size={25} className="mb-2 text-green-700" /><strong>You're on the priority list.</strong><p>We have recorded your interest. Our team can contact you with program updates.</p><p>Reference: {reference}</p><Link href="/fleet" className="mt-4 inline-block font-semibold">Explore vehicles</Link></div> :
              <form onSubmit={submit}>
                <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)} /></label>
                <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} /></label>
                <label>Phone (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={35} value={phone} onChange={e=>setPhone(e.target.value)} /></label>
                <label className="dc-credit-consent"><input required type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} /><span>I agree that DreamCarz may contact me about Credit Builder and program availability. See the <Link href="/privacy-policy">Privacy Policy</Link>.</span></label>
                {error && <p role="alert">{error}</p>}
                <button type="submit" className="dc-credit-cta" disabled={join.isPending}>{join.isPending ? "Joining…" : "Join the priority list"} <ArrowRight size={18} /></button>
                <p className="text-xs text-gray-500">Registering interest is free and does not enroll you in a financial product or authorize credit reporting. No sensitive financial or identification information is required.</p>
              </form>}
            </div>
          </div>
        </section>
        <section className="dc-credit-wrap dc-credit-details">
          <h2>One journey. Two powerful opportunities.</h2>
          <div className="dc-credit-details-grid">
            <article><h3>Build your credit.</h3><p>Our planned program would help customers establish a personal credit history through qualifying credit-reporting accounts and track their payment progress once reporting becomes available.</p></article>
            <article><h3>Build your ownership.</h3><p>Work toward your next vehicle by establishing a payment history with DreamCarz and earning eligible DreamCarz credits toward a future vehicle, subject to your written agreement. Access transportation without relying on a traditional credit score, subject to eligibility.</p></article>
          </div>
          <h2 className="mt-12">Dream big. Drive smart. Build your future.</h2>
          <p className="mt-3">More than a car. A fresh start. Explore our current <Link href="/rent-to-own" className="font-semibold underline">rent-to-own program</Link> while we prepare Credit Builder.</p>
          <p className="dc-credit-final">Coming soon. Pricing, eligibility, credit bureau participation and program benefits are subject to final confirmation. Credit score improvements are not guaranteed. DreamCarz ownership credits are separate from personal credit bureau reporting.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
