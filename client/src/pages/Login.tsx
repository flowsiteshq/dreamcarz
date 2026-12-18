import { accountReturnPath } from "@shared/returnPath";
import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import AccessFrame from "@/components/AccessFrame";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

type AuthMode = "signin" | "create";

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  const queryParams = new URLSearchParams(
    typeof window === "undefined" ? "" : window.location.search
  );
  const requestedNext = queryParams.get("next");
  const referralCode =
    queryParams.get("ref")?.trim().toUpperCase() || undefined;
  const safeNext = accountReturnPath(requestedNext);
  const utils = trpc.useUtils();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const googleState = queryParams.get("google");

  const login = trpc.auth.login.useMutation();
  const register = trpc.auth.register.useMutation();
  const isSubmitting = login.isPending || register.isPending;

  useEffect(() => {
    if (!loading && isAuthenticated) navigate(safeNext);
  }, [isAuthenticated, loading, navigate, safeNext]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setShowPassword(false);
    setFormError(null);
  };

  const startGoogleSignIn = () => {
    window.location.assign(
      `/api/auth/google?next=${encodeURIComponent(safeNext)}`
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    try {
      const user =
        mode === "signin"
          ? await login.mutateAsync({ email, password })
          : await register.mutateAsync({
              name,
              email,
              password,
              acceptedTerms: true,
              referralCode,
            });
      utils.auth.me.setData(undefined, user);
      await utils.auth.me.invalidate();
      navigate(safeNext);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "We could not complete your request. Please try again."
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-gray-400" />
      </div>
    );
  }

  const isCreate = mode === "create";
  return (
    <AccessFrame
      image="/drives/winter-welcome.webp"
      title={
        isCreate ? (
          <>
            Create your <em>account.</em>
          </>
        ) : (
          <>
            Welcome <em>back.</em>
          </>
        )
      }
      description={
        safeNext.startsWith("/dashboard/rent-to-own-application")
          ? "Sign in or create an account to continue your Rent to Own application."
          : "Manage your reservations, vehicles, and rewards in one place."
      }
    >
      <div className="dc-access-tabs" role="group" aria-label="Account access">
        <button
          type="button"
          onClick={() => switchMode("signin")}
          aria-pressed={!isCreate}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode("create")}
          aria-pressed={isCreate}
        >
          Create account
        </button>
      </div>
      {googleState && (
        <div role="alert" className="mb-4">
          Google sign-in could not be completed. Please try again or use your
          DreamCarz password.
        </div>
      )}
      <button
        type="button"
        onClick={startGoogleSignIn}
        className="dc-btn dc-outline"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path
            fill="#4285f4"
            d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.71-1.57 2.69-3.89 2.69-6.62Z"
          />
          <path
            fill="#34a853"
            d="M9 18c2.43 0 4.47-.81 5.95-2.18l-2.91-2.26c-.81.54-1.84.86-3.04.86a5.4 5.4 0 0 1-5.07-3.73H.92v2.33A9 9 0 0 0 9 18Z"
          />
          <path
            fill="#fbbc05"
            d="M3.93 10.69a5.4 5.4 0 0 1 0-3.38V4.98H.92a9 9 0 0 0 0 8.04Z"
          />
          <path
            fill="#ea4335"
            d="M9 3.58c1.32 0 2.5.45 3.43 1.34L15 2.35A8.62 8.62 0 0 0 9 0 9 9 0 0 0 .92 4.98l3.01 2.33A5.4 5.4 0 0 1 9 3.58Z"
          />
        </svg>
        Continue with Google
      </button>
      <div className="dc-access-or">or continue with email</div>
      <form onSubmit={submit}>
        {isCreate && (
          <label className="dc-access-field">
            Full name
            <span>
              <UserRound />
              <input
                name="name"
                value={name}
                onChange={event => setName(event.target.value)}
                required
                minLength={2}
                autoComplete="name"
                placeholder="Your name"
              />
            </span>
          </label>
        )}
        <label className="dc-access-field">
          Email address
          <span>
            <Mail />
            <input
              name="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
            />
          </span>
        </label>
        <div className="dc-access-field">
          <label htmlFor="login-password">Password</label>
          <span>
            <LockKeyhole />
            <input
              id="login-password"
              name="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
              minLength={isCreate ? 10 : 1}
              type={showPassword ? "text" : "password"}
              autoComplete={isCreate ? "new-password" : "current-password"}
              placeholder={
                isCreate ? "At least 10 characters" : "Your password"
              }
            />
            <button
              type="button"
              onClick={() => setShowPassword(value => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </span>
        </div>
        {formError && <div role="alert">{formError}</div>}
        <button disabled={isSubmitting} type="submit" className="dc-btn">
          {isSubmitting ? (
            <Loader2
              size={18}
              aria-label="Please wait"
              className="animate-spin"
            />
          ) : (
            <>
              {isCreate ? "Create secure account" : "Sign in to DreamCarz"}{" "}
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>
      <p className="dc-access-terms">
        By continuing, you agree to the{" "}
        <Link href="/terms">Terms &amp; Conditions</Link> and{" "}
        <Link href="/privacy-policy">Privacy Policy</Link>.
      </p>
    </AccessFrame>
  );
}
