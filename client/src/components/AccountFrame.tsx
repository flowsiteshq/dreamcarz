import { Bell, LogOut, Menu, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import "./account.css";

export function AccountBrand() {
  return (
    <Link href="/" className="dc-account-brand" aria-label="DreamCarz home">
      <img src="/manus-storage/logo-dark-mark-crop_f052e278.png" alt="" />
      DreamCarz
    </Link>
  );
}

type FrameProps = {
  title: string;
  section: string;
  name: string;
  status: string;
  admin?: boolean;
  unread?: number;
  toolbar?: ReactNode;
  navigation: ReactNode;
  children: ReactNode;
  onLogout: () => void;
};

/** The navigation and content are provided by the role-specific route. */
export default function AccountFrame({
  title,
  section,
  name,
  status,
  admin = false,
  unread = 0,
  toolbar,
  navigation,
  children,
  onLogout,
}: FrameProps) {
  const [open, setOpen] = useState(false);
  const sidebar = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const context = admin ? "administrator" : "account";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    setOpen(false);
    const current = sidebar.current?.querySelector('[aria-current="page"]');
    current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [section]);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width:1024px)");
    const dismiss = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    desktop.addEventListener("change", dismiss);
    document.addEventListener("keydown", onKey);
    close.current?.focus();
    sidebar.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", behavior: "instant" });
    return () => {
      document.body.style.overflow = previous;
      desktop.removeEventListener("change", dismiss);
      document.removeEventListener("keydown", onKey);
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div className="dc-account dc-account-frame">
      {open && (
        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className="dc-account-shade"
        />
      )}
      <aside
        className="dc-account-sidebar"
        data-open={open}
        id="account-navigation"
        ref={sidebar}
      >
        <div className="dc-account-mast">
          <AccountBrand />
          <button
            type="button"
            ref={close}
            onClick={() => setOpen(false)}
            className="dc-account-toggle"
            aria-label={`Close ${context} navigation`}
          >
            <X size={20} />
          </button>
        </div>
        <nav
          aria-label={admin ? "Administrator" : "My account"}
          onClick={event => {
            if ((event.target as Element).closest("button,a")) setOpen(false);
          }}
        >
          {navigation}
        </nav>
        <div className="dc-account-profile">
          <Link
            className="dc-account-profile-link"
            href={admin ? "/dashboard" : "/dashboard/settings"}
            title={admin ? "My account" : "Settings"}
          >
            <span className="dc-account-avatar">{initials}</span>
            <span>
              <strong>{name}</strong>
              <small>{status}</small>
            </span>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <div className="dc-account-body" inert={open}>
        <header className="dc-account-bar">
          <button
            type="button"
            className="dc-account-toggle"
            aria-label={`Open ${context} navigation`}
            aria-controls="account-navigation"
            aria-expanded={open}
            ref={trigger}
            onClick={() => setOpen(true)}
          >
            <Menu size={22} />
          </button>
          <h1>{title}</h1>
          {toolbar}
          <Link
            href="/dashboard/notifications"
            className="dc-account-bell"
            aria-label={
              unread ? `Notifications, ${unread} unread` : "Notifications"
            }
          >
            <Bell size={18} aria-hidden />
            {unread > 0 && <span aria-hidden />}
          </Link>
        </header>
        {children}
      </div>
    </div>
  );
}
