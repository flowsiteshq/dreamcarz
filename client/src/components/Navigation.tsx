import { celebrateStart } from "@/lib/startFireworks";
import { InstallDreamCarz } from "@/components/InstallDreamCarz";
import { ArrowUpRight, Menu, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import "./site-shell.css";

const links = [
  { href: "/concierge", label: "AI Concierge" },
  { href: "/fleet", label: "Vehicles" },
  { href: "/rent-to-own", label: "Rent to Own" },
  { href: "/credit-builder", label: "Credit Builder" },
  { href: "/pricing", label: "Rental Rates" },
  { href: "/appointments", label: "Book a Visit" },
  { href: "/contact", label: "Contact" },
];
export default function Navigation() {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const { isAuthenticated, loading, logout } = useAuth();
  useEffect(() => setOpen(false), [location]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  const account = isAuthenticated ? (
    <>
      <Link href="/dashboard">
        <User size={17} /> My Account
      </Link>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          void logout();
        }}
      >
        Sign Out
      </button>
    </>
  ) : !loading ? (
    <Link href="/login">
      <User size={17} /> Sign in
    </Link>
  ) : null;
  return (
    <header className="dc-nav">
      <div className="dc-nav-inner">
        <Link href="/" aria-label="DreamCarz home" className="dc-brand">
          <img
            src="/manus-storage/logo-light-mark-crop_649262e4.png"
            alt=""
          />
          <strong>DreamCarz</strong>
        </Link>
        <nav aria-label="Primary navigation" className="dc-nav-links">
          {links.map(link => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={location === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="dc-nav-account">{account}</div>
        <Link onClick={celebrateStart} className="dc-apply" href="/get-started?program=rent-to-own">
          Apply now <ArrowUpRight size={17} />
        </Link>
        <button
          type="button"
          className="dc-mobile-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="dc-mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <>
          <button
            className="dc-menu-shade"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <nav
            id="dc-mobile-menu"
            className="dc-mobile-nav"
            aria-label="Mobile navigation"
          >
            {links.map(link => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={location === link.href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link href="/concierge" onClick={() => setOpen(false)}>
              Concierge
            </Link>
            <InstallDreamCarz />
            {account}
          </nav>
        </>
      )}
    </header>
  );
}

