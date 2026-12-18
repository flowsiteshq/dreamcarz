import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import {
  ArrowRight,
  BookOpenCheck,
  Car,
  ClipboardList,
  KeyRound,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "wouter";
import "./partnership.css";

const features = [
  {
    icon: Users,
    title: "Customer introductions",
    desc: "Authorized Associates can share a referral link and follow up with people who have agreed to be contacted.",
  },
  {
    icon: ClipboardList,
    title: "Activity records",
    desc: "See referrals and program activity in your private workspace. These records do not estimate compensation.",
  },
  {
    icon: BookOpenCheck,
    title: "Training",
    desc: "Find approved training materials in your Associate workspace once you have access.",
  },
  {
    icon: ShieldCheck,
    title: "Program review",
    desc: "DreamCarz checks your role and confirms which tools you can use before granting private access.",
  },
  {
    icon: KeyRound,
    title: "Role changes",
    desc: "DreamCarz reviews any changes to your access or responsibilities under the applicable program terms.",
  },
  {
    icon: Car,
    title: "Vehicle operations",
    desc: "Approved Fleet Partners and operations staff use separate tools for vehicles and transactions.",
  },
];

export default function Agent() {
  return (
    <div className="dc-site dc-partners">
      <Navigation />
      <main>
        <section className="dp-portrait">
          <div className="dc-wrap">
            <div className="dp-intro">
              <p className="dc-eyebrow">Agent opportunity</p>
              <h1 className="dc-title">
                Introduce drivers <em>to DreamCarz.</em>
              </h1>
              <p>
                Help drivers explore their options as a DreamCarz Associate.
                Learn how referrals work, which tools you can use and how we
                review your application.
              </p>
              <Link href="/contact" className="dc-btn">
                Ask about Associate access <ArrowRight size={17} />
              </Link>
            </div>
            <img
              src="/drives/holiday-keys.webp"
              alt="A driver holding her keys beside a white SUV with a holiday bow"
            />
          </div>
        </section>
        <section className="dc-wrap dp-section">
          <h2 className="dp-heading">The Associate program</h2>
          <div className="dp-grid">
            {features.map(({ icon: Icon, title, desc }) => (
              <article key={title}>
                <div className="dp-symbol">
                  <Icon size={23} aria-hidden />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
          <p className="dp-note">
            DreamCarz confirms role access, program terms and any recorded
            compensation arrangements directly with you.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
