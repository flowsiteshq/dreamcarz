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
import { CalendarCheck, CalendarDays, CheckCircle2, Clock3, Loader2, MapPin, Phone, X } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";

function isoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

export default function Appointments({ guest = false }: { guest?: boolean }) {
  const utils = trpc.useUtils();
  const profile = trpc.dreamcarzId.overview.useQuery(undefined, { enabled: !guest, staleTime: 30_000 });
  const appointments = trpc.appointments.mine.useQuery(undefined, { enabled: !guest, refetchOnWindowFocus: false });
  const [appointmentType, setAppointmentType] = useState<DreamCarzAppointmentType>("rent_to_own_consultation");
  const [locationCode, setLocationCode] = useState<DreamCarzAppointmentLocation>("lanham_md");
  const [appointmentDate, setAppointmentDate] = useState(() => guest ? isoDate(new Date()) : "");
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
    { enabled: Boolean(appointmentDate), refetchOnWindowFocus: false },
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
      setMessage(guest ? "Your appointment request for " + formatDate(input.appointmentDate) + " at " + formatAppointmentTime(input.appointmentTime) + " was received. DreamCarz will contact you to confirm. Call (301) 772-2500 for changes." : "Your appointment request was received. DreamCarz will confirm it in your notifications.");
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
    create.mutate({ appointmentType, locationCode, appointmentDate, appointmentTime, contactName, contactEmail, contactPhone, notes: notes.trim() || undefined, smsAppointmentConsent, smsMarketingConsent });
  };

  const activeAppointments = appointments.data?.filter(item => ["requested", "confirmed", "reschedule_requested"].includes(item.status)) ?? [];
  const pastAppointments = appointments.data?.filter(item => !["requested", "confirmed", "reschedule_requested"].includes(item.status)) ?? [];
  const inputClass = "mt-2 h-12 w-full border border-[#d8d2c7] bg-white px-3 text-sm text-black outline-none transition focus:border-black";
  const location = DREAMCARZ_APPOINTMENT_LOCATIONS[locationCode];

  const content = <div className="mx-auto max-w-6xl space-y-7 pb-10">
      <section className="grid overflow-hidden border border-[#ded8cc] bg-white lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative min-h-[300px] overflow-hidden bg-[#101112] p-7 text-white sm:p-10">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-[#d8b55b]/30" />
          <div className="absolute -bottom-32 -left-16 h-72 w-72 rounded-full border border-white/10" />
          <CalendarCheck className="relative h-8 w-8 text-[#d8b55b]" />
          <p className="relative mt-10 text-[10px] font-bold uppercase tracking-[0.2em] text-[#d8b55b]">DreamCarz appointments</p>
          <h1 className="relative mt-3 max-w-md font-display text-4xl font-bold tracking-[-0.05em] sm:text-5xl">{guest ? "Schedule your DreamCarz visit." : "Choose a time that works for you."}</h1>
          <p className="relative mt-5 max-w-md text-sm leading-6 text-white/65">{guest ? "See our vehicles and explore rent-to-own options with no personal credit check. Choose a time to visit our team. No account or sign-in required." : "Schedule a consultation, vehicle viewing, verification session, pickup, return, or service visit. Your request stays pending until DreamCarz confirms it."}</p>
          <a href="tel:+13017722500" className="relative mt-7 inline-flex h-11 items-center gap-2 border border-white/25 px-4 text-xs font-semibold text-white hover:border-[#d8b55b]"><Phone size={15} /> Call (301) 772-2500</a>
        </div>
        <form onSubmit={submit} className="p-6 sm:p-8">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-[#fbf4e2] text-[#a8832d]"><CalendarDays size={19} /></span><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Request an appointment</p><h2 className="font-display text-2xl font-bold tracking-[-0.04em]">Select your visit.</h2></div></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#38342f]">Appointment type<select value={appointmentType} onChange={event => setAppointmentType(event.target.value as DreamCarzAppointmentType)} className={inputClass}>{Object.entries(DREAMCARZ_APPOINTMENT_TYPES).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
            <label className="text-xs font-semibold text-[#38342f]">Location<select value={locationCode} onChange={event => setLocationCode(event.target.value as DreamCarzAppointmentLocation)} className={inputClass}>{Object.values(DREAMCARZ_APPOINTMENT_LOCATIONS).map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          </div>
          <div className="mt-4 flex gap-3 border border-[#e7e1d6] bg-[#fbfaf7] p-4"><MapPin size={17} className="mt-0.5 shrink-0 text-[#a8832d]" /><div><p className="text-sm font-semibold text-black">{location.name}</p><p className="mt-1 text-xs leading-5 text-gray-500">{location.address}</p></div></div>
          <label className="mt-4 block text-xs font-semibold text-[#38342f]">Date<input required type="date" min={today} max={maximumDate} value={appointmentDate} onChange={event => setAppointmentDate(event.target.value)} className={inputClass} /></label>
          {appointmentDate ? <div className="mt-5"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-[#38342f]">Available times</p><p className="text-[10px] text-gray-500">Shown in {location.name} local time</p></div>{availability.isLoading ? <div className="mt-3 flex h-20 items-center justify-center gap-2 border border-gray-200 text-xs text-gray-500"><Loader2 size={15} className="animate-spin" /> Checking times…</div> : availability.isError ? <p role="alert" className="mt-3 border border-red-200 bg-red-50 p-3 text-xs text-red-700">{availability.error.message}</p> : availability.data?.some(slot => slot.available) ? <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{availability.data.map(slot => <button key={slot.time} type="button" disabled={!slot.available} onClick={() => setAppointmentTime(slot.time)} className={`h-10 border text-xs font-semibold transition ${appointmentTime === slot.time ? "border-black bg-black text-white" : slot.available ? "border-[#d8d2c7] bg-white text-black hover:border-black" : "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300 line-through"}`}>{formatAppointmentTime(slot.time)}</button>)}</div> : <p className="mt-3 border border-[#e5dfd2] bg-[#fbfaf7] p-4 text-xs leading-5 text-gray-600">No appointment times are available on this date. Choose another date or call (301) 772-2500.</p>}</div> : null}
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-[#38342f]">Full name<input required value={contactName} onChange={event => setContactName(event.target.value)} className={inputClass} /></label><label className="text-xs font-semibold text-[#38342f]">Phone<input required type="tel" value={contactPhone} onChange={event => setContactPhone(event.target.value)} className={inputClass} /></label></div>
          <fieldset className="mt-4 space-y-3 border border-[#ded8cc] bg-[#fbfaf7] p-4">
            <legend className="px-1 text-xs font-bold text-black">Text message preferences (optional)</legend>
            <label className="flex items-start gap-3 text-xs leading-5 text-[#38342f]">
              <input type="checkbox" checked={smsAppointmentConsent} onChange={event => setSmsAppointmentConsent(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-black" />
              <span>{APPOINTMENT_SMS_CONSENT.appointment}</span>
            </label>
            <label className="flex items-start gap-3 border-t border-[#e7e1d6] pt-3 text-xs leading-5 text-[#38342f]">
              <input type="checkbox" checked={smsMarketingConsent} onChange={event => setSmsMarketingConsent(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-black" />
              <span>{APPOINTMENT_SMS_CONSENT.marketing}</span>
            </label>
            <p className="text-xs leading-5 text-gray-600">{APPOINTMENT_SMS_CONSENT.disclosure}</p>
            <p className="text-xs leading-5"><a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold underline">Privacy Policy</a> · <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold underline">Terms &amp; Conditions</a></p>
          </fieldset>
          <label className="mt-4 block text-xs font-semibold text-[#38342f]">Email<input required type="email" value={contactEmail} onChange={event => setContactEmail(event.target.value)} className={inputClass} /></label>
          <label className="mt-4 block text-xs font-semibold text-[#38342f]">Anything DreamCarz should know?<textarea value={notes} onChange={event => setNotes(event.target.value)} maxLength={1500} rows={3} className="mt-2 w-full border border-[#d8d2c7] bg-white p-3 text-sm font-normal text-black outline-none focus:border-black" placeholder="Vehicle, question, or accessibility need" /></label>
          {create.error ? <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-700">{create.error.message}</p> : null}
          {message ? <p role="status" className="mt-4 flex items-start gap-2 border border-emerald-200 bg-emerald-50 p-3 text-xs leading-5 text-emerald-800"><CheckCircle2 size={16} className="mt-0.5 shrink-0" />{message}</p> : null}
          {guest && <p className="mt-4 text-xs leading-5 text-gray-600">DreamCarz may follow up by phone or email about your request. Appointments are subject to confirmation.</p>}
          <button type="submit" disabled={create.isPending || !appointmentDate || !appointmentTime} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 bg-black px-5 text-sm font-semibold text-white disabled:opacity-45">{create.isPending ? <><Loader2 size={16} className="animate-spin" /> Requesting…</> : "Request appointment"}</button>
        </form>
      </section>

      {!guest && <>
      <section>
        <div className="flex items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8832d]">Your schedule</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.05em]">Upcoming appointments.</h2></div><span className="text-xs text-gray-500">{activeAppointments.length} active</span></div>
        {appointments.isLoading ? <div className="mt-5 flex min-h-32 items-center justify-center gap-2 border border-gray-200 bg-white text-sm text-gray-500"><Loader2 size={17} className="animate-spin" /> Loading appointments…</div> : activeAppointments.length ? <div className="mt-5 grid gap-4 lg:grid-cols-2">{activeAppointments.map(item => { const itemLocation = DREAMCARZ_APPOINTMENT_LOCATIONS[item.locationCode]; return <article key={item.id} className="border border-[#ddd7cc] bg-white p-5"><div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#a8832d]">{statusLabel(item.status)}</p><h3 className="mt-2 font-display text-xl font-bold">{DREAMCARZ_APPOINTMENT_TYPES[item.appointmentType]}</h3></div><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black text-[#d8b55b]"><Clock3 size={18} /></span></div><p className="mt-5 text-sm font-semibold text-black">{formatDate(item.appointmentDate)} · {formatAppointmentTime(item.appointmentTime)}</p><p className="mt-2 text-xs leading-5 text-gray-500">{itemLocation.name}<br />{itemLocation.address}</p>{item.adminNote ? <p className="mt-4 border-l-2 border-[#cda542] pl-3 text-xs leading-5 text-gray-600">{item.adminNote}</p> : null}<button type="button" disabled={cancel.isPending} onClick={() => { if (window.confirm("Cancel this DreamCarz appointment?")) cancel.mutate({ id: item.id }); }} className="mt-5 inline-flex h-9 items-center gap-2 border border-gray-300 px-3 text-xs font-semibold text-black hover:border-black disabled:opacity-50"><X size={14} /> Cancel appointment</button></article>; })}</div> : <div className="mt-5 border border-dashed border-[#d8d2c7] bg-[#fbfaf7] p-8 text-center"><CalendarDays className="mx-auto h-6 w-6 text-[#a8832d]" /><p className="mt-3 text-sm font-semibold">No upcoming appointments.</p><p className="mt-1 text-xs text-gray-500">Use the scheduler above to request a time.</p></div>}
      </section>

      {pastAppointments.length ? <details className="border-t border-[#ddd7cc] pt-5"><summary className="cursor-pointer text-sm font-semibold text-black">Appointment history ({pastAppointments.length})</summary><div className="mt-4 divide-y divide-gray-200 border border-gray-200 bg-white">{pastAppointments.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"><div><p className="font-semibold text-black">{DREAMCARZ_APPOINTMENT_TYPES[item.appointmentType]}</p><p className="mt-1 text-gray-500">{formatDate(item.appointmentDate)} · {formatAppointmentTime(item.appointmentTime)}</p></div><span className="font-semibold text-gray-500">{statusLabel(item.status)}</span></div>)}</div></details> : null}
      </>}
    </div>;

  return guest ? <div className="min-h-screen bg-[#f7f5f0]"><Navigation /><main className="px-4 pt-24 sm:px-8 sm:pt-28">{content}</main><Footer /></div> : <DashboardShell title="Appointments">{content}</DashboardShell>;
}
