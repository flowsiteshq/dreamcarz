import { readApplicationRentalPlan } from "./applicationRentalPlan";

export const RENTAL_ONBOARDING_STEPS = [
  {
    id: "welcome",
    number: 1,
    title: "Your rental profile",
    description: "Confirm the personal information used to manage your DreamCarz rental account.",
  },
  {
    id: "driving",
    number: 2,
    title: "Driving eligibility",
    description: "Provide your license jurisdiction, expiration date, and driving experience.",
  },
  {
    id: "identity",
    number: 3,
    title: "Identity verification",
    description: "Capture your driver's license and complete the Amazon Face Liveness camera check for secure verification.",
  },
  {
    id: "preferences",
    number: 4,
    title: "Your driving preferences",
    description: "Tell us the vehicle types and driving experiences you are interested in.",
  },
  {
    id: "review",
    number: 5,
    title: "Review & submit",
    description: "Review your rental application and authorize DreamCarz to process it.",
  },
] as const;

export type RentalOnboardingStepId = (typeof RENTAL_ONBOARDING_STEPS)[number]["id"];

export const RENTAL_APPLICATION_STATUSES = [
  "not_started",
  "in_progress",
  "submitted",
  "under_review",
  "approved",
  "needs_attention",
  "declined",
] as const;

export type RentalApplicationStatus = (typeof RENTAL_APPLICATION_STATUSES)[number];

export const RENTAL_APPLICATION_TRANSITIONS: Record<RentalApplicationStatus, RentalApplicationStatus[]> = {
  not_started: ["in_progress"],
  in_progress: ["submitted", "under_review"],
  submitted: ["under_review", "needs_attention", "declined"],
  under_review: ["approved", "needs_attention", "declined"],
  approved: ["needs_attention"],
  needs_attention: ["in_progress", "under_review", "declined"],
  declined: ["in_progress"],
};

export function isAllowedRentalApplicationTransition(
  from: RentalApplicationStatus,
  to: RentalApplicationStatus,
) {
  return RENTAL_APPLICATION_TRANSITIONS[from].includes(to);
}

export const IDENTITY_VERIFICATION_STATUSES = [
  "not_started",
  "documents_uploaded",
  "pending_review",
  "verified",
  "manual_review",
  "failed",
] as const;

export type IdentityVerificationStatus = (typeof IDENTITY_VERIFICATION_STATUSES)[number];

export const RENTAL_DOCUMENT_TYPES = [
  "license_front",
  "license_back",
  "live_selfie",
] as const;

export type RentalDocumentType = (typeof RENTAL_DOCUMENT_TYPES)[number];

export const RENTAL_ONBOARDING_REQUIREMENTS = {
  minimumAge: 21,
  acceptedImageTypes: ["image/jpeg", "image/png", "image/webp"],
  maxDocumentBytes: 6 * 1024 * 1024,
  requiredDocuments: ["license_front", "live_selfie"] as const,
  requiredConsents: ["identityConsent", "rentalTermsConsent"] as const,
} as const;

export const RENTAL_CONSENT_COPY = {
  identity:
    "I authorize DreamCarz to securely process my driver's license image and Amazon Face Liveness result solely to verify my identity and rental eligibility. I understand that identity verification may require manual review.",
  rentalTerms:
    "I confirm that the information in this rental application is accurate and agree to the DreamCarz rental terms, vehicle-use rules, and privacy policy.",
} as const;

// Rent-to-own insurance intake is separate from an actual coverage decision.
export const RENT_TO_OWN_INSURANCE_DAILY_CENTS = 2500;

export type RentToOwnInsuranceChoice = "own_insurance" | "needs_insurance";

export function validateRentToOwnInsurance(input: {
  insuranceChoice?: RentToOwnInsuranceChoice | null;
  insuranceCarrier?: string | null;
  insurancePolicyLastFour?: string | null;
  insuranceExpiry?: string | null;
}, today = new Date().toISOString().slice(0, 10)): string | null {
  if (!input.insuranceChoice) return "Tell us whether you have auto insurance.";
  if (input.insuranceChoice === "needs_insurance") return null;
  if (!input.insuranceCarrier?.trim()) return "Enter your insurance carrier.";
  const policyLastFour = (input.insurancePolicyLastFour ?? "").replace(/[^A-Za-z0-9]/g, "").slice(-4);
  if (!/^[A-Za-z0-9]{4}$/.test(policyLastFour)) return "Enter the last four characters of your insurance policy number.";
  const expiry = input.insuranceExpiry ?? "";
  const parsed = new Date(expiry + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== expiry || expiry < today) {
    return "Enter a current insurance policy expiration date.";
  }
  return null;
}

export const RTO_DEPOSIT_CENTS = 30000;

type RentToOwnDepositRecord = {
  depositConsentAt?: Date | string | null;
  depositHoldVerifiedAt?: Date | string | null;
  depositCheckoutSku?: string | null;
  depositAttemptPending?: boolean;
  pickupDepositMethod?: string | null;
  depositAmountCents?: number | null;
  agreementStatus?: string | null;
  rentalPlanSnapshot?: string | null;
};

// Use the persisted application on the server. Customers may only confirm this amount.
// Quotes on unsigned, uncommitted drafts must be refreshed at today's standard deposit.
export function rentToOwnDepositCents(app?: RentToOwnDepositRecord | null): number {
  if (app?.depositConsentAt || app?.depositHoldVerifiedAt || app?.depositCheckoutSku ||
      app?.depositAttemptPending || app?.pickupDepositMethod) {
    return app.depositAmountCents ?? RTO_DEPOSIT_CENTS;
  }
  if (app?.agreementStatus === "signed") {
    return readApplicationRentalPlan(app.rentalPlanSnapshot)?.depositCents ?? RTO_DEPOSIT_CENTS;
  }
  return RTO_DEPOSIT_CENTS;
}

export const RTO_APPLICATION_POLICY = "No credit check is required to apply for rent-to-own.";
export function rtoDepositConsent(cents: number = RTO_DEPOSIT_CENTS) {
  return `I authorize a $${cents / 100} temporary card hold for the security deposit. This does not authorize a purchase or an immediate charge. My available card balance may be reduced until the authorization expires or is released. DreamCarz will confirm the deposit terms and any release conditions separately.`;
}

export function rtoDailyInsuranceConsent(cents: number = RTO_DEPOSIT_CENTS) {
  return `I authorize DreamCarz to store my payment method securely with CoCard and charge $${RENT_TO_OWN_INSURANCE_DAILY_CENTS / 100} USD for each day of confirmed DreamCarz-arranged insurance coverage while my vehicle is in use. Billing starts only after confirmed coverage and pickup and stops when the vehicle is returned, replacement insurance is verified, or coverage ends. This is separate from the $${cents / 100} temporary authorization hold. No insurance payment is taken during this application.`;
}

export const RTO_DEPOSIT_CONSENT = rtoDepositConsent();
export const RTO_DAILY_INSURANCE_CONSENT = rtoDailyInsuranceConsent();
