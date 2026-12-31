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
            Rental payments
          </p>
          <h2 id="dc-credit-promo-title">
            Where do your
            <br />
            <em>payments go?</em>
          </h2>
          <p>
            Your written agreement explains which payments qualify for
            ownership credits and how you can use them.
          </p>
          <Link href="/credit-builder" className="dc-btn dc-dark">
            Learn about credit reporting <ArrowUpRight size={19} />
          </Link>
        </div>
        <div className="dc-credit-promo-benefits">
          <article>
            <ChartNoAxesCombined aria-hidden />
            <div>
              <h3>Build your DreamCarz TrustScore™</h3>
              <p>
                We use verified, on-time payments to track your payment
                history with DreamCarz.
              </p>
            </div>
          </article>
          <article>
            <KeyRound aria-hidden />
            <div>
              <h3>Work toward ownership</h3>
              <p>
                Ask our team to review your progress and explain how much
                credit you can apply toward a future vehicle.
              </p>
            </div>
          </article>
        </div>
        <p className="dc-credit-notice">
          DreamCarz does not currently report rental payments to credit
          bureaus. Reporting would require your separate consent.
        </p>
      </div>
    </section>
  );
}

