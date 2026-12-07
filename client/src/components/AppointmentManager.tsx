import { trpc } from "@/lib/trpc";
import { DREAMCARZ_APPOINTMENT_LOCATIONS, DREAMCARZ_APPOINTMENT_TYPES, formatAppointmentTime, type DreamCarzAppointmentLocation } from "@shared/appointments";
import { CalendarCheck, Check, Clock3, Loader2, MapPin, RefreshCw, X } from "lucide-react";
import { useState } from "react";

type AppointmentStatus = "requested" | "confirmed" | "completed" | "cancelled" | "reschedule_requested" | "no_show";

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

export function AppointmentManager() {
  const utils = trpc.useUtils();
  const [filter, setFilter] = useState<AppointmentStatus | "all">("all");
  const [dates, setDates] = useState<Record<number, string>>({});
  const [times, setTimes] = useState<Record<number, string>>({});
  const [locations, setLocations] = useState<Record<number, DreamCarzAppointmentLocation>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const textStatus = trpc.appointments.staffTextStatus.useQuery();
  const testText = trpc.appointments.testStaffText.useMutation();
  const appointments = trpc.appointments.adminList.useQuery(filter === "all" ? undefined : { status: filter }, { refetchOnWindowFocus: false });
  const update = trpc.appointments.adminUpdate.useMutation({ onSuccess: () => utils.appointments.adminList.invalidate() });

  const save = (item: NonNullable<typeof appointments.data>[number], status: AppointmentStatus) => update.mutate({
    id: item.id,
    status,
    appointmentDate: dates[item.id] || item.appointmentDate,
    appointmentTime: times[item.id] || item.appointmentTime,
    locationCode: locations[item.id] || item.locationCode,
    adminNote: notes[item.id]?.trim() || item.adminNote || undefined,
  });

  return <section className="border border-[#ded8cf] bg-[#faf9f6] p-5 sm:p-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B8860B]">Guest and member appointments</p><h3 className="mt-1 text-xl font-bold text-black">Appointment schedule</h3><p className="mt-1 max-w-3xl text-xs leading-5 text-gray-500">Review requests, confirm visits, adjust scheduling details, and record completed or missed appointments.</p></div><div className="flex gap-2"><select value={filter} onChange={event => setFilter(event.target.value as typeof filter)} className="h-10 border border-gray-300 bg-white px-3 text-xs font-semibold"><option value="all">All appointments</option>{(["requested", "confirmed", "reschedule_requested", "completed", "cancelled", "no_show"] as AppointmentStatus[]).map(status => <option key={status} value={status}>{label(status)}</option>)}</select><button type="button" onClick={() => appointments.refetch()} className="inline-flex h-10 items-center gap-2 border border-gray-300 bg-white px-3 text-xs font-semibold"><RefreshCw size={13} className={appointments.isFetching ? "animate-spin" : ""} /> Refresh</button></div></div>
    <div className="mt-5 border border-gray-200 bg-white p-4">
      <h4 className="text-sm font-bold">Appointment text alerts</h4>
      <p className="mt-1 text-xs text-gray-500">New appointment requests send a staff alert to configured SMS destinations. Send a test to verify delivery to your phone.</p>
      {textStatus.isLoading && <p className="mt-2 text-xs">Checking SMS configuration…</p>}
      {textStatus.isError && <p className="mt-2 text-xs text-red-700">Unable to check SMS configuration.</p>}
      {textStatus.data?.length === 0 && <p className="mt-2 text-xs text-amber-700">No SMS destination is configured.</p>}
      {textStatus.data?.map((destination, index) => {
        const unique = textStatus.data?.filter(item => item.lastFour === destination.lastFour).length === 1;
        return <div key={index} className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">Number ending in {destination.lastFour} · {destination.ready ? "Ready" : destination.enabled ? "Configuration incomplete" : "Disabled"}</span>
          <button type="button" disabled={!destination.ready || !unique || testText.isPending} onClick={() => testText.mutate({ lastFour: destination.lastFour })} className="border border-gray-300 px-3 py-2 text-xs font-semibold disabled:opacity-50">Send test text</button>
        </div>;
      })}
      {testText.isSuccess && <p role="status" className="mt-2 text-xs text-green-700">Test accepted by the gateway. Check your phone.</p>}
      {testText.isError && <p role="alert" className="mt-2 text-xs text-red-700">{testText.error.message}</p>}
    </div>
    {appointments.isLoading ? <div className="mt-5 flex min-h-40 items-center justify-center gap-2 bg-white text-sm text-gray-500"><Loader2 size={17} className="animate-spin" /> Loading appointments…</div> : appointments.data?.length ? <div className="mt-5 space-y-4">{appointments.data.map(item => <article key={item.id} className="border border-gray-200 bg-white p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${item.status === "confirmed" ? "bg-emerald-500" : item.status === "requested" ? "bg-amber-500" : "bg-gray-400"}`} /><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">{label(item.status)} · {item.userId === null ? "Guest" : "Member"}</p></div><h4 className="mt-2 text-base font-bold text-black">{item.contactName} · {DREAMCARZ_APPOINTMENT_TYPES[item.appointmentType]}</h4><p className="mt-1 text-xs text-gray-500"><a href={"mailto:" + item.contactEmail} className="underline">{item.contactEmail}</a> · <a href={"tel:" + item.contactPhone.replace(/[^+\d]/g, "")} className="underline">{item.contactPhone}</a></p></div><div className="text-right"><p className="text-sm font-semibold text-black">{formatDate(item.appointmentDate)}</p><p className="mt-1 text-xs text-gray-500">{formatAppointmentTime(item.appointmentTime)} · {DREAMCARZ_APPOINTMENT_LOCATIONS[item.locationCode].name}</p></div></div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded border border-gray-200 px-2 py-1">Appointment SMS: {item.smsAppointmentConsent ? "Opted in" : "No opt-in"}</span>
        <span className="rounded border border-gray-200 px-2 py-1">Marketing SMS: {item.smsMarketingConsent ? "Opted in" : "No opt-in"}</span>
        {item.smsConsentRecordedAt && <span className="px-2 py-1 text-gray-500">Recorded {new Date(item.smsConsentRecordedAt).toLocaleString()} · {item.smsConsentVersion}</span>}
      </div>
      {item.notes ? <p className="mt-4 border-l-2 border-[#d1aa4a] pl-3 text-xs leading-5 text-gray-600">Customer note: {item.notes}</p> : null}
      <div className="mt-4 grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-3"><label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Date<input type="date" value={dates[item.id] ?? item.appointmentDate} onChange={event => setDates(current => ({ ...current, [item.id]: event.target.value }))} className="mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-xs font-normal text-black" /></label><label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Time<input type="time" step="1800" value={times[item.id] ?? item.appointmentTime} onChange={event => setTimes(current => ({ ...current, [item.id]: event.target.value }))} className="mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-xs font-normal text-black" /></label><label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Location<select value={locations[item.id] ?? item.locationCode} onChange={event => setLocations(current => ({ ...current, [item.id]: event.target.value as DreamCarzAppointmentLocation }))} className="mt-1 h-10 w-full border border-gray-300 bg-white px-3 text-xs font-normal text-black">{Object.values(DREAMCARZ_APPOINTMENT_LOCATIONS).map(location => <option key={location.code} value={location.code}>{location.name}</option>)}</select></label></div>
      <label className="mt-3 block text-[10px] font-bold uppercase tracking-wide text-gray-500">Customer-facing note<textarea rows={2} maxLength={1500} value={notes[item.id] ?? item.adminNote ?? ""} onChange={event => setNotes(current => ({ ...current, [item.id]: event.target.value }))} className="mt-1 w-full border border-gray-300 p-3 text-xs font-normal normal-case tracking-normal text-black" placeholder="Confirmation details, location instructions, or rescheduling note" /></label>
      {item.userId === null && <p className="mt-3 text-xs text-gray-600">Guest booking. Contact the customer directly to confirm or change their visit.</p>}
      <div className="mt-4 flex flex-wrap gap-2">{item.status !== "confirmed" && <button type="button" disabled={update.isPending} onClick={() => save(item, "confirmed")} className="inline-flex h-9 items-center gap-1.5 bg-black px-3 text-xs font-semibold text-white disabled:opacity-50"><Check size={13} /> Confirm</button>}<button type="button" disabled={update.isPending} onClick={() => save(item, "reschedule_requested")} className="inline-flex h-9 items-center gap-1.5 border border-amber-300 px-3 text-xs font-semibold text-amber-800 disabled:opacity-50"><Clock3 size={13} /> Request reschedule</button><button type="button" disabled={update.isPending} onClick={() => save(item, "completed")} className="inline-flex h-9 items-center gap-1.5 border border-emerald-300 px-3 text-xs font-semibold text-emerald-700 disabled:opacity-50"><CalendarCheck size={13} /> Complete</button><button type="button" disabled={update.isPending} onClick={() => save(item, "no_show")} className="inline-flex h-9 items-center gap-1.5 border border-gray-300 px-3 text-xs font-semibold text-gray-600 disabled:opacity-50">No show</button><button type="button" disabled={update.isPending} onClick={() => save(item, "cancelled")} className="inline-flex h-9 items-center gap-1.5 border border-red-200 px-3 text-xs font-semibold text-red-700 disabled:opacity-50"><X size={13} /> Cancel</button></div>
    </article>)}</div> : <div className="mt-5 border border-dashed border-gray-300 bg-white p-10 text-center"><MapPin className="mx-auto h-6 w-6 text-[#B8860B]" /><p className="mt-3 text-sm font-semibold text-black">No appointments match this view.</p></div>}
    {update.error ? <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{update.error.message}</p> : null}
  </section>;
}
