import { ArrowUpRight, ChartNoAxesCombined, KeyRound } from "lucide-react";
import { Link } from "wouter";
import "./credit-builder.css";

export default function CreditBuilderCallout() {
  return (
    <section className="dc-credit-promo" aria-labelledby="dc-credit-promo-title">
      <div className="dc-credit-wrap dc-credit-promo-grid">
        <div>
          <p className="dc-credit-status">Coming soon · Dream Carz Credit Builder™</p>
          <h2 id="dc-credit-promo-title">Drive today. Build credit.<br /><em>Own tomorrow.™</em></h2>
          <p>Your past doesn’t have to define your future. Discover our planned program for building personal credit history through qualifying accounts while working toward your next vehicle.</p>
          <Link href="/credit-builder" className="dc-credit-cta">Join the priority list <ArrowUpRight size={19} /></Link>
        </div>
        <div className="dc-credit-promo-benefits">
          <article><ChartNoAxesCombined aria-hidden /><div><h3>Build your credit</h3><p>Personal credit history through eligible account reporting, once available.</p></div></article>
          <article><KeyRound aria-hidden /><div><h3>Build your ownership</h3><p>Eligible DreamCarz credits toward your future vehicle, subject to your agreement.</p></div></article>
        </div>
        <p className="dc-credit-notice">Coming soon. Pricing, eligibility, credit bureau participation and program benefits are subject to final confirmation. Credit score improvements are not guaranteed. DreamCarz ownership credits are separate from personal credit bureau reporting.</p>
      </div>
    </section>
  );
}
