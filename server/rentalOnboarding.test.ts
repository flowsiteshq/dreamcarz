import { describe, expect, it } from "vitest";
import {
  IDENTITY_VERIFICATION_STATUSES,
  RENTAL_APPLICATION_STATUSES,
  RENTAL_ONBOARDING_REQUIREMENTS,
  RENTAL_ONBOARDING_STEPS,
  isAllowedRentalApplicationTransition,
  validateRentToOwnInsurance,
  RENT_TO_OWN_INSURANCE_DAILY_CENTS,
} from "../shared/rentalOnboarding";

describe("rental onboarding contract", () => {
  it("defines the five steps in the member-facing rental journey", () => {
    expect(RENTAL_ONBOARDING_STEPS.map(step => step.id)).toEqual([
      "welcome",
      "driving",
      "identity",
      "preferences",
      "review",
    ]);
    expect(RENTAL_ONBOARDING_STEPS.map(step => step.number)).toEqual([1, 2, 3, 4, 5]);
  });

  it("requires license-front and live-selfie identity documents", () => {
    expect(RENTAL_ONBOARDING_REQUIREMENTS.requiredDocuments).toEqual([
      "license_front",
      "live_selfie",
    ]);
    expect(RENTAL_ONBOARDING_REQUIREMENTS.acceptedImageTypes).toContain("image/jpeg");
    expect(RENTAL_ONBOARDING_REQUIREMENTS.maxDocumentBytes).toBe(6 * 1024 * 1024);
  });

  it("permits the review lifecycle but blocks an unsafe direct approval", () => {
    expect(isAllowedRentalApplicationTransition("not_started", "in_progress")).toBe(true);
    expect(isAllowedRentalApplicationTransition("in_progress", "under_review")).toBe(true);
    expect(isAllowedRentalApplicationTransition("under_review", "approved")).toBe(true);
    expect(isAllowedRentalApplicationTransition("not_started", "approved")).toBe(false);
  });

  it("keeps application and identity status vocabularies explicit", () => {
    expect(RENTAL_APPLICATION_STATUSES).toContain("needs_attention");
    expect(IDENTITY_VERIFICATION_STATUSES).toContain("manual_review");
  });
});

describe("rent-to-own insurance intake", () => {
  const valid = { insuranceChoice: "own_insurance" as const, insuranceCarrier: "Example Insurer", insurancePolicyLastFour: "0123", insuranceExpiry: "2027-01-01" };
  it("requires an explicit choice and validates prospective coverage details", () => {
    expect(validateRentToOwnInsurance({})).toMatch(/whether/);
    expect(validateRentToOwnInsurance(valid, "2026-12-22")).toBeNull();
    expect(validateRentToOwnInsurance({ ...valid, insuranceExpiry: "2026-02-30" }, "2026-01-01")).toMatch(/expiration/);
    expect(validateRentToOwnInsurance({ ...valid, insurancePolicyLastFour: "123" }, "2026-12-22")).toMatch(/four/);
    expect(validateRentToOwnInsurance({ ...valid, insuranceExpiry: "2026-12-21" }, "2026-12-22")).toMatch(/expiration/);
  });
  it("accepts an uninsured applicant for manual coverage review at the disclosed daily estimate", () => {
    expect(validateRentToOwnInsurance({ insuranceChoice: "needs_insurance" })).toBeNull();
    expect(RENT_TO_OWN_INSURANCE_DAILY_CENTS).toBe(2500);
  });
});
