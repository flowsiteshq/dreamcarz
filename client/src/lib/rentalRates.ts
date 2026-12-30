import { jettaDailyCents, rentalMileagePlans } from "@shared/rentalCheckout";

export const vehicleClasses = [
  { name: "Economy", baseCents: 2995 },
  { name: "Midsize", baseCents: 3995 },
  { name: "Volkswagen Jetta", baseCents: jettaDailyCents },
  { name: "Full-size", baseCents: 4995 },
  { name: "Small SUV", baseCents: 5995 },
  { name: "Midsize SUV", baseCents: 6995 },
  { name: "Large SUV", baseCents: 8995 },
  { name: "Premium SUV", baseCents: 12995 },
] as const;

export const mileagePlans = rentalMileagePlans.map(plan=>({ name:plan.label, supplementCents:plan.supplementCents, description:plan.description }));

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const dollars = (cents: number) => currency.format(cents / 100);

type RentalClass = (typeof vehicleClasses)[number]["name"];

// Proposed class assignments for current inventory; confirm the class at booking.
const modelClasses: Record<string, RentalClass> = {
  "Chevrolet Malibu": "Midsize",
  "Ford Fusion": "Midsize",
  "Volkswagen Jetta": "Volkswagen Jetta",
  "Ford Taurus": "Full-size",
  "Buick LaCrosse": "Full-size",
  "Chevrolet Impala": "Full-size",
  "Chevrolet Equinox": "Small SUV",
  "Nissan Rogue": "Small SUV",
  "GMC Acadia": "Midsize SUV",
  "Chevrolet Traverse": "Midsize SUV",
  "Buick Enclave": "Midsize SUV",
  "Chevrolet Tahoe": "Large SUV",
};

export function getVehicleRentalRate(vehicle: { make: string; model: string }) {
  const rentalClass = modelClasses[`${vehicle.make} ${vehicle.model}`];
  return vehicleClasses.find(item => item.name === rentalClass);
}

export function getVehicleMileageRate(vehicle: { make: string; model: string }, planName: string) {
  const rate = getVehicleRentalRate(vehicle);
  if (!rate) return null;
  const plan = mileagePlans.find(item => item.name === planName);
  return plan ? rate.baseCents + plan.supplementCents : null;
}
