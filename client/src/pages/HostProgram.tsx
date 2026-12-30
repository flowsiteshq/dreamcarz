import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import {
  ArrowRight,
  Car,
  ClipboardCheck,
  FileCheck2,
  Users,
} from "lucide-react";
import { Link } from "wouter";
import "./partnership.css";

const steps = [
  {
    icon: Car,
    title: "Vehicle review",
    desc: "Submit a vehicle for DreamCarz to review. We’ll check that it fits the fleet and is ready for service.",
  },
  {
    icon: FileCheck2,
    title: "Partner terms",
    desc: "Review the written agreement for commercial terms, payment timing and any partner compensation.",
  },
  {
    icon: ClipboardCheck,
    title: "Vehicle assignment",
    desc: "After approval, coordinate inspections, maintenance requests, incident reports and vehicle handoffs with our team.",
  },
  {
    icon: Users,
    title: "Portal access",
    desc: "Your Fleet Partner workspace gives you access to operations and records for your assigned vehicles only.",
  },
];

export default function HostProgram() {
  return (
    <div className="dc-site dc-partners">
      <Navigation />
      <main>
        <section className="dp-panorama">
          <img
            src="/drives/midnight-drive.webp"
            alt="A white Chevrolet Traverse passing the city skyline beneath golden fireworks"
          />
          <div className="dc-wrap">
            <div className="dp-intro">
              <p className="dc-eyebrow">Host program</p>
              <h1 className="dc-title">
                Bring your vehicle <em>to our fleet.</em>
              </h1>
              <p>
                DreamCarz reviews your vehicle, its readiness for service and
                your partnership terms before assigning a vehicle or opening
                your workspace.
              </p>
              <Link href="/contact" className="dc-btn">
                Start a partner review <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
        <section className="dc-wrap dp-section">
          <h2 className="dp-heading">How hosting works</h2>
          <ol className="dp-grid dp-four">
            {steps.map(({ icon: Icon, title, desc }, i) => (
              <li key={title}>
                <div className="dp-symbol">
                  <Icon size={23} aria-hidden />
                  <span>0{i + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </div>
  );
}
