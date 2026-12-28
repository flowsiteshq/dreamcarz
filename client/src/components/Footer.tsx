import { Phone } from "lucide-react";
import { Link } from "wouter";
import "./site-shell.css";
const groups = [
  {
    title: "For drivers",
    links: [
      ["/fleet", "Explore vehicles"],
      ["/rent-to-own", "Rent to Own"],
      ["/credit-builder", "Credit Builder · Coming soon"],
      ["/pricing", "Rental rates"],
      ["/concierge", "Ask the concierge"],
      ["/faq", "FAQs"],
      ["/contact", "Contact us"],
    ],
  },
  {
    title: "Partner with us",
    links: [
      ["/host", "Host program"],
      ["/agent", "Agent opportunity"],
      ["/opportunity", "Drive Network"],
      ["/dealer-marketing", "Dealer marketing"],
    ],
  },
];
export default function Footer() {
  return (
    <footer className="dc-footer">
      <div className="dc-footer-grid">
        <div>
          <Link href="/" className="dc-brand">
            <img
              src="/manus-storage/logo-light-mark-crop_649262e4.png"
              alt=""
            />
            <strong>DreamCarz</strong>
          </Link>
          <p>
            Vehicle rentals and rent-to-own in Lanham, Maryland and Houston,
            Texas.
          </p>
          <a className="inline-flex items-center gap-2" href="tel:+13017722500">
            <Phone size={15} /> (301) 772-2500
          </a>
        </div>
        {groups.map(group => (
          <div key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.links.map(([href, label]) => (
                <li key={href}>
                  {href === "/dealer-marketing" ? (
                    <a href="/dealer-marketing.html">{label}</a>
                  ) : (
                    <Link href={href}>{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h3>Visit us in Lanham</h3>
          <p>
            <a
              href="https://maps.google.com/?q=4500+Forbes+Blvd+Lanham+MD+20706"
              target="_blank"
              rel="noopener noreferrer"
            >
              4500 Forbes Blvd, Lanham MD 20706 ↗
            </a>
          </p>
          <p className="mt-4">
            Mon – Fri &nbsp; 9 am – 6 pm
            <br />
            Saturday &nbsp; 9 am – 3 pm
            <br />
            Sunday &nbsp; Closed
          </p>
          <Link
            className="mt-4 inline-block font-semibold dc-footer-visit"
            href="/appointments"
          >
            Book a visit ↗
          </Link>
        </div>
      </div>
      <div className="dc-footer-bottom">
        <p>
          © {new Date().getFullYear()} DreamCarz Network. All rights reserved.
        </p>
        <div>
          <Link href="/privacy-policy">Privacy policy</Link>
          <Link href="/terms">Terms &amp; conditions</Link>
          <Link href="/cookie-policy">Cookie policy</Link>
          <Link href="/admin">Admin</Link>
        </div>
      </div>
    <div style={{textAlign:"center",fontSize:"0.8125rem",padding:"12px 16px",color:"#cbd5e1"}}><a href="https://flow-sites.com/free-website-offer" target="_blank" rel="noopener noreferrer" style={{color:"inherit",textDecoration:"underline"}}>Created by FlowSites</a></div></footer>
  );
}
