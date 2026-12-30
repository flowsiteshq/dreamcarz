export const lanhamPickup = "4500 Forbes Blvd, Lanham, MD 20706";

// Only restrict vehicles with an assigned pickup branch. Other inventory keeps
// the customer's requested location pending availability review.
export function assignedPickup(vehicleId?: string | null) {
  return vehicleId === "2018-volkswagen-jetta-gray" ? lanhamPickup : null;
}

export function matchesPickup(vehicleId: string, location?: string | null) {
  return !assignedPickup(vehicleId) || !location || !/\bHouston\b/i.test(location);
}
