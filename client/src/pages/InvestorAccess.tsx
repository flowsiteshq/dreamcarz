import HoustonInvestorMap from "@/components/HoustonInvestorMap";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import "./partnership.css";

export default function InvestorAccess() {
  return (
    <div className="dc-site dc-partners">
      <Navigation />
      <main className="dp-market">
        <section className="dp-frost">
          <div className="dc-wrap dp-section dp-details">
            <div>
              <p className="dc-eyebrow">DreamCarz Investor Access</p>
              <h1 className="dc-title">
                Your private <em>workspace.</em>
              </h1>
              <p>
                Sign in or create an account. A DreamCarz administrator can then
                grant the Investor role. Investor accounts are isolated from
                operational, customer and payment records.
              </p>
              <div className="dp-actions">
                <Link href="/login?next=/investor" className="dc-btn">
                  Investor sign in <ArrowRight size={16} />
                </Link>
                <Link
                  href="/login?next=/investor"
                  className="dc-btn dc-outline"
                >
                  Create investor account
                </Link>
              </div>
            </div>
            <aside>
              <LockKeyhole size={25} aria-hidden />
              <h2>Inside the workspace</h2>
              <ul>
                <li>
                  <ShieldCheck size={18} aria-hidden />
                  View opportunity information once approved.
                </li>
                <li>
                  <ShieldCheck size={18} aria-hidden />
                  Plan a potential contribution and see its mathematical
                  percentage of the stated target raise.
                </li>
                <li>
                  <ShieldCheck size={18} aria-hidden />
                  Review published reports after authorized release.
                </li>
              </ul>
              <p className="dp-note">
                This page does not accept money, issue equity or promise a
                return. Any actual offering requires separately approved legal,
                compliance, accounting and payment processes.
              </p>
            </aside>
          </div>
        </section>
        <div className="dc-wrap dp-section">
          <HoustonInvestorMap />
        </div>
      </main>
      <Footer />
    </div>
  );
}
