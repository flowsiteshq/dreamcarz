import AccessFrame from "@/components/AccessFrame";
import "./partnership.css";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { openAssociateHostedCheckout } from "@/lib/associateCheckout";
import { CheckCircle2, ChevronRight, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

function queryValue(key: string) {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(key);
}

export default function AssociateEnroll() {
  const { isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [authorizeRecurring, setAuthorizeRecurring] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const completionStarted = useRef(false);
  const status = trpc.associateEnrollment.status.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const startCheckout = trpc.associateEnrollment.startCheckout.useMutation();
  const completeCheckout = trpc.associateEnrollment.completeCheckout.useMutation({ onSuccess: () => void status.refetch() });
  const reference = queryValue("reference");
  const transactionId = queryValue("transactionId");
  const canceled = queryValue("canceled") === "1";

  useEffect(() => {
    if (!isAuthenticated || !reference || !transactionId || completionStarted.current) return;
    completionStarted.current = true;
    completeCheckout.mutate({ reference, transactionId });
  }, [completeCheckout, isAuthenticated, reference, transactionId]);

  const beginCheckout = async () => {
    if (!authorizeRecurring) return;
    setCheckoutError(null);
    try {
      const result = await startCheckout.mutateAsync({ authorizeRecurring: true });
      if (result.alreadyActive) {
        setLocation("/associates");
        return;
      }
      await openAssociateHostedCheckout(result.checkout);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Secure checkout could not be opened. Please try again or contact DreamCarz support.");
    }
  };

  if (loading || (isAuthenticated && status.isLoading)) return <LoadingState />;
  if (!isAuthenticated)
    return (
      <AccessFrame
        image="/drives/holiday-keys.webp"
        title={
          <>
            Become an <em>Associate.</em>
          </>
        }
        description="Sign in or create your account before starting the secure Associate enrollment payment."
      >
        <Link href="/login?next=/associate-enroll" className="dc-btn">
          Continue to sign in <ChevronRight size={16} />
        </Link>
      </AccessFrame>
    );

  const enrollment = status.data?.enrollment;
  if (enrollment?.status === "active")
    return (
      <AccessFrame
        image="/drives/winter-welcome.webp"
        title={
          <>
            Welcome to <em>DreamCarz Leverage.</em>
          </>
        }
        description="Your enrollment and monthly subscription were verified by the payment provider. Your next billing date is shown in your protected account record."
      >
        <p className="dc-eyebrow mb-6 flex items-center gap-2">
          <CheckCircle2 size={18} /> Associate access active
        </p>
        <button type="button" onClick={() => setLocation("/associates")} className="dc-btn">
          Open Associate portal <ChevronRight size={16} />
        </button>
      </AccessFrame>
    );

  return (
    <div className="dc-site dp-work dp-enroll">
      <header className="border-b border-[var(--line)] bg-white">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5">
          <Brand />
          <Link href="/associates" className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
            Associate portal
          </Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-8 px-5 py-12 lg:grid-cols-[1.05fr_.95fr] lg:py-20">
        <section>
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--accent)]">DreamCarz Leverage</p>
          <h1 className="dc-title mt-5">
            Become an <em>Associate.</em>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-[var(--muted)]">
            Associate enrollment is a paid business-access path. It does not promise earnings, rank, commissions, vehicle access, membership benefits, or
            payment approval.
          </p>
          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            <Benefit icon={CreditCard} title="Provider-hosted payment" copy="Card details are entered only with CoCard." />
            <Benefit icon={ShieldCheck} title="Account-owned access" copy="Access starts after payment verification." />
          </div>
        </section>
        <section className="border border-[var(--line)] bg-white p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">Associate enrollment</p>
          <div className="mt-7 border-y border-[var(--line)] py-6">
            <div className="flex flex-wrap gap-3 items-end justify-between">
              <div>
                <p className="text-sm text-[var(--muted)]">Enrollment today</p>
                <p className="mt-1 text-4xl font-bold">{money(14_900)}</p>
              </div>
              <p className="text-right text-xs leading-5 text-[var(--muted)]">
                Then {money(4_900)} monthly
                <br />
                until cancelled
              </p>
            </div>
          </div>
          {canceled ? (
            <p className="mt-5 border border-amber-400/30 bg-amber-400/10 p-3 text-xs leading-5 text-amber-900">
              Checkout was canceled. No Associate access was activated.
            </p>
          ) : null}
          {completeCheckout.isPending ? (
            <div className="mt-6 flex items-center gap-3 border border-[var(--line)] p-4 text-sm text-[var(--muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" /> Verifying your hosted enrollment payment…
            </div>
          ) : null}
          {completeCheckout.error ? (
            <p className="mt-5 border border-red-400/30 bg-red-400/10 p-3 text-xs leading-5 text-red-800">{completeCheckout.error.message}</p>
          ) : null}
          <label className="mt-7 flex gap-3 text-xs leading-5 text-[var(--muted)]">
            <input
              type="checkbox"
              checked={authorizeRecurring}
              onChange={event => setAuthorizeRecurring(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0"
            />{" "}
            <span>
              I authorize a one-time {money(14_900)} Associate enrollment payment and a recurring {money(4_900)} monthly Associate subscription until I
              cancel it through DreamCarz support. I understand payment processing occurs with CoCard.
            </span>
          </label>
          <button
            type="button"
            disabled={!authorizeRecurring || startCheckout.isPending || completeCheckout.isPending}
            onClick={() => void beginCheckout()}
            className="mt-6 flex min-h-12 w-full items-center justify-center dp-primary px-5 text-sm font-bold disabled:opacity-40"
          >
            {startCheckout.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Opening secure checkout…
              </>
            ) : (
              "Continue to secure checkout"
            )}
          </button>
          {startCheckout.error ? <p className="mt-3 text-xs text-red-800">{startCheckout.error.message}</p> : null}
          {checkoutError ? <p className="mt-3 border border-red-400/30 bg-red-400/10 p-3 text-xs leading-5 text-red-800">{checkoutError}</p> : null}
          <p className="mt-4 text-[11px] leading-5 text-[var(--muted)]">
            Enrollment access is issued only after provider verification. Keep your card details out of DreamCarz chat and forms.
          </p>
        </section>
      </main>
    </div>
  );
}

function Benefit({ icon: Icon, title, copy }: { icon: typeof CreditCard; title: string; copy: string }) {
  return (
    <div className="border border-[var(--line)] bg-white p-5">
      <Icon className="h-5 w-5 text-[var(--accent)]" />
      <p className="mt-4 text-sm font-bold">{title}</p>
      <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{copy}</p>
    </div>
  );
}
function Brand() {
  return (
    <Link href="/" className="dp-logo">
      <img src="/manus-storage/logo-dark-mark-crop_f052e278.png" alt="" />
      DreamCarz
    </Link>
  );
}
function LoadingState() {
  return (
    <div className="dc-site flex min-h-screen items-center justify-center bg-white text-[var(--muted)]">
      <Loader2 className="mr-3 h-5 w-5 animate-spin text-[var(--accent)]" /> Preparing secure enrollment…
    </div>
  );
}
