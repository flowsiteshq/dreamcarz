import { expect, it } from "vitest";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { getVehicleRentalRate, getVehicleMileageRate, mileagePlans } from "@/lib/rentalRates";
import { vehiclePreferences, withVehiclePreferences } from "@/lib/vehiclePreferences";
import { APPROVED_TRANSACTION_VEHICLES } from "./transactionLifecycle";
import { publishedRentalEstimate } from "./rentalCheckout";
import { eligiblePickupVehicle } from "./pickupPayments";
import { lanhamPickup, matchesPickup } from "./vehiclePickup";

const id = "2018-volkswagen-jetta-gray";
it("lists the gray 2018 Jetta once with matching display and checkout rates", () => {
  const matches = confirmedInventory.filter(v => v.id === id);
  expect(matches).toHaveLength(1);
  const car = matches[0];
  const booking = APPROVED_TRANSACTION_VEHICLES[id];
  expect(booking).toEqual({vehicleName:"2018 Volkswagen Jetta", image:car.image});
  expect(car.color).toBe("Gray");
  expect(getVehicleRentalRate(car)?.baseCents).toBe(4900);
  for (const [i,plan] of (["zero","hundred","unlimited"] as const).entries()) {
    const daily = [4900,5900,6900][i];
    expect(getVehicleMileageRate(car,mileagePlans[i].name)).toBe(daily);
    expect(publishedRentalEstimate(booking.vehicleName,plan,new Date(0),new Date(7*86400000)))
      .toMatchObject({ dailyRateCents:daily, chartTotalCents:7*daily });
  }
});
it("keeps the Jetta in Maryland through search and checkout", () => {
  expect(eligiblePickupVehicle(id)).toBe(true);
  expect(matchesPickup(id, "Houston, TX")).toBe(false);
  expect(matchesPickup(id, lanhamPickup)).toBe(true);
  expect(matchesPickup("2024-chevrolet-malibu-gray", "Houston, TX")).toBe(true);
  const destination = withVehiclePreferences("/dashboard/transactions?intent=rental&vehicle="+id, new URLSearchParams({location:"Houston, TX"}), "rent");
  const query = new URL(destination,"https://dreamcarz.io").searchParams;
  expect(query.get("location")).toBe(lanhamPickup);
  expect(vehiclePreferences(query).rentalPickup).toContain("DreamCarz Maryland");
});
