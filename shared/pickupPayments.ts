export const pickupMethods = ["cash","apple_pay","cash_app","zelle"] as const;
export type PickupMethod = typeof pickupMethods[number];
export const pickupLabels: Record<PickupMethod,string> = {
  cash:"Cash", apple_pay:"Apple Pay", cash_app:"Cash App", zelle:"Zelle",
};

export function pickupReference(value: string) {
  const ref = value.trim().toUpperCase();
  return /^[A-Z0-9_-]{5,64}$/.test(ref) && /[A-Z0-9]/.test(ref) && !/^\d{13,19}$/.test(ref) ? ref : null;
}

const entryVehicles: readonly string[] = [
  "2019-chevrolet-malibu-black",
  "2015-ford-taurus-gray",
  "2020-chevrolet-equinox-gray",
  "2020-chevrolet-equinox-black",
  "2017-ford-fusion-silver",
  "2017-buick-lacrosse-white",
  "2019-chevrolet-impala-silver",
  "2018-volkswagen-jetta-gray",
];
export function eligiblePickupVehicle(id?: string | null) {
  return !!id && entryVehicles.includes(id);
}
export function isPickupMethod(value: unknown): value is PickupMethod {
  return pickupMethods.some(m => m === value);
}
export function methodLabel(value: unknown) {
  return isPickupMethod(value) ? pickupLabels[value] : "Staff payment";
}
