export const DREAMCARZ_APPOINTMENT_LOCATIONS = {
  lanham_md: {
    code: "lanham_md",
    name: "Lanham, Maryland",
    address: "4500 Forbes Blvd, Lanham, MD 20706",
    timezone: "America/New_York",
  },
  houston_tx: {
    code: "houston_tx",
    name: "Houston, Texas",
    address: "Appointment address confirmed after scheduling",
    timezone: "America/Chicago",
  },
} as const;

export const DREAMCARZ_APPOINTMENT_TYPES = {
  rental_consultation: "Rental consultation",
  rent_to_own_consultation: "Rent-to-own consultation",
  vehicle_viewing: "Vehicle viewing",
  pickup_or_return: "Vehicle pickup or return",
  verification_help: "Identity verification help",
  service_appointment: "Vehicle service appointment",
  account_support: "Account support",
} as const;

export type DreamCarzAppointmentLocation = keyof typeof DREAMCARZ_APPOINTMENT_LOCATIONS;
export type DreamCarzAppointmentType = keyof typeof DREAMCARZ_APPOINTMENT_TYPES;

function dateParts(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

export function isRealCalendarDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const { year, month, day } = dateParts(date);
  const value = new Date(Date.UTC(year, month - 1, day));
  return value.getUTCFullYear() === year && value.getUTCMonth() === month - 1 && value.getUTCDate() === day;
}

export function appointmentTimesForDate(date: string) {
  if (!isRealCalendarDate(date)) return [];
  const { year, month, day } = dateParts(date);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  if (weekday === 0) return [];
  const closingHour = weekday === 6 ? 15 : 18;
  const slots: string[] = [];
  for (let hour = 9; hour < closingHour; hour += 1) {
    slots.push(`${String(hour).padStart(2, "0")}:00`, `${String(hour).padStart(2, "0")}:30`);
  }
  return slots;
}

export function formatAppointmentTime(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}


/** Versioned wording shown at the point of SMS consent. Keep prior records intact. */
export const APPOINTMENT_SMS_CONSENT = {
  version: "2026-12-07-v1",
  appointment: "I agree to receive recurring text messages from DreamCarz about my appointment, including confirmations, reminders and scheduling updates, at the phone number I provided.",
  marketing: "I agree to receive recurring promotional and marketing text messages from DreamCarz, including vehicle availability, rental and rent-to-own offers, at the phone number I provided. Messages may be sent using automated technology.",
  disclosure: "Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is optional and is not a condition of booking or purchasing. Carriers are not liable for delayed or undelivered messages.",
} as const;
