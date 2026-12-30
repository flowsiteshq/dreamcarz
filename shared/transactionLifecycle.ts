export const TRANSACTION_REFERENCE_PREFIX = {
  rental: "DCR",
  purchase: "DCP",
} as const;

export const TRANSACTION_MEMBERSHIP_PLANS = [
  "free",
  "freedom",
  "plus",
  "pro",
  "elite",
  "silver",
  "gold",
  "black",
] as const;

export type TransactionType = keyof typeof TRANSACTION_REFERENCE_PREFIX;
export type TransactionMembershipPlan = (typeof TRANSACTION_MEMBERSHIP_PLANS)[number];

export const TRANSACTION_STATUSES = [
  "initiated", "profile_incomplete", "verification_pending", "manual_review", "eligibility_review",
  "payment_pending", "agreement_pending", "ready_for_pickup", "active_rental", "return_pending",
  "settlement_pending", "completed", "canceled", "declined",
] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

const allowedTransactionTransitions: Record<TransactionStatus, readonly TransactionStatus[]> = {
  initiated: ["profile_incomplete", "canceled"],
  profile_incomplete: ["verification_pending", "manual_review", "declined", "canceled"],
  verification_pending: ["eligibility_review", "manual_review", "declined", "canceled"],
  manual_review: ["profile_incomplete", "verification_pending", "eligibility_review", "payment_pending", "agreement_pending", "ready_for_pickup", "declined", "canceled"],
  eligibility_review: ["payment_pending", "manual_review", "declined", "canceled"],
  payment_pending: ["agreement_pending", "manual_review", "declined", "canceled"],
  agreement_pending: ["ready_for_pickup", "manual_review", "declined", "canceled"],
  ready_for_pickup: ["active_rental", "return_pending", "completed", "manual_review", "canceled"],
  active_rental: ["return_pending", "manual_review"],
  return_pending: ["settlement_pending", "manual_review"],
  settlement_pending: ["completed", "manual_review"],
  completed: [],
  canceled: [],
  declined: [],
};

export function canTransitionTransaction(from: string, to: string) {
  if (!TRANSACTION_STATUSES.includes(from as TransactionStatus) || !TRANSACTION_STATUSES.includes(to as TransactionStatus)) return false;
  return allowedTransactionTransitions[from as TransactionStatus].includes(to as TransactionStatus);
}

export function hasVehicleReleaseReadiness(input: {
  identityStatus: string;
  licenseStatus: string;
  eligibilityStatus: string;
  insuranceStatus: string;
  paymentStatus: string;
  agreementStatus: string;
}) {
  return input.identityStatus === "verified"
    && input.licenseStatus === "verified"
    && input.eligibilityStatus === "cleared"
    && input.insuranceStatus === "verified"
    && ["authorized", "paid"].includes(input.paymentStatus)
    && input.agreementStatus === "signed";
}

export const RENTAL_TRANSACTION_STEPS = [
  "vehicle",
  "dates",
  "profile",
  "contact_verification",
  "identity",
  "eligibility",
  "insurance",
  "additional_drivers",
  "membership",
  "pricing",
  "payment",
  "review",
  "agreement",
  "confirmation",
  "pickup",
  "active_rental",
  "return",
  "settlement",
] as const;

export const PURCHASE_TRANSACTION_STEPS = [
  "vehicle",
  "profile",
  "identity",
  "trade_in",
  "payment_path",
  "financing",
  "down_payment",
  "insurance",
  "review",
  "agreement",
  "confirmation",
  "delivery",
] as const;

export const CUSTOMER_PROFILE_REVERIFICATION_RULES = [
  "A profile is reused only for the authenticated account that created it.",
  "Identity and driver-license results must be rechecked before a vehicle release when their provider status, expiration, legal requirement, or risk review requires it.",
  "A withdrawn identity or biometric consent stops automated verification and routes the transaction to manual review or cancellation.",
  "Payment authorization, insurance evidence, pricing, agreement version, condition records, pickup, return, and settlement remain transaction-specific.",
] as const;

export const APPROVED_TRANSACTION_VEHICLES = {
  "2024-chevrolet-malibu-gray": {
    vehicleName: "2024 Chevrolet Malibu",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/ogLykrxMFWpmsTbU.png",
  },
  "2022-chevrolet-traverse-white": {
    vehicleName: "2022 Chevrolet Traverse",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/uLwJSHBxRyWslZQQ.png",
  },
  "2024-ford-fusion-gray": {
    vehicleName: "2024 Ford Fusion",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/qRKjtXjkrFUfxMqh.png",
  },
  "2020-chevrolet-traverse-gray": {
    vehicleName: "2020 Chevrolet Traverse",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/mFFrLJBzyJWqricP.png",
  },
  "2019-chevrolet-malibu-black": {
    vehicleName: "2019 Chevrolet Malibu",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/njSpzrWxcQZbiWBb.png",
  },
  "2015-ford-taurus-gray": {
    vehicleName: "2015 Ford Taurus",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/BDcxxQLQxENUVvqj.png",
  },
  "2020-chevrolet-equinox-gray": {
    vehicleName: "2020 Chevrolet Equinox",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/QuCANehFYgQjJKfm.png",
  },
  "2020-chevrolet-equinox-black": {
    vehicleName: "2020 Chevrolet Equinox",
    image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/TAiKEadRDaSWeYcf.png",
  },
  "2022-chevrolet-traverse-white-unit-2": { vehicleName: "2022 Chevrolet Traverse", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/ibNpYLtoMWyXtPYw.png" },
  "2017-ford-fusion-silver": { vehicleName: "2017 Ford Fusion", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/MJscoVpsHBOwqjYM.png" },
  "2020-chevrolet-traverse-silver-unit-2": { vehicleName: "2020 Chevrolet Traverse", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/EFLRddTiajWoQmmp.png" },
  "2017-buick-lacrosse-white": { vehicleName: "2017 Buick LaCrosse", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/ggykZyKcfAvaeDoj.png" },
  "2021-nissan-rogue-white": { vehicleName: "2021 Nissan Rogue", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/GYAvvZnLmaGvpgfs.png" },
  "2017-gmc-acadia-silver": { vehicleName: "2017 GMC Acadia", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/WCXSwGUMEeKTyfbX.png" },
  "2020-buick-enclave-black": { vehicleName: "2020 Buick Enclave", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/WTcVGAqmVazArBBX.png" },
  "2017-chevrolet-tahoe-gray": { vehicleName: "2017 Chevrolet Tahoe", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/CTgaDpgPRgxUhEIe.png" },
  "2019-chevrolet-impala-silver": { vehicleName: "2019 Chevrolet Impala", image: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/gzRvLaQjOrkVkUDO.png" },
  "2018-volkswagen-jetta-gray": {
    vehicleName: "2018 Volkswagen Jetta",
    image: "/fleet/2018-volkswagen-jetta-gray.webp",
  },
} as const;

export type ApprovedTransactionVehicleId = keyof typeof APPROVED_TRANSACTION_VEHICLES;

export function isApprovedTransactionVehicle(vehicleId: string): vehicleId is ApprovedTransactionVehicleId {
  return vehicleId in APPROVED_TRANSACTION_VEHICLES;
}

export function getTransactionSteps(transactionType: TransactionType) {
  return transactionType === "rental" ? RENTAL_TRANSACTION_STEPS : PURCHASE_TRANSACTION_STEPS;
}

export function isTransactionStep(transactionType: TransactionType, value: string) {
  return getTransactionSteps(transactionType).includes(value as never);
}

export function nextCustomerTransactionStep(transactionType: TransactionType, currentStep: string, purchasePaymentPath?: string | null) {
  const rentalNext: Record<string, string> = {
    dates: "profile",
    profile: "contact_verification",
    contact_verification: "identity",
    identity: "eligibility",
    eligibility: "insurance",
    insurance: "additional_drivers",
    additional_drivers: "membership",
    membership: "pricing",
    pricing: "payment",
    payment: "review",
  };
  const purchaseNext: Record<string, string> = {
    profile: "identity",
    identity: "trade_in",
    trade_in: "payment_path",
    payment_path: purchasePaymentPath === "finance" ? "financing" : "down_payment",
    down_payment: "insurance",
    insurance: "review",
  };
  return (transactionType === "rental" ? rentalNext : purchaseNext)[currentStep] ?? null;
}

export function canReuseProfileVerification(input: {
  identityStatus?: string | null;
  licenseStatus?: string | null;
  verificationExpiresAt?: Date | null;
  hasWithdrawnConsent: boolean;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  return input.identityStatus === "verified"
    && input.licenseStatus === "verified"
    && Boolean(input.verificationExpiresAt && input.verificationExpiresAt > now)
    && !input.hasWithdrawnConsent;
}

export function initialTransactionLifecycle(transactionType: TransactionType) {
  return transactionType === "rental"
    ? { status: "profile_incomplete" as const, currentStep: "dates", insuranceStatus: "pending" as const, paymentStatus: "pending" as const, agreementStatus: "draft" as const, pickupStatus: "pending" as const, activeRentalStatus: "pending" as const, returnStatus: "pending" as const, settlementStatus: "pending" as const, deliveryStatus: "not_applicable" as const }
    : { status: "profile_incomplete" as const, currentStep: "profile", insuranceStatus: "pending" as const, paymentStatus: "pending" as const, agreementStatus: "draft" as const, pickupStatus: "not_applicable" as const, activeRentalStatus: "not_applicable" as const, returnStatus: "not_applicable" as const, settlementStatus: "not_applicable" as const, deliveryStatus: "pending" as const };
}

export function transactionStepForStatus(transactionType: TransactionType, status: TransactionStatus, currentStep: string) {
  if (status === "profile_incomplete") return "profile";
  if (status === "verification_pending") return "identity";
  if (status === "eligibility_review") return "eligibility";
  if (status === "payment_pending") return transactionType === "rental" ? "payment" : "down_payment";
  if (status === "agreement_pending") return "agreement";
  if (status === "ready_for_pickup") return transactionType === "rental" ? "pickup" : "delivery";
  if (status === "active_rental") return "active_rental";
  if (status === "return_pending") return transactionType === "rental" ? "return" : "delivery";
  if (status === "settlement_pending") return "settlement";
  if (status === "completed") return transactionType === "rental" ? "settlement" : "delivery";
  return currentStep;
}
