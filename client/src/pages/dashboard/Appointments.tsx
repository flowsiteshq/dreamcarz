import DashboardShell from "@/components/DashboardShell";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { trpc } from "@/lib/trpc";
import {
  APPOINTMENT_SMS_CONSENT,
  DREAMCARZ_APPOINTMENT_LOCATIONS,
  DREAMCARZ_APPOINTMENT_TYPES,
  formatAppointmentTime,
  type DreamCarzAppointmentLocation,
  type DreamCarzAppointmentType,
} from "@shared/appointments";
import "../contact.css";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  Phone,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";

function isoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusLabel(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, letter => letter.toUpperCase());
}

export default function Appointments({ guest = false }: { guest?: boolean }) {
  const utils = trpc.useUtils();
  const profile = trpc.dreamcarzId.overview.useQuery(undefined, {
    enabled: !guest,
    staleTime: 30_000,
  });
  const appointments = trpc.appointments.mine.useQuery(undefined, {
    enabled: !guest,
    refetchOnWindowFocus: false,
  });
  const [appointmentType, setAppointmentType] =
    useState<DreamCarzAppointmentType>("rent_to_own_consultation");
  const [locationCode, setLocationCode] =
    useState<DreamCarzAppointmentLocation>("lanham_md");
  const [appointmentDate, setAppointmentDate] = useState(() =>
    guest ? isoDate(new Date()) : ""
  );
  const [appointmentTime, setAppointmentTime] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [smsAppointmentConsent, setSmsAppointmentConsent] = useState(false);
  const [smsMarketingConsent, setSmsMarketingConsent] = useState(false);
  const [message, setMessage] = useState("");
  const today = useMemo(() => isoDate(new Date()), []);
  const maximumDate = useMemo(() => {
    const value = new Date();
    value.setDate(value.getDate() + 90);
    return isoDate(value);
  }, []);
  const availability = trpc.appointments.availability.useQuery(
    { locationCode, appointmentDate },
    { enabled: Boolean(appointmentDate), refetchOnWindowFocus: false }
  );
  const create = trpc.appointments.create.useMutation({
    onSuccess: async (_result, input) => {
      if (!guest) await utils.appointments.mine.invalidate();
      await utils.appointments.availability.invalidate();
      setAppointmentDate("");
      setAppointmentTime("");
      setNotes("");
      setSmsAppointmentConsent(false);
      setSmsMarketingConsent(false);
      setMessage(
        guest
          ? "Your appointment request for " +
              formatDate(input.appointmentDate) +
              " at " +
              formatAppointmentTime(input.appointmentTime) +
              " was received. DreamCarz will contact you to confirm. Call (301) 772-2500 for changes."
          : "Your appointment request was received. DreamCarz will confirm it in your notifications."
      );
    },
  });
  const cancel = trpc.appointments.cancel.useMutation({
    onSuccess: async () => {
      await utils.appointments.mine.invalidate();
      await utils.appointments.availability.invalidate();
    },
  });

  useEffect(() => {
    const record = profile.data?.profile;
    if (!record) return;
    setContactName(current => current || record.fullName || "");
    setContactEmail(current => current || record.email || "");
    setContactPhone(current => current || record.phone || "");
  }, [profile.data?.profile]);

  useEffect(() => setAppointmentTime(""), [locationCode, appointmentDate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    create.mutate({
      appointmentType,
      locationCode,
      appointmentDate,
      appointmentTime,
      contactName,
      contactEmail,
      contactPhone,
      notes: notes.trim() || undefined,
      smsAppointmentConsent,
      smsMarketingConsent,
    });
  };

  const activeAppointments =
    appointments.data?.filter(item =>
      ["requested", "confirmed", "reschedule_requested"].includes(item.status)
    ) ?? [];
  const pastAppointments =
    appointments.data?.filter(
      item =>
        !["requested", "confirmed", "reschedule_requested"].includes(
          item.status
        )
    ) ?? [];
  const location = DREAMCARZ_APPOINTMENT_LOCATIONS[locationCode];
  const content = (
    <div className={guest ? "dc-wrap" : "dc-help-member"}>
      <div className="dc-help-layout dc-visit-layout">
        <div className="dc-help-intro dc-visit-intro">
          <h1 className="dc-title">
            Book a <em>visit.</em>
          </h1>
          <p>
            {guest
              ? "See a vehicle or ask about rent to own with no personal credit check. You can request a visit without an account."
              : "Choose a time for a consultation, vehicle viewing, verification, pickup, return, or service. We’ll confirm your appointment in your notifications."}
          </p>
          <a href="tel:+13017722500" className="dc-help-link">
            <span>
              <Phone size={18} />
            </span>{" "}
            (301) 772-2500
          </a>
          <img
            className="dc-visit-photo"
            src="/drives/winter-visit.webp"
            width="1536"
            height="1024"
            alt="A driver receiving car keys beside a white SUV with a red holiday bow"
          />
        </div>
        <form onSubmit={submit} className="dc-help-card dc-help-fields">
          <h2>Choose your visit</h2>
          <div className="dc-help-pair">
            <label>
              Appointment type
              <select
                aria-label="Appointment type"
                value={appointmentType}
                onChange={event =>
                  setAppointmentType(
                    event.target.value as DreamCarzAppointmentType
                  )
                }
              >
                {Object.entries(DREAMCARZ_APPOINTMENT_TYPES).map(
                  ([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </label>
            <label>
              Location
              <select
                aria-label="Location"
                value={locationCode}
                onChange={event =>
                  setLocationCode(
                    event.target.value as DreamCarzAppointmentLocation
                  )
                }
              >
                {Object.values(DREAMCARZ_APPOINTMENT_LOCATIONS).map(item => (
                  <option key={item.code} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="dc-visit-location" aria-live="polite">
            <MapPin size={16} />
            {location.address}
          </p>
          <label>
            Date
            <input
              required
              type="date"
              min={today}
              max={maximumDate}
              value={appointmentDate}
              onChange={event => setAppointmentDate(event.target.value)}
            />
          </label>
          {appointmentDate && (
            <div aria-live="polite">
              <div className="dc-visit-location-time">
                <h3 id="dc-visit-time-label">Available times</h3>
                <span>{location.name} local time</span>
              </div>
              {availability.isLoading ? (
                <p className="dc-visit-notice">
                  <Loader2 size={15} className="animate-spin" /> Checking times…
                </p>
              ) : availability.isError ? (
                <p role="alert" className="dc-help-error">
                  {availability.error.message}
                </p>
              ) : availability.data?.some(slot => slot.available) ? (
                <div
                  className="dc-visit-times"
                  role="group"
                  aria-labelledby="dc-visit-time-label"
                >
                  {availability.data.map(slot => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      aria-pressed={appointmentTime === slot.time}
                      onClick={() => setAppointmentTime(slot.time)}
                    >
                      {formatAppointmentTime(slot.time)}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="dc-visit-notice">
                  No times are available on this date. Choose another date or
                  call <a href="tel:+13017722500">(301) 772-2500</a>.
                </p>
              )}
            </div>
          )}
          <h2 className="dc-visit-details">Your details</h2>
          <div className="dc-help-pair">
            <label>
              Full name
              <input
                required
                minLength={2}
                maxLength={160}
                autoComplete="name"
                value={contactName}
                onChange={event => setContactName(event.target.value)}
              />
            </label>
            <label>
              Phone
              <input
                required
                type="tel"
                minLength={7}
                maxLength={32}
                autoComplete="tel"
                value={contactPhone}
                onChange={event => setContactPhone(event.target.value)}
              />
            </label>
          </div>
          <label>
            Email
            <input
              required
              type="email"
              maxLength={320}
              autoComplete="email"
              value={contactEmail}
              onChange={event => setContactEmail(event.target.value)}
            />
          </label>
          <label>
            Anything DreamCarz should know? <span>(optional)</span>
            <textarea
              value={notes}
              onChange={event => setNotes(event.target.value)}
              maxLength={1500}
              rows={3}
              placeholder="Vehicle, question, or accessibility need"
            />
          </label>
          <fieldset className="dc-visit-consent">
            <legend>Text message preferences (optional)</legend>
            <label>
              <input
                type="checkbox"
                checked={smsAppointmentConsent}
                onChange={event =>
                  setSmsAppointmentConsent(event.target.checked)
                }
              />
              {APPOINTMENT_SMS_CONSENT.appointment}
            </label>
            <label>
              <input
                type="checkbox"
                checked={smsMarketingConsent}
                onChange={event => setSmsMarketingConsent(event.target.checked)}
              />
              {APPOINTMENT_SMS_CONSENT.marketing}
            </label>
            <p>{APPOINTMENT_SMS_CONSENT.disclosure}</p>
            <p>
              <a
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </a>{" "}
              ·{" "}
              <a href="/terms" target="_blank" rel="noopener noreferrer">
                Terms &amp; Conditions
              </a>
            </p>
          </fieldset>
          {create.error && (
            <p role="alert" className="dc-help-error">
              {create.error.message}
            </p>
          )}
          {message && (
            <p role="status" className="dc-visit-success">
              <CheckCircle2 size={16} />
              {message}
            </p>
          )}
          {guest && (
            <p className="dc-help-note">
              DreamCarz may follow up by phone or email about your request.
              Appointments are subject to confirmation.
            </p>
          )}
          <button
            type="submit"
            className="dc-btn"
            disabled={create.isPending || !appointmentDate || !appointmentTime}
          >
            {create.isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Requesting…
              </>
            ) : (
              <>
                Request appointment <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>
      </div>

      {!guest && (
        <>
          <section>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ad102b]">
                  Your schedule
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.05em]">
                  Upcoming appointments.
                </h2>
              </div>
              <span className="text-xs text-gray-500">
                {activeAppointments.length} active
              </span>
            </div>
            {appointments.isLoading ? (
              <div className="mt-5 flex min-h-32 items-center justify-center gap-2 border border-gray-200 bg-white text-sm text-gray-500">
                <Loader2 size={17} className="animate-spin" /> Loading
                appointments…
              </div>
            ) : activeAppointments.length ? (
              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {activeAppointments.map(item => {
                  const itemLocation =
                    DREAMCARZ_APPOINTMENT_LOCATIONS[item.locationCode];
                  return (
                    <article
                      key={item.id}
                      className="border rounded-2xl border border-[#e3e6ec] bg-white p-5"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#ad102b]">
                            {statusLabel(item.status)}
                          </p>
                          <h3 className="mt-2 font-display text-xl font-bold">
                            {DREAMCARZ_APPOINTMENT_TYPES[item.appointmentType]}
                          </h3>
                        </div>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[#ad102b]">
                          <Clock3 size={18} />
                        </span>
                      </div>
                      <p className="mt-5 text-sm font-semibold text-black">
                        {formatDate(item.appointmentDate)} ·{" "}
                        {formatAppointmentTime(item.appointmentTime)}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-gray-500">
                        {itemLocation.name}
                        <br />
                        {itemLocation.address}
                      </p>
                      {item.adminNote ? (
                        <p className="mt-4 border-l-2 border-[#ad102b] pl-3 text-xs leading-5 text-gray-600">
                          {item.adminNote}
                        </p>
                      ) : null}
                      <button
                        type="button"
                        disabled={cancel.isPending}
                        onClick={() => {
                          if (
                            window.confirm("Cancel this DreamCarz appointment?")
                          )
                            cancel.mutate({ id: item.id });
                        }}
                        className="mt-5 inline-flex h-9 items-center gap-2 rounded-full border border-gray-300 px-3 text-xs font-semibold text-black hover:border-black disabled:opacity-50"
                      >
                        <X size={14} /> Cancel appointment
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-[#e3e6ec] bg-white p-8 text-center">
                <CalendarDays className="mx-auto h-6 w-6 text-[#ad102b]" />
                <p className="mt-3 text-sm font-semibold">
                  No upcoming appointments.
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Use the scheduler above to request a time.
                </p>
              </div>
            )}
          </section>

          {pastAppointments.length ? (
            <details className="border-t border-[#e3e6ec] pt-5">
              <summary className="cursor-pointer text-sm font-semibold text-black">
                Appointment history ({pastAppointments.length})
              </summary>
              <div className="mt-4 divide-y divide-gray-200 rounded-2xl border border-gray-200 bg-white">
                {pastAppointments.map(item => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-black">
                        {DREAMCARZ_APPOINTMENT_TYPES[item.appointmentType]}
                      </p>
                      <p className="mt-1 text-gray-500">
                        {formatDate(item.appointmentDate)} ·{" "}
                        {formatAppointmentTime(item.appointmentTime)}
                      </p>
                    </div>
                    <span className="font-semibold text-gray-500">
                      {statusLabel(item.status)}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          ) : null}
        </>
      )}
    </div>
  );

  return guest ? (
    <div className="dc-site">
      <Navigation />
      <main>
        <section className="dc-help-scene">{content}</section>
      </main>
      <Footer />
    </div>
  ) : (
    <DashboardShell title="Appointments">{content}</DashboardShell>
  );
}
