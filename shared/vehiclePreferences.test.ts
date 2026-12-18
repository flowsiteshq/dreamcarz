import { describe, expect, it } from "vitest";
import {
  vehiclePreferences,
  withVehiclePreferences,
} from "@/lib/vehiclePreferences";
import { accountReturnPath } from "./returnPath";

const query = (path: string) =>
  new URL(path, "https://dreamcarz.io").searchParams;
const rental = new URLSearchParams({
  mode: "rent",
  location: "Houston, TX",
  start: "2099-06-25",
  end: "2099-06-27",
  type: "Sedan",
});
const purchase = new URLSearchParams({
  mode: "buy",
  location: "4500 Forbes Blvd, Lanham, MD 20706",
  start: "Within a month",
  end: "SUV",
});

describe("Vehicle search to request handoff", () => {
  it("preserves rental dates and location through the login redirect and reference URL", () => {
    const path = withVehiclePreferences(
      "/dashboard/transactions?intent=rental&vehicle=car",
      rental,
      "rent"
    );
    const next = accountReturnPath(
      query("/login?next=" + encodeURIComponent(path)).get("next")
    );
    expect(query(next).get("vehicle")).toBe("car");
    const request = withVehiclePreferences(
      "/dashboard/transactions?ref=ref1",
      query(next),
      "rent"
    );
    expect(vehiclePreferences(query(request))).toMatchObject({
      start: "2099-06-25",
      end: "2099-06-27",
      location: "Houston, TX",
      mode: "rent",
    });
    expect(query(request).get("ref")).toBe("ref1");
    expect(query(request).has("intent")).toBe(false);
  });
  it("retains an editable rent-to-own pickup and start date, omitting the rental return", () => {
    const entry = withVehiclePreferences(
      "/get-started?program=rent-to-own&vehicle=car",
      rental,
      "rent-to-own"
    );
    const next = withVehiclePreferences(
      "/dashboard/rent-to-own-application?vehicle=car",
      query(entry),
      "rent-to-own"
    );
    const prefs = vehiclePreferences(query(accountReturnPath(next)));
    expect(prefs).toMatchObject({
      mode: "rent-to-own",
      start: "2099-06-25",
      end: "",
      rentalPickup: "DreamCarz Houston · Houston, TX",
    });
  });
  it("preserves purchase timing but never treats vehicle type as an end date", () => {
    const next = withVehiclePreferences(
      "/dashboard/transactions?intent=purchase",
      purchase,
      "buy"
    );
    expect(vehiclePreferences(query(next))).toMatchObject({
      timing: "Within a month",
      location: "4500 Forbes Blvd, Lanham, MD 20706",
      end: "",
      start: "",
    });
    expect(query(next).has("end")).toBe(false);
  });
  it("does not reuse incompatible timing across purchase and rental requests", () => {
    expect(
      query(
        withVehiclePreferences("/dashboard/transactions", purchase, "rent")
      ).has("start")
    ).toBe(false);
    expect(
      query(
        withVehiclePreferences("/dashboard/transactions", rental, "buy")
      ).has("start")
    ).toBe(false);
  });
  it("rejects unsupported parameters, malformed dates, stale dates and inverted ranges", () => {
    const hostile = new URLSearchParams({
      mode: "buy",
      start: "Something else",
      location: "unverified",
      next: "untrusted",
    });
    expect(withVehiclePreferences("/get-started", hostile, "buy")).toBe(
      "/get-started"
    );
    expect(
      vehiclePreferences(
        new URLSearchParams("mode=rent&start=2099-02-29&end=2000-01-01")
      )
    ).toMatchObject({ start: "", end: "" });
    expect(
      vehiclePreferences(
        new URLSearchParams("mode=rent&start=2099-06-25&end=2099-06-25")
      ).end
    ).toBe("");
  });
  it("leaves direct application and transaction links alone", () => {
    expect(
      withVehiclePreferences(
        "/get-started?program=rent-to-own",
        new URLSearchParams(),
        "rent-to-own"
      )
    ).toBe("/get-started?program=rent-to-own");
  });
});
