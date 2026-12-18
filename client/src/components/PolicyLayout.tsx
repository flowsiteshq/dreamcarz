import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { ArrowUpRight } from "lucide-react";
import Navigation from "./Navigation";
import Footer from "./Footer";
import "./policy.css";

const links = [
  ["/privacy-policy", "Privacy Policy"],
  ["/terms", "Terms & Conditions"],
  ["/cookie-policy", "Cookie Policy"],
];

type PolicyProps = {
  title: ReactNode;
  updated: string;
  introduction: string;
  children: ReactNode;
  contactTitle: string;
  contactLabel: string;
  contact: string;
};

export function PolicyLayout({
  title,
  updated,
  introduction,
  children,
  contactTitle,
  contactLabel,
  contact,
}: PolicyProps) {
  const [location] = useLocation();
  return (
    <div className="dc-site dc-policy">
      <Navigation />
      <main>
        <header>
          <div className="dc-wrap">
            <p className="dc-eyebrow">DreamCarz Network</p>
            <h1 className="dc-title">{title}</h1>
            <p>Last updated {updated}</p>
          </div>
        </header>
        <div className="dc-wrap dc-policy-layout">
          <nav aria-label="Legal documents">
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={location === href ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <article>
            <p>{introduction}</p>
            {children}
            <aside>
              <h3>{contactTitle}</h3>
              <a className="dc-btn dc-dark" href={contact}>
                {contactLabel}
                <ArrowUpRight size={16} />
              </a>
            </aside>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function PolicySections({
  sections,
}: {
  sections: { title: string; content: string }[];
}) {
  return sections.map(({ title, content }) => (
    <section key={title}>
      <h2>{title}</h2>
      {content.split("\n\n").map((para, j) => (
        <p key={j} className="whitespace-pre-line">
          {para
            .split("**")
            .map((part, index) =>
              index % 2 ? <strong key={index}>{part}</strong> : part
            )}
        </p>
      ))}
    </section>
  ));
}
