import { Link } from "wouter";
import {
  ArrowDown,
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Users,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import "./partnership.css";

const paths = [
  {
    icon: Car,
    title: "Driver",
    description:
      "Create an account, explore rent-to-own, review vehicle requirements and start a request.",
    href: "/rent-to-own",
    cta: "Explore rent-to-own",
  },
  {
    icon: Users,
    title: "Associate",
    description:
      "Share approved information with drivers and support verified customer activity under the Associate program rules.",
    href: "/login",
    cta: "Create an account",
  },
  {
    icon: Building2,
    title: "Fleet Partner",
    description:
      "Explore the operating standards, disclosures and written agreements that govern fleet participation.",
    href: "/contact",
    cta: "Speak with the team",
  },
];

const stages = [
  [
    "Introduce drivers",
    "Share approved DreamCarz information and explain the options clearly.",
  ],
  [
    "Verify activity",
    "Qualifying customer activity may be recognized under the written program rules.",
  ],
  [
    "Review your access",
    "As you qualify, your access and opportunities can expand under the applicable terms.",
  ],
];

const fleetTerms = [
  {
    icon: FileText,
    title: "Vehicle plan",
    description:
      "Document the vehicle model, ownership or operating approach, and availability process.",
  },
  {
    icon: ShieldCheck,
    title: "Operating standards",
    description:
      "Set expectations for maintenance, insurance, safety, customer care and platform requirements.",
  },
  {
    icon: CheckCircle2,
    title: "Participation terms",
    description:
      "Document roles, responsibilities, disclosures, risk allocations and financial terms in writing.",
  },
  {
    icon: Building2,
    title: "Renewal and exit",
    description:
      "Agree on renewal, exit, reinvestment and other end-of-cycle choices.",
  },
];

export default function Opportunity() {
  return (
    <div className="dc-site dc-partners">
      <Navigation />
      <main>
        <section className="dp-paths">
          <div className="dc-wrap">
            <p className="dc-eyebrow">Drive Network</p>
            <h1 className="dc-title">
              Three ways to join <em>DreamCarz.</em>
            </h1>
            <div className="dp-actions">
              <Link href="/login" className="dc-btn">
                Create an account <ArrowRight size={16} />
              </Link>
              <a href="#paths" className="dp-link">
                View the pathways <ArrowDown size={16} />
              </a>
            </div>
          </div>
          <img
            src="/drives/midnight-fleet.webp"
            alt="Three white vehicles beneath golden New Year’s fireworks over the city skyline"
          />
        </section>
        <section id="paths" className="dc-wrap dp-section">
          <div className="dp-grid">
            {paths.map(({ icon: Icon, title, description, href, cta }) => (
              <article key={title}>
                <div className="dp-symbol">
                  <Icon size={23} aria-hidden />
                </div>
                <h2>{title}</h2>
                <p>{description}</p>
                <Link href={href} className="dp-link">
                  {cta}
                  <ArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </section>
        <section className="dp-frost">
          <div className="dc-wrap dp-section dp-details">
            <div>
              <p className="dc-eyebrow">Associate process</p>
              <h2 className="dp-heading">Help drivers find their next car.</h2>
              <p>
                The official program documents govern recognition,
                qualification, timing and any compensation. Only verified
                customer participation counts toward recognized activity.
                Recruiting alone does not qualify.
              </p>
            </div>
            <ol>
              {stages.map(([title, description], i) => (
                <li key={title}>
                  <span>{i + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section id="fleet-partner" className="dc-wrap dp-section dp-details">
          <div>
            <p className="dc-eyebrow">Fleet Partner process</p>
            <h2 className="dp-heading">Plan your fleet partnership.</h2>
            <p>
              Before you commit, review the vehicle plan, operating standards
              and participation terms, including how to renew or exit the
              agreement.
            </p>
            <Link href="/contact" className="dc-btn dc-dark">
              Talk with the team
              <ArrowRight size={16} />
            </Link>
          </div>
          <ul>
            {fleetTerms.map(({ icon: Icon, title, description }) => (
              <li key={title}>
                <span>
                  <Icon size={18} aria-hidden />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="dc-wrap dp-section dp-close">
          <h2 className="dp-heading">Get started with DreamCarz.</h2>
          <p>
            Membership, Associate and Fleet Partner roles have different
            responsibilities. The applicable agreements and official
            documentation govern final eligibility, participation, compensation,
            vehicle and program terms.
          </p>
          <Link href="/login" className="dc-btn">
            Create your DreamCarz account <ArrowRight size={16} />
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
