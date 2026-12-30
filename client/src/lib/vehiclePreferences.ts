import { assignedPickup, lanhamPickup as lanham } from "@shared/vehiclePickup";
const houston = "Houston, TX";
const purchaseTimes = ["As soon as possible", "Within a month", "Later"];
type SearchMode = "rent" | "buy" | "rent-to-own";

function currentDay() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function validDay(value: string, today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < today) return "";
  const date = new Date(value);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value)
    ? value
    : "";
}

function displayDay(value: string) {
  const [year, month, day] = value.split("-");
  return [month, day, year].join("/");
}

// The search is a preference, never a confirmed pickup or a saved appointment.
export function vehiclePreferences(
  query: URLSearchParams,
  today = currentDay()
) {
  const program = query.get("mode");
  const mode =
    program === "rent" || program === "buy" || program === "rent-to-own"
      ? program
      : "";
  const pickup = assignedPickup(query.get("vehicle") || query.get("id")) || query.get("location");
  const location =
    pickup === "Lanham, MD" || pickup === lanham
      ? lanham
      : pickup === houston
        ? houston
        : "";
  const rentalPickup =
    location === lanham
      ? "DreamCarz Maryland · " + lanham
      : location === houston
        ? "DreamCarz Houston · " + houston
        : "";
  const requested = query.get("start") || "";
  const timing =
    mode === "buy" && purchaseTimes.includes(requested) ? requested : "";
  const start = mode === "buy" ? "" : validDay(requested, today);
  const returnDate =
    mode === "rent" ? validDay(query.get("end") || "", today) : "";
  const end = returnDate > (start || today) ? returnDate : "";
  const summary = [
    timing && "Purchase timing: " + timing,
    start && "Pickup " + displayDay(start),
    end && "Return " + displayDay(end),
  ]
    .filter(Boolean)
    .join(" · ");
  return { mode, location, rentalPickup, start, end, timing, summary };
}

// The chosen action takes precedence if a visitor switches programs on the vehicle page.
export function withVehiclePreferences(
  destination: string,
  query: URLSearchParams,
  target: SearchMode
) {
  const { location, start, end, timing } = vehiclePreferences(query);
  const preferences = new URLSearchParams();
  const vehicleId = new URLSearchParams(destination.split("?")[1]).get("vehicle");
  const pickup = assignedPickup(vehicleId) || location;
  if (pickup) preferences.set("location", pickup);
  const first = target === "buy" ? timing : start;
  if (first) preferences.set("start", first);
  if (target === "rent" && end) preferences.set("end", end);
  if (!preferences.size) return destination;
  preferences.set("mode", target);
  return (
    destination +
    (destination.includes("?") ? "&" : "?") +
    preferences.toString()
  );
}
