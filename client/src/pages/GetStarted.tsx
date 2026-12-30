import { celebrateStart } from "@/lib/startFireworks";
import { withVehiclePreferences } from "@/lib/vehiclePreferences";
import { saveAdvertisingLeadHandoff } from "@/lib/advertisingLeadHandoff";
import { trpc } from "@/lib/trpc";
import { ArrowRight, CheckCircle2, LockKeyhole, PhoneCall } from "lucide-react";
import { FormEvent, useState } from "react";
import { Redirect, useLocation } from "wouter";

import AccessFrame from "@/components/AccessFrame";

const DREAMCARZ_CALL_LINK = "tel:+13017722500";

export default function GetStarted() {
  const [, navigate] = useLocation();
  const query = new URLSearchParams(window.location.search);
  const rentToOwn = query.get("program") === "rent-to-own";
  const selectedVehicle = query.get("vehicle") ?? undefined;
  const captureLead = trpc.advertisingLeads.capture.useMutation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [notice, setNotice] = useState("");
  const [completed, setCompleted] = useState<{
    firstName: string;
    reference: string;
  } | null>(null);

  const saveLeadAndChooseNextStep = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (captureLead.isPending) return;
    setNotice("");
    if (!consent) {
      setNotice("Please agree to contact before continuing.");
      return;
    }
    captureLead.mutate(
      {
        contactName: name,
        contactEmail: email,
        contactPhone: phone,
        consentToContact: true,
      },
      {
        onSuccess: result => {
          saveAdvertisingLeadHandoff({
            reference: result.reference,
            firstName: name,
          });
          celebrateStart();
          setCompleted({
            firstName: name.trim().split(/\s+/)[0] || "there",
            reference: result.reference,
          });
        },
        onError: error =>
          setNotice(
            error.message || "We could not save your details. Please try again."
          ),
      }
    );
  };

  const continueToConcierge = () => navigate("/concierge");

  if (rentToOwn) {
    const destination = selectedVehicle
      ? `/dashboard/rent-to-own-application?vehicle=${encodeURIComponent(selectedVehicle)}`
      : "/dashboard/rent-to-own-application";
    return (
      <Redirect
        to={withVehiclePreferences(destination, query, "rent-to-own")}
      />
    );
  }

  return (
    <AccessFrame
      image="/drives/midnight-keys.webp"
      title={
        completed ? (
          <>
            Thank you, <em>{completed.firstName}.</em>
          </>
        ) : (
          <>
            Meet your <em>concierge.</em>
          </>
        )
      }
      description={
        completed
          ? "We received your request. Call us now or continue with the AI concierge."
          : "Tell us how to reach you. Then call our team or chat with the AI concierge to find a vehicle."
      }
    >
      {completed ? (
        <div aria-live="polite" className="grid gap-4">
          <a href={DREAMCARZ_CALL_LINK} className="dc-btn dc-outline">
            <PhoneCall size={17} />
            Call DreamCarz · (301) 772-2500
          </a>
          <button
            type="button"
            onClick={continueToConcierge}
            className="dc-btn"
          >
            Continue to AI Concierge <ArrowRight size={17} />
          </button>
          <p className="dc-access-terms">
            Mention reference <strong>{completed.reference}</strong> when you
            call.
          </p>
        </div>
      ) : (
        <>
          <form onSubmit={saveLeadAndChooseNextStep}>
            <label className="dc-access-field">
              Full name
              <input
                id="ad-lead-name"
                value={name}
                onChange={event => setName(event.target.value)}
                required
                maxLength={160}
                autoComplete="name"
                placeholder="Your name"
              />
            </label>
            <label className="dc-access-field">
              Mobile number
              <input
                id="ad-lead-phone"
                value={phone}
                onChange={event => setPhone(event.target.value)}
                required
                minLength={7}
                maxLength={48}
                autoComplete="tel"
                inputMode="tel"
                type="tel"
                placeholder="(000) 000-0000"
              />
            </label>
            <label className="dc-access-field">
              Email address
              <input
                id="ad-lead-email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                required
                maxLength={320}
                autoComplete="email"
                type="email"
                placeholder="you@example.com"
              />
            </label>
            <label className="dc-consent">
              <input
                checked={consent}
                onChange={event => setConsent(event.target.checked)}
                required
                type="checkbox"
              />
              I agree that DreamCarz may contact me by phone and email about my
              request. I can opt out at any time.
            </label>
            {notice && <p role="alert">{notice}</p>}
            <button
              type="submit"
              disabled={
                captureLead.isPending ||
                !name.trim() ||
                !phone.trim() ||
                !email.trim() ||
                !consent
              }
              className="dc-btn"
            >
              {captureLead.isPending ? (
                "Saving your details…"
              ) : (
                <>
                  Save details and choose next step <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
          <p className="dc-notice">
            <LockKeyhole />
            {"Please do not enter payment, driver-license, or password details here."}
          </p>
        </>
      )}
      <p className="dc-notice">
        <CheckCircle2 />
        No commitment or vehicle reservation is created.
      </p>
    </AccessFrame>
  );
}
