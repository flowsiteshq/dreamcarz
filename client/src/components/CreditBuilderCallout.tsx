import { ArrowUpRight, ChartNoAxesCombined, KeyRound } from "lucide-react";
import { Link } from "wouter";
import "./credit-builder.css";

export default function CreditBuilderCallout() {
  return (
    <section
      className="dc-credit-promo"
      aria-labelledby="dc-credit-promo-title"
    >
      <div className="dc-wrap dc-credit-promo-grid">
        <div>
          <p className="dc-eyebrow">
            DreamCarz Credit Builder™
          </p>
          <h2 id="dc-credit-promo-title">
            Lower your deposit
            <br />
            <em>by $100.</em>
          </h2>
          <p>
            Complete optional enrollment in your rental or rent-to-own
            application before we issue your quote or you request a deposit
            hold. Your rental rate stays the same.
          </p>
          <Link href="/credit-builder" className="dc-btn dc-dark">
            See how to enroll <ArrowUpRight size={19} />
          </Link>
        </div>
        <div className="dc-credit-promo-benefits">
          <article>
            <ChartNoAxesCombined aria-hidden />
            <div>
              <h3>Choose whether to join</h3>
              <p>
                To enroll, enter only the last four digits of your Social
                Security number in the application. You can also skip enrollment
                and continue with the standard deposit.
              </p>
            </div>
          </article>
          <article>
            <KeyRound aria-hidden />
            <div>
              <h3>Work toward ownership</h3>
              <p>
                Eligible DreamCarz credits toward your future vehicle, subject
                to your agreement.
              </p>
            </div>
          </article>
        </div>
        <p className="dc-credit-notice">
          The $100 reduction applies to eligible deposits. Credit bureau
          reporting is inactive and would require your separate consent.
          A credit score increase is not guaranteed.
        </p>
      </div>
    </section>
  );
}

