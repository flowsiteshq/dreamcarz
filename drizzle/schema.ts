import { boolean, index, int, mediumtext, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ── Direct DreamCarz Authentication ─────────────────────────────────────────

export const userCredentials = mysqlTable("user_credentials", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const authSessions = mysqlTable("auth_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Single-use password recovery tokens; only a hash is stored. */
export const passwordResetTokens = mysqlTable("password_reset_tokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Guest and member appointments and their staff-managed scheduling status. */
export const appointments = mysqlTable("appointments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  appointmentType: mysqlEnum("appointmentType", ["rental_consultation", "rent_to_own_consultation", "vehicle_viewing", "pickup_or_return", "verification_help", "service_appointment", "account_support"]).notNull(),
  locationCode: mysqlEnum("locationCode", ["lanham_md", "houston_tx"]).notNull(),
  appointmentDate: varchar("appointmentDate", { length: 10 }).notNull(),
  appointmentTime: varchar("appointmentTime", { length: 5 }).notNull(),
  timezone: varchar("timezone", { length: 64 }).notNull(),
  durationMinutes: int("durationMinutes").default(30).notNull(),
  slotKey: varchar("slotKey", { length: 64 }),
  contactName: varchar("contactName", { length: 160 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }).notNull(),
  contactPhone: varchar("contactPhone", { length: 32 }).notNull(),
  notes: text("notes"),
  smsAppointmentConsent: boolean("smsAppointmentConsent").default(false).notNull(),
  smsMarketingConsent: boolean("smsMarketingConsent").default(false).notNull(),
  smsConsentVersion: varchar("smsConsentVersion", { length: 32 }),
  smsConsentRecordedAt: timestamp("smsConsentRecordedAt"),
  status: mysqlEnum("status", ["requested", "confirmed", "completed", "cancelled", "reschedule_requested", "no_show"]).default("requested").notNull(),
  adminNote: text("adminNote"),
  reviewedByUserId: int("reviewedByUserId"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("appointments_active_slot_unique").on(table.slotKey),
  index("appointments_user_date_idx").on(table.userId, table.appointmentDate),
  index("appointments_status_date_idx").on(table.status, table.appointmentDate),
]);

/** Requests for staff/admin access, reviewed by the super administrator. */
export const adminAccessRequests = mysqlTable("admin_access_requests", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  reason: text("reason"),
  status: mysqlEnum("status", ["pending", "approved", "denied", "restricted"]).default("pending").notNull(),
  reviewedByUserId: int("reviewedByUserId"),
  reviewedAt: timestamp("reviewedAt"),
  reviewNote: text("reviewNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("admin_access_requests_email_status_idx").on(table.email, table.status)]);

/** Provider identity references only; Google access and refresh tokens are never stored. */
export const googleOAuthIdentities = mysqlTable("google_oauth_identities", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  googleSubject: varchar("googleSubject", { length: 255 }).notNull().unique(),
  emailAtLink: varchar("emailAtLink", { length: 320 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
}, (table) => [uniqueIndex("google_oauth_identity_user_unique").on(table.userId)]);

// ── DreamCarz OS access, membership, eligibility, and wallet foundations ───

/**
 * Named role assignments expand the original user/admin distinction without
 * changing existing account access. The legacy users.role field remains the
 * compatibility bridge until all staff accounts receive explicit assignments.
 */
export const userRoleAssignments = mysqlTable("user_role_assignments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  role: mysqlEnum("role", ["customer", "associate", "fleet_partner", "investor", "operations", "support", "manager", "administrator"]).notNull(),
  assignedByUserId: int("assignedByUserId"),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  revokedAt: timestamp("revokedAt"),
}, (table) => [uniqueIndex("user_role_assignment_unique").on(table.userId, table.role)]);

/** Immutable administrative history for a granted, restored, or revoked operational role. */
export const roleAssignmentEvents = mysqlTable("role_assignment_events", {
  id: int("id").autoincrement().primaryKey(),
  roleAssignmentId: int("roleAssignmentId").notNull(),
  targetUserId: int("targetUserId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  role: mysqlEnum("role", ["customer", "associate", "fleet_partner", "investor", "operations", "support", "manager", "administrator"]).notNull(),
  eventType: mysqlEnum("eventType", ["role_granted", "role_restored", "role_revoked"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("role_assignment_events_target_created_idx").on(table.targetUserId, table.createdAt)]);

/**
 * Investor workspace records are intentionally limited to preliminary,
 * approval-gated opportunity information. They do not accept investments,
 * process payments, issue securities, calculate actual distributions, or
 * create any ownership interest.
 */
export const investmentOpportunities = mysqlTable("investment_opportunities", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 160 }).notNull(),
  targetRaiseCents: int("targetRaiseCents").notNull(),
  status: mysqlEnum("status", ["draft", "pending_approval", "closed"]).default("pending_approval").notNull(),
  monthlyDistributableProfitCents: int("monthlyDistributableProfitCents"),
  reportingAsOf: timestamp("reportingAsOf"),
  legalApprovalReference: varchar("legalApprovalReference", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** A non-binding investor indication of interest; no transfer of money or equity occurs here. */
export const investmentInterestIndications = mysqlTable("investment_interest_indications", {
  id: int("id").autoincrement().primaryKey(),
  opportunityId: int("opportunityId").notNull(),
  userId: int("userId").notNull(),
  indicatedAmountCents: int("indicatedAmountCents").notNull(),
  status: mysqlEnum("status", ["draft", "submitted", "withdrawn"]).default("draft").notNull(),
  submittedAt: timestamp("submittedAt"),
  withdrawnAt: timestamp("withdrawnAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("investment_interest_opportunity_user_unique").on(table.opportunityId, table.userId),
  index("investment_interest_user_status_idx").on(table.userId, table.status),
]);

/** Monthly figures become visible to investors only after an authorized administrator publishes them. */
export const investmentOpportunityReports = mysqlTable("investment_opportunity_reports", {
  id: int("id").autoincrement().primaryKey(),
  opportunityId: int("opportunityId").notNull(),
  periodMonth: varchar("periodMonth", { length: 7 }).notNull(),
  grossRevenueCents: int("grossRevenueCents"),
  distributableProfitCents: int("distributableProfitCents"),
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  sourceReference: varchar("sourceReference", { length: 255 }),
  publishedByUserId: int("publishedByUserId"),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("investment_report_opportunity_period_unique").on(table.opportunityId, table.periodMonth),
  index("investment_report_opportunity_status_idx").on(table.opportunityId, table.status),
]);

/** Configurable memberships are deliberately unseeded until approved plans and benefits are supplied. */
export const membershipPlans = mysqlTable("membership_plans", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  enrollmentFeeCents: int("enrollmentFeeCents"),
  monthlyFeeCents: int("monthlyFeeCents"),
  isActive: boolean("isActive").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Approved effective-dated master configuration versions; financial effects require separate settled source events. */
export const masterProgramConfigurations = mysqlTable("master_program_configurations", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 96 }).notNull().unique(),
  version: varchar("version", { length: 32 }).notNull(),
  sourceLabel: varchar("sourceLabel", { length: 255 }).notNull(),
  effectiveStart: timestamp("effectiveStart").notNull(),
  effectiveEnd: timestamp("effectiveEnd"),
  status: mysqlEnum("status", ["draft", "active", "retired"]).default("draft").notNull(),
  faceValueDcpPerDollar: int("faceValueDcpPerDollar").notNull(),
  standardWalletEarnRatePerEligibleDollar: int("standardWalletEarnRatePerEligibleDollar").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("master_program_config_status_effective_idx").on(table.status, table.effectiveStart)]);

/** Plan values are versioned configuration, not a customer membership enrollment or payment record. */
export const membershipPlanConfigurations = mysqlTable("membership_plan_configurations", {
  id: int("id").autoincrement().primaryKey(),
  masterProgramConfigurationId: int("masterProgramConfigurationId").notNull(),
  planCode: varchar("planCode", { length: 32 }).notNull(),
  planName: varchar("planName", { length: 80 }).notNull(),
  displayOrder: int("displayOrder").notNull(),
  enrollmentFeeCents: int("enrollmentFeeCents").notNull(),
  monthlyFeeCents: int("monthlyFeeCents").notNull(),
  startingDcpr: int("startingDcpr").notNull(),
  membershipMultiplier: int("membershipMultiplier").notNull(),
  vehicleAccessLabel: varchar("vehicleAccessLabel", { length: 160 }).notNull(),
  asLowDailyRateCents: int("asLowDailyRateCents").notNull(),
  dcpPerDay: int("dcpPerDay").notNull(),
  walletCodes: varchar("walletCodes", { length: 160 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("membership_plan_config_version_code_unique").on(table.masterProgramConfigurationId, table.planCode)]);

/** Vehicle subscription economics are effective-dated operational configuration, never an automatic customer quote. */
export const vehicleSubscriptionRateCards = mysqlTable("vehicle_subscription_rate_cards", {
  id: int("id").autoincrement().primaryKey(),
  masterProgramConfigurationId: int("masterProgramConfigurationId").notNull(),
  vehicleId: varchar("vehicleId", { length: 96 }).notNull(),
  membershipPlanCode: varchar("membershipPlanCode", { length: 32 }),
  termMonths: int("termMonths").notNull(),
  monthlyBaseCents: int("monthlyBaseCents").notNull(),
  includedMilesPerMonth: int("includedMilesPerMonth").notNull(),
  includedDaysPerMonth: int("includedDaysPerMonth").notNull(),
  monthlyDcpCap: int("monthlyDcpCap").notNull(),
  depositCents: int("depositCents"),
  coverageConfiguration: varchar("coverageConfiguration", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["draft", "approved", "paused", "retired"]).default("draft").notNull(),
  effectiveStart: timestamp("effectiveStart").notNull(),
  effectiveEnd: timestamp("effectiveEnd"),
  createdByUserId: int("createdByUserId").notNull(),
  approvedByUserId: int("approvedByUserId"),
  approvedAt: timestamp("approvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("subscription_rate_card_version_vehicle_term_unique").on(table.masterProgramConfigurationId, table.vehicleId, table.termMonths, table.effectiveStart),
  index("subscription_rate_card_vehicle_status_effective_idx").on(table.vehicleId, table.status, table.effectiveStart),
]);

/** Append-only administrator history for subscription rate-card creation and status transitions. */
export const subscriptionRateCardEvents = mysqlTable("subscription_rate_card_events", {
  id: int("id").autoincrement().primaryKey(),
  subscriptionRateCardId: int("subscriptionRateCardId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  fromStatus: varchar("fromStatus", { length: 32 }),
  toStatus: varchar("toStatus", { length: 32 }),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("subscription_rate_card_event_card_created_idx").on(table.subscriptionRateCardId, table.createdAt)]);

/** Wallet definitions govern permitted future ledger behavior; they do not create balances by themselves. */
export const dcpWalletDefinitions = mysqlTable("dcp_wallet_definitions", {
  id: int("id").autoincrement().primaryKey(),
  masterProgramConfigurationId: int("masterProgramConfigurationId").notNull(),
  walletCode: varchar("walletCode", { length: 8 }).notNull(),
  walletName: varchar("walletName", { length: 120 }).notNull(),
  minimumTier: varchar("minimumTier", { length: 32 }).notNull(),
  earnMultiplier: int("earnMultiplier").notNull(),
  primaryUse: varchar("primaryUse", { length: 255 }).notNull(),
  redemptionPriority: int("redemptionPriority").notNull(),
  guardrail: varchar("guardrail", { length: 512 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("dcp_wallet_definition_version_code_unique").on(table.masterProgramConfigurationId, table.walletCode)]);

/** Append-only DCP transaction records. A configuration row alone can never write this ledger. */
export const dcpLedgerEntries = mysqlTable("dcp_ledger_entries", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 64 }).notNull().unique(),
  userId: int("userId").notNull(),
  walletCode: varchar("walletCode", { length: 8 }).notNull(),
  transactionType: mysqlEnum("transactionType", ["earn", "use", "hold", "release", "expire", "reverse", "adjust"]).notNull(),
  status: mysqlEnum("status", ["pending", "posted", "reversed", "voided"]).default("pending").notNull(),
  sourceType: varchar("sourceType", { length: 96 }).notNull(),
  sourceId: varchar("sourceId", { length: 160 }).notNull(),
  points: int("points").notNull(),
  ruleVersion: varchar("ruleVersion", { length: 64 }).notNull(),
  reasonCode: varchar("reasonCode", { length: 96 }),
  linkedEntryId: int("linkedEntryId"),
  createdByUserId: int("createdByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  postedAt: timestamp("postedAt"),
}, (table) => [index("dcp_ledger_user_wallet_created_idx").on(table.userId, table.walletCode, table.createdAt), index("dcp_ledger_source_idx").on(table.sourceType, table.sourceId)]);

export const membershipBenefits = mysqlTable("membership_benefits", {
  id: int("id").autoincrement().primaryKey(),
  membershipPlanId: int("membershipPlanId").notNull(),
  benefitType: mysqlEnum("benefitType", ["vehicle_access", "rental_discount", "deposit_adjustment", "rental_credit", "delivery_credit", "upgrade_priority", "partner_benefit", "other"]).notNull(),
  label: varchar("label", { length: 160 }).notNull(),
  configuration: text("configuration").notNull(),
  isActive: boolean("isActive").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const customerMemberships = mysqlTable("customer_memberships", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  membershipPlanId: int("membershipPlanId").notNull(),
  status: mysqlEnum("status", ["pending", "active", "paused", "canceled", "expired"]).default("pending").notNull(),
  startsAt: timestamp("startsAt"),
  endsAt: timestamp("endsAt"),
  providerSubscriptionReference: varchar("providerSubscriptionReference", { length: 160 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const membershipEvents = mysqlTable("membership_events", {
  id: int("id").autoincrement().primaryKey(),
  customerMembershipId: int("customerMembershipId").notNull(),
  actorUserId: int("actorUserId"),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  previousStatus: varchar("previousStatus", { length: 48 }),
  nextStatus: varchar("nextStatus", { length: 48 }),
  note: text("note"),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * A specific assessment is bound to a transaction. It records a human or
 * provider-supported eligibility outcome without assigning fraud labels.
 */
export const transactionEligibilityAssessments = mysqlTable("transaction_eligibility_assessments", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull().unique(),
  status: mysqlEnum("status", ["pending", "cleared", "manual_review", "unable_to_proceed"]).default("pending").notNull(),
  ruleSnapshot: text("ruleSnapshot"),
  decisionReason: text("decisionReason"),
  reviewedByUserId: int("reviewedByUserId"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Administrator-controlled policy versions document eligibility checks; they never auto-approve a transaction. */
export const eligibilityPolicies = mysqlTable("eligibility_policies", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  version: varchar("version", { length: 64 }).notNull(),
  scope: mysqlEnum("scope", ["all_rentals", "entry", "mid_range", "elite", "specific_vehicle"]).default("all_rentals").notNull(),
  vehicleId: varchar("vehicleId", { length: 96 }),
  status: mysqlEnum("status", ["draft", "active", "retired"]).default("draft").notNull(),
  ruleConfiguration: text("ruleConfiguration").notNull(),
  approvalReference: varchar("approvalReference", { length: 255 }),
  createdByUserId: int("createdByUserId").notNull(),
  activatedByUserId: int("activatedByUserId"),
  activatedAt: timestamp("activatedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const eligibilityPolicyEvents = mysqlTable("eligibility_policy_events", {
  id: int("id").autoincrement().primaryKey(),
  eligibilityPolicyId: int("eligibilityPolicyId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  fromStatus: varchar("fromStatus", { length: 32 }),
  toStatus: varchar("toStatus", { length: 32 }),
  note: text("note"),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Administrator-governed DCP policy versions. These rules do not create balances, redemptions, or monetary conversions. */
export const dcpProgramPolicies = mysqlTable("dcp_program_policies", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  version: varchar("version", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["draft", "active", "retired"]).default("draft").notNull(),
  earningRules: text("earningRules").notNull(),
  expirationRules: text("expirationRules").notNull(),
  redemptionRules: text("redemptionRules").notNull(),
  approvalReference: varchar("approvalReference", { length: 255 }),
  createdByUserId: int("createdByUserId").notNull(),
  activatedByUserId: int("activatedByUserId"),
  activatedAt: timestamp("activatedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Append-only administrative history for DCP policy drafts, activation, and retirement. */
export const dcpProgramPolicyEvents = mysqlTable("dcp_program_policy_events", {
  id: int("id").autoincrement().primaryKey(),
  dcpProgramPolicyId: int("dcpProgramPolicyId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  fromStatus: varchar("fromStatus", { length: 32 }),
  toStatus: varchar("toStatus", { length: 32 }),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** One wallet per customer; all value movement is represented by append-only ledger entries. */
export const walletAccounts = mysqlTable("wallet_accounts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  status: mysqlEnum("status", ["active", "restricted", "closed"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const walletLedgerEntries = mysqlTable("wallet_ledger_entries", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 48 }).notNull().unique(),
  walletAccountId: int("walletAccountId").notNull(),
  userId: int("userId").notNull(),
  transactionId: int("transactionId"),
  entryType: mysqlEnum("entryType", ["credit", "debit", "deposit_hold", "deposit_release", "refund", "promotion", "membership_credit", "referral_credit", "adjustment"]).notNull(),
  status: mysqlEnum("status", ["pending", "posted", "reversed", "voided"]).default("pending").notNull(),
  amountCents: int("amountCents").notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  providerReference: varchar("providerReference", { length: 160 }),
  receiptKey: varchar("receiptKey", { length: 512 }),
  createdByUserId: int("createdByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  postedAt: timestamp("postedAt"),
  reversedAt: timestamp("reversedAt"),
});

/** Channel preferences are opt-in records; external channels stay disabled until a provider is intentionally configured. */
export const communicationPreferences = mysqlTable("communication_preferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  emailEnabled: boolean("emailEnabled").default(false).notNull(),
  smsEnabled: boolean("smsEnabled").default(false).notNull(),
  pushEnabled: boolean("pushEnabled").default(false).notNull(),
  transactionalInAppEnabled: boolean("transactionalInAppEnabled").default(true).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Private, account-bound in-app notices for transactional and operational updates. */
export const customerNotifications = mysqlTable("customer_notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  category: mysqlEnum("category", ["transaction", "membership", "wallet", "vehicle", "incident", "support", "account", "other"]).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  body: text("body").notNull(),
  actionPath: varchar("actionPath", { length: 512 }),
  relatedTransactionId: int("relatedTransactionId"),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Delivery attempts record channel and outcome only; providers and message secrets are never stored in this table. */
export const communicationEvents = mysqlTable("communication_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  notificationId: int("notificationId"),
  channel: mysqlEnum("channel", ["in_app", "email", "sms", "push"]).notNull(),
  status: mysqlEnum("status", ["queued", "delivered", "failed", "suppressed", "read"]).default("queued").notNull(),
  providerReference: varchar("providerReference", { length: 160 }),
  detail: varchar("detail", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Account-owned requests keep general member support separate from vehicle evidence and payment records. */
export const supportRequests = mysqlTable("support_requests", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 32 }).notNull().unique(),
  userId: int("userId").notNull(),
  category: mysqlEnum("category", ["general", "account", "membership", "reservation", "transaction", "payment", "vehicle", "incident", "other"]).default("general").notNull(),
  urgency: mysqlEnum("urgency", ["standard", "urgent"]).default("standard").notNull(),
  status: mysqlEnum("status", ["submitted", "under_review", "resolved", "closed"]).default("submitted").notNull(),
  subject: varchar("subject", { length: 160 }).notNull(),
  description: text("description").notNull(),
  relatedTransactionId: int("relatedTransactionId"),
  assignedToUserId: int("assignedToUserId"),
  customerUpdate: text("customerUpdate"),
  internalNote: text("internalNote"),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Append-only support events preserve the member-visible update separately from internal operations notes. */
export const supportRequestEvents = mysqlTable("support_request_events", {
  id: int("id").autoincrement().primaryKey(),
  supportRequestId: int("supportRequestId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  fromStatus: varchar("fromStatus", { length: 32 }),
  toStatus: varchar("toStatus", { length: 32 }),
  customerUpdate: text("customerUpdate"),
  internalNote: text("internalNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ── DreamCarz OS rental and purchase transaction engine ────────────────────

/** Planned journey details remain outside the core transaction so saved requests can change safely. */
export const transactionSchedules = mysqlTable("transaction_schedules", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull().unique(),
  requestedStartAt: timestamp("requestedStartAt"),
  requestedEndAt: timestamp("requestedEndAt"),
  pickupMethod: mysqlEnum("pickupMethod", ["not_selected", "pickup", "delivery"]).default("not_selected").notNull(),
  pickupLocation: varchar("pickupLocation", { length: 255 }),
  deliveryAddress: text("deliveryAddress"),
  customerNotes: text("customerNotes"),
  scheduledHandoffAt: timestamp("scheduledHandoffAt"),
  estimatedArrivalAt: timestamp("estimatedArrivalAt"),
  assignedDriverName: varchar("assignedDriverName", { length: 160 }),
  handoffStatus: mysqlEnum("handoffStatus", ["not_scheduled", "scheduled", "en_route", "arrived", "customer_verified", "completed", "missed", "cancelled"]).default("not_scheduled").notNull(),
  handoffNotes: text("handoffNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** A quote is an immutable review artifact, not an automatic calculation or a promise of final terms. */
export const transactionQuotes = mysqlTable("transaction_quotes", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  version: int("version").notNull(),
  status: mysqlEnum("status", ["draft", "approved", "superseded", "expired", "declined"]).default("draft").notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  totalDueNowCents: int("totalDueNowCents"),
  conditionalTotalCents: int("conditionalTotalCents"),
  validUntil: timestamp("validUntil"),
  approvedByUserId: int("approvedByUserId"),
  approvedAt: timestamp("approvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("transaction_quote_version_unique").on(table.transactionId, table.version)]);

export const transactionQuoteLines = mysqlTable("transaction_quote_lines", {
  id: int("id").autoincrement().primaryKey(),
  transactionQuoteId: int("transactionQuoteId").notNull(),
  lineType: mysqlEnum("lineType", ["base_rental", "membership_discount", "tax", "fee", "protection", "deposit_authorization", "credit", "purchase_price", "trade_in_credit", "down_payment", "other"]).notNull(),
  label: varchar("label", { length: 160 }).notNull(),
  amountCents: int("amountCents").notNull(),
  isConditional: boolean("isConditional").default(false).notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Pricing rules are controlled operational records. They never change a customer quote automatically. */
export const pricingRules = mysqlTable("pricing_rules", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  scope: mysqlEnum("scope", ["rental", "purchase", "membership", "deposit", "delivery", "other"]).notNull(),
  status: mysqlEnum("status", ["draft", "approved", "paused", "archived"]).default("draft").notNull(),
  configuration: text("configuration").notNull(),
  createdByUserId: int("createdByUserId").notNull(),
  approvedByUserId: int("approvedByUserId"),
  approvedAt: timestamp("approvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Append-only pricing-rule history preserves management approvals, pauses, and archives. */
export const pricingRuleEvents = mysqlTable("pricing_rule_events", {
  id: int("id").autoincrement().primaryKey(),
  pricingRuleId: int("pricingRuleId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  fromStatus: varchar("fromStatus", { length: 32 }),
  toStatus: varchar("toStatus", { length: 32 }),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Links preserve the originating rental when a customer requests a purchase or vehicle swap. */
export const transactionLinks = mysqlTable("transaction_links", {
  id: int("id").autoincrement().primaryKey(),
  sourceTransactionId: int("sourceTransactionId").notNull(),
  targetTransactionId: int("targetTransactionId").notNull(),
  linkType: mysqlEnum("linkType", ["rent_to_buy", "swap"]).notNull(),
  status: mysqlEnum("status", ["requested", "under_review", "approved", "declined", "completed", "canceled"]).default("requested").notNull(),
  requestedByUserId: int("requestedByUserId").notNull(),
  reviewedByUserId: int("reviewedByUserId"),
  reviewNote: text("reviewNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("transaction_link_unique").on(table.sourceTransactionId, table.targetTransactionId, table.linkType)]);

// ── DreamCarz OS vehicle passports and fleet operations ─────────────────────

/** Internal operating record for one confirmed inventory vehicle. Sensitive VIN, plate, and acquisition details never appear in public inventory. */
export const vehiclePassports = mysqlTable("vehicle_passports", {
  id: int("id").autoincrement().primaryKey(),
  vehicleId: varchar("vehicleId", { length: 96 }).notNull().unique(),
  vehicleName: varchar("vehicleName", { length: 180 }).notNull(),
  acquisitionStatus: mysqlEnum("acquisitionStatus", ["not_recorded", "owned", "leased", "partner_managed", "retired"]).default("not_recorded").notNull(),
  readinessStatus: mysqlEnum("readinessStatus", ["not_ready", "inspection_due", "maintenance_due", "available", "reserved", "active_rental", "out_of_service", "retired"]).default("not_ready").notNull(),
  stockNumber: varchar("stockNumber", { length: 96 }),
  vinLast4: varchar("vinLast4", { length: 4 }),
  plateNumber: varchar("plateNumber", { length: 32 }),
  currentLocation: varchar("currentLocation", { length: 255 }),
  currentOdometer: int("currentOdometer"),
  fuelOrChargeLevel: varchar("fuelOrChargeLevel", { length: 80 }),
  acquisitionReference: varchar("acquisitionReference", { length: 160 }),
  insurancePolicyReference: varchar("insurancePolicyReference", { length: 160 }),
  registrationDocumentKey: varchar("registrationDocumentKey", { length: 512 }),
  insuranceDocumentKey: varchar("insuranceDocumentKey", { length: 512 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Immutable administrator activity timeline for a private Vehicle Passport; metadata excludes document keys and customer records. */
export const vehiclePassportActivityEvents = mysqlTable("vehicle_passport_activity_events", {
  id: int("id").autoincrement().primaryKey(),
  vehiclePassportId: int("vehiclePassportId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const vehicleOperationalInspections = mysqlTable("vehicle_operational_inspections", {
  id: int("id").autoincrement().primaryKey(),
  vehiclePassportId: int("vehiclePassportId").notNull(),
  transactionId: int("transactionId"),
  stage: mysqlEnum("stage", ["intake", "pre_rental", "pickup", "return", "post_rental", "periodic", "maintenance_release"]).notNull(),
  status: mysqlEnum("status", ["draft", "submitted", "reviewed", "needs_attention"]).default("draft").notNull(),
  odometerReading: int("odometerReading"),
  fuelOrChargeLevel: varchar("fuelOrChargeLevel", { length: 80 }),
  tireCondition: varchar("tireCondition", { length: 80 }),
  cleanliness: varchar("cleanliness", { length: 80 }),
  damageNotes: text("damageNotes"),
  reviewNote: text("reviewNote"),
  photoKeys: text("photoKeys"),
  inspectedByUserId: int("inspectedByUserId"),
  reviewedByUserId: int("reviewedByUserId"),
  inspectedAt: timestamp("inspectedAt"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const vehicleMaintenanceRecords = mysqlTable("vehicle_maintenance_records", {
  id: int("id").autoincrement().primaryKey(),
  vehiclePassportId: int("vehiclePassportId").notNull(),
  maintenanceType: mysqlEnum("maintenanceType", ["scheduled_service", "repair", "recall", "tire", "cleaning", "inspection_follow_up", "other"]).notNull(),
  status: mysqlEnum("status", ["planned", "scheduled", "in_progress", "completed", "deferred", "canceled"]).default("planned").notNull(),
  dueAt: timestamp("dueAt"),
  completedAt: timestamp("completedAt"),
  odometerAtService: int("odometerAtService"),
  vendorName: varchar("vendorName", { length: 160 }),
  workOrderReference: varchar("workOrderReference", { length: 160 }),
  invoiceDocumentKey: varchar("invoiceDocumentKey", { length: 512 }),
  notes: text("notes"),
  createdByUserId: int("createdByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const vehicleIncidentRecords = mysqlTable("vehicle_incident_records", {
  id: int("id").autoincrement().primaryKey(),
  vehiclePassportId: int("vehiclePassportId").notNull(),
  transactionId: int("transactionId"),
  incidentType: mysqlEnum("incidentType", ["collision", "mechanical", "damage", "theft", "towing", "ticket_or_impound", "roadside", "other"]).notNull(),
  severity: mysqlEnum("severity", ["standard", "urgent", "emergency"]).default("standard").notNull(),
  status: mysqlEnum("status", ["reported", "under_review", "assigned", "resolved", "closed"]).default("reported").notNull(),
  reportedLocation: varchar("reportedLocation", { length: 255 }),
  occurredAt: timestamp("occurredAt"),
  policeReportReference: varchar("policeReportReference", { length: 160 }),
  towReference: varchar("towReference", { length: 160 }),
  insuranceClaimReference: varchar("insuranceClaimReference", { length: 160 }),
  description: text("description").notNull(),
  photoKeys: text("photoKeys"),
  reportedByUserId: int("reportedByUserId"),
  resolvedByUserId: int("resolvedByUserId"),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ── Drive Network Referral Tracking ──────────────────────────────────────────

export const referralProfiles = mysqlTable("referral_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  referralCode: varchar("referralCode", { length: 32 }).notNull().unique(),
  rank: mysqlEnum("rank", ["associate", "driver", "road_captain", "fleet_director", "elite_executive", "dream_ambassador"]).default("associate").notNull(),
  totalEarned: int("totalEarned").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const referrals = mysqlTable("referrals", {
  id: int("id").autoincrement().primaryKey(),
  referrerId: int("referrerId").notNull(),
  referredId: int("referredId").notNull().unique(),
  level: int("level").default(1).notNull(),
  status: mysqlEnum("status", ["pending", "active", "inactive"]).default("pending").notNull(),
  bonusPaid: int("bonusPaid").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Non-financial milestone history for an Associate's own referral relationships. */
export const referralConversionEvents = mysqlTable("referral_conversion_events", {
  id: int("id").autoincrement().primaryKey(),
  referralId: int("referralId").notNull(),
  referrerUserId: int("referrerUserId").notNull(),
  referredUserId: int("referredUserId").notNull(),
  eventType: mysqlEnum("eventType", ["account_registered", "rental_started", "purchase_started"]).notNull(),
  sourceTransactionId: int("sourceTransactionId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("referral_conversion_transaction_unique").on(table.referralId, table.eventType, table.sourceTransactionId)]);

export const commissions = mysqlTable("commissions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  month: varchar("month", { length: 7 }).notNull(),
  referralBonus: int("referralBonus").default(0).notNull(),
  residualIncome: int("residualIncome").default(0).notNull(),
  dcpMatching: int("dcpMatching").default(0).notNull(),
  rankBonus: int("rankBonus").default(0).notNull(),
  total: int("total").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Associate-owned lead records remain private and require the prospect's contact consent. */
export const associateLeads = mysqlTable("associate_leads", {
  id: int("id").autoincrement().primaryKey(),
  associateUserId: int("associateUserId").notNull(),
  contactName: varchar("contactName", { length: 160 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }),
  contactPhone: varchar("contactPhone", { length: 48 }),
  interestType: mysqlEnum("interestType", ["membership", "rental", "purchase", "fleet_partner", "associate", "general"]).default("general").notNull(),
  status: mysqlEnum("status", ["new", "contacted", "qualified", "converted", "closed"]).default("new").notNull(),
  consentToContact: boolean("consentToContact").default(false).notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Immutable, account-owned Associate lead activity without prospect contact details or note content. */
export const associateLeadActivityEvents = mysqlTable("associate_lead_activity_events", {
  id: int("id").autoincrement().primaryKey(),
  associateUserId: int("associateUserId").notNull(),
  leadId: int("leadId").notNull(),
  eventType: mysqlEnum("eventType", ["lead_created", "status_updated"]).notNull(),
  status: mysqlEnum("status", ["new", "contacted", "qualified", "converted", "closed"]),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("associate_lead_activity_owner_idx").on(table.associateUserId, table.createdAt), index("associate_lead_activity_lead_idx").on(table.leadId, table.createdAt)]);

/**
 * Associate billing records contain only provider references and access state.
 * DreamCarz never stores payment-card numbers, CVV values, or card expiration data.
 */
export const associateEnrollments = mysqlTable("associate_enrollments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  reference: varchar("reference", { length: 40 }).notNull().unique(),
  status: mysqlEnum("status", ["checkout_pending", "active", "past_due", "cancelled", "manual_review"]).default("checkout_pending").notNull(),
  enrollmentFeeCents: int("enrollmentFeeCents").default(14_900).notNull(),
  monthlyFeeCents: int("monthlyFeeCents").default(4_900).notNull(),
  recurringConsentAt: timestamp("recurringConsentAt").notNull(),
  initialGatewayTransactionId: varchar("initialGatewayTransactionId", { length: 128 }),
  customerVaultId: varchar("customerVaultId", { length: 160 }),
  gatewaySubscriptionId: varchar("gatewaySubscriptionId", { length: 160 }),
  activatedAt: timestamp("activatedAt"),
  nextBillingAt: timestamp("nextBillingAt"),
  providerVerifiedAt: timestamp("providerVerifiedAt"),
  cancelledAt: timestamp("cancelledAt"),
  manualReviewReason: varchar("manualReviewReason", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("associate_enrollment_status_idx").on(table.status), index("associate_enrollment_gateway_subscription_idx").on(table.gatewaySubscriptionId)]);

/** Immutable lifecycle trail for Associate payment verification and access decisions. */
export const associateEnrollmentEvents = mysqlTable("associate_enrollment_events", {
  id: int("id").autoincrement().primaryKey(),
  enrollmentId: int("enrollmentId").notNull(),
  userId: int("userId").notNull(),
  eventType: mysqlEnum("eventType", ["checkout_started", "initial_payment_verified", "subscription_created", "access_activated", "payment_failed", "past_due", "cancelled", "manual_review"]).notNull(),
  providerReference: varchar("providerReference", { length: 160 }),
  detail: varchar("detail", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("associate_enrollment_event_owner_idx").on(table.userId, table.createdAt), index("associate_enrollment_event_enrollment_idx").on(table.enrollmentId, table.createdAt)]);

/**
 * A staff-only, idempotent SMS outbox. It stores recipient hashes rather than
 * phone numbers and excludes customer contact data, payment data, and secrets.
 */
export const staffSmsNotifications = mysqlTable("staff_sms_notifications", {
  id: int("id").autoincrement().primaryKey(),
  eventType: mysqlEnum("eventType", ["marketing_opt_in", "associate_opt_in", "associate_enrollment_activated", "appointment_requested"]).notNull(),
  sourceRecordType: mysqlEnum("sourceRecordType", ["marketing_lead", "advertising_lead", "associate_lead", "associate_enrollment", "appointment"]).notNull(),
  sourceRecordId: varchar("sourceRecordId", { length: 160 }).notNull(),
  deliveryKey: varchar("deliveryKey", { length: 255 }).notNull().unique(),
  recipientHash: varchar("recipientHash", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["disabled", "pending", "sending", "sent", "retry_scheduled", "failed"]).default("disabled").notNull(),
  message: varchar("message", { length: 480 }).notNull(),
  attempts: int("attempts").default(0).notNull(),
  nextAttemptAt: timestamp("nextAttemptAt"),
  lastErrorCode: varchar("lastErrorCode", { length: 96 }),
  providerMessageSid: varchar("providerMessageSid", { length: 160 }),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  index("staff_sms_status_due_idx").on(table.status, table.nextAttemptAt),
  index("staff_sms_source_idx").on(table.sourceRecordType, table.sourceRecordId),
]);

/** Public advertising leads collect only the contact details and consent needed for an initial DreamCarz follow-up. */
export const advertisingLeads = mysqlTable("advertising_leads", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 24 }).notNull().unique(),
  contactName: varchar("contactName", { length: 160 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }).notNull(),
  contactPhone: varchar("contactPhone", { length: 48 }).notNull(),
  source: mysqlEnum("source", ["facebook"]).default("facebook").notNull(),
  consentToContact: boolean("consentToContact").default(false).notNull(),
  /** Additive bridge to the global marketing-lead record; existing public lead capture remains intact. */
  marketingLeadId: int("marketingLeadId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("advertising_lead_created_idx").on(table.createdAt), index("advertising_lead_marketing_lead_idx").on(table.marketingLeadId)]);

// ── Global Marketing Leads & Meta Lead Ads Integration ──────────────────────

/**
 * Company-owned prospect record for public marketing sources. It deliberately
 * remains separate from account-bound customer profiles and Associate-owned
 * private lead records. A marketing lead does not create a customer account,
 * transaction, membership, reservation, payment obligation, or eligibility.
 */
export const marketingLeads = mysqlTable("marketing_leads", {
  id: int("id").autoincrement().primaryKey(),
  stage: mysqlEnum("stage", ["new_meta_lead", "new", "contacted", "qualified", "converted", "closed"]).default("new").notNull(),
  primarySource: mysqlEnum("primarySource", ["meta_lead_ads", "facebook_landing_page", "manual"]).default("manual").notNull(),
  contactName: varchar("contactName", { length: 160 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  contactPhone: varchar("contactPhone", { length: 48 }),
  /** Admin-only, normalized lookup values used to prevent accidental duplicate prospects. */
  normalizedEmail: varchar("normalizedEmail", { length: 320 }),
  normalizedPhone: varchar("normalizedPhone", { length: 48 }),
  contactConsentStatus: mysqlEnum("contactConsentStatus", ["not_confirmed", "website_granted", "meta_form_submitted", "revoked"]).default("not_confirmed").notNull(),
  interest: varchar("interest", { length: 160 }),
  /** Optional, explicit link when the prospect already has a DreamCarz account. */
  linkedUserId: int("linkedUserId"),
  firstSeenAt: timestamp("firstSeenAt").defaultNow().notNull(),
  lastActivityAt: timestamp("lastActivityAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  index("marketing_lead_stage_activity_idx").on(table.stage, table.lastActivityAt),
  index("marketing_lead_email_lookup_idx").on(table.normalizedEmail),
  index("marketing_lead_phone_lookup_idx").on(table.normalizedPhone),
  index("marketing_lead_user_idx").on(table.linkedUserId),
]);

/** Immutable, company-owned timeline for a marketing prospect. */
export const marketingLeadActivities = mysqlTable("marketing_lead_activities", {
  id: int("id").autoincrement().primaryKey(),
  marketingLeadId: int("marketingLeadId").notNull(),
  eventType: mysqlEnum("eventType", ["lead_created", "website_lead_received", "meta_lead_received", "stage_updated", "deduplication_review"]).notNull(),
  actorType: mysqlEnum("actorType", ["system", "administrator", "provider"]).default("system").notNull(),
  sourceRecordType: varchar("sourceRecordType", { length: 64 }),
  sourceRecordId: varchar("sourceRecordId", { length: 160 }),
  /** Safe summary only; do not put full form answers, tokens, or secrets in activity text. */
  summary: varchar("summary", { length: 255 }).notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("marketing_lead_activity_lead_created_idx").on(table.marketingLeadId, table.createdAt),
  index("marketing_lead_activity_source_idx").on(table.sourceRecordType, table.sourceRecordId),
]);

/**
 * Page-level operational metadata only. Meta application secrets and Page
 * access tokens remain server-only environment variables and are never stored.
 */
export const metaLeadIntegrations = mysqlTable("meta_lead_integrations", {
  id: int("id").autoincrement().primaryKey(),
  pageId: varchar("pageId", { length: 128 }).notNull().unique(),
  pageName: varchar("pageName", { length: 255 }),
  status: mysqlEnum("status", ["not_configured", "awaiting_subscription", "connected", "attention", "disabled"]).default("not_configured").notNull(),
  graphApiVersion: varchar("graphApiVersion", { length: 24 }),
  lastWebhookReceivedAt: timestamp("lastWebhookReceivedAt"),
  lastSuccessfulLeadAt: timestamp("lastSuccessfulLeadAt"),
  lastErrorAt: timestamp("lastErrorAt"),
  lastErrorCode: varchar("lastErrorCode", { length: 96 }),
  /** Manus Heartbeat task identity; callbacks authorize against this stored value, never request data. */
  scheduleCronTaskUid: varchar("scheduleCronTaskUid", { length: 65 }),
  updatedByUserId: int("updatedByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("meta_lead_integration_cron_task_idx").on(table.scheduleCronTaskUid)]);

/** Instant Forms seen through the connected Page's page-level leadgen subscription. */
export const metaLeadForms = mysqlTable("meta_lead_forms", {
  id: int("id").autoincrement().primaryKey(),
  integrationId: int("integrationId").notNull(),
  metaFormId: varchar("metaFormId", { length: 128 }).notNull(),
  formName: varchar("formName", { length: 255 }),
  formStatus: varchar("formStatus", { length: 64 }),
  lastReceivedAt: timestamp("lastReceivedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("meta_lead_form_integration_form_unique").on(table.integrationId, table.metaFormId),
  index("meta_lead_form_integration_idx").on(table.integrationId, table.lastReceivedAt),
]);

/**
 * Durable signed-webhook inbox and processing ledger. The unique Meta lead ID
 * makes repeated provider deliveries harmless without retaining raw contacts.
 */
export const metaLeadEvents = mysqlTable("meta_lead_events", {
  id: int("id").autoincrement().primaryKey(),
  /** The approved delivery route; never a customer-selectable value. */
  deliverySource: mysqlEnum("deliverySource", ["meta_webhook", "zapier"]).default("meta_webhook").notNull(),
  metaLeadId: varchar("metaLeadId", { length: 128 }).notNull(),
  pageId: varchar("pageId", { length: 128 }).notNull(),
  metaFormId: varchar("metaFormId", { length: 128 }),
  metaAdSetId: varchar("metaAdSetId", { length: 128 }),
  metaAdId: varchar("metaAdId", { length: 128 }),
  providerCreatedAt: timestamp("providerCreatedAt"),
  receivedAt: timestamp("receivedAt").defaultNow().notNull(),
  payloadDigest: varchar("payloadDigest", { length: 64 }).notNull(),
  structuralMetadata: text("structuralMetadata"),
  /**
   * Bounded server-only delivery data used solely to make authenticated Zapier
   * requests durable before mapping them to the protected source record. This
   * column is never returned by the administrator status or exception APIs.
   */
  providerPayloadJson: text("providerPayloadJson"),
  processingStatus: mysqlEnum("processingStatus", ["received", "processing", "retry_scheduled", "processed", "manual_review", "ignored"]).default("received").notNull(),
  attempts: int("attempts").default(0).notNull(),
  nextAttemptAt: timestamp("nextAttemptAt"),
  lastErrorCode: varchar("lastErrorCode", { length: 96 }),
  lastErrorAt: timestamp("lastErrorAt"),
  processedAt: timestamp("processedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("meta_lead_event_lead_unique").on(table.metaLeadId),
  index("meta_lead_event_status_due_idx").on(table.processingStatus, table.nextAttemptAt),
  index("meta_lead_event_page_received_idx").on(table.pageId, table.receivedAt),
]);

/**
 * Protected source-detail record. `fieldDataJson` preserves the complete Meta
 * answer structure; disclaimer responses are separate per Meta's API.
 */
export const metaLeadRecords = mysqlTable("meta_lead_records", {
  id: int("id").autoincrement().primaryKey(),
  metaLeadId: varchar("metaLeadId", { length: 128 }).notNull().unique(),
  marketingLeadId: int("marketingLeadId").notNull(),
  metaLeadEventId: int("metaLeadEventId").notNull().unique(),
  pageId: varchar("pageId", { length: 128 }).notNull(),
  formId: varchar("formId", { length: 128 }).notNull(),
  formName: varchar("formName", { length: 255 }),
  campaignId: varchar("campaignId", { length: 128 }),
  campaignName: varchar("campaignName", { length: 255 }),
  adSetId: varchar("adSetId", { length: 128 }),
  adSetName: varchar("adSetName", { length: 255 }),
  adId: varchar("adId", { length: 128 }),
  adName: varchar("adName", { length: 255 }),
  sourcePlacement: varchar("sourcePlacement", { length: 96 }),
  submittedAt: timestamp("submittedAt"),
  fieldDataJson: text("fieldDataJson").notNull(),
  customDisclaimerResponsesJson: text("customDisclaimerResponsesJson"),
  mappedInterest: varchar("mappedInterest", { length: 160 }),
  isTestLead: boolean("isTestLead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("meta_lead_record_marketing_lead_idx").on(table.marketingLeadId, table.submittedAt),
  index("meta_lead_record_form_submitted_idx").on(table.formId, table.submittedAt),
]);

/** Controlled administrator test-lead audit; it never creates or changes paid advertising. */
export const metaLeadTestRuns = mysqlTable("meta_lead_test_runs", {
  id: int("id").autoincrement().primaryKey(),
  integrationId: int("integrationId").notNull(),
  formId: varchar("formId", { length: 128 }).notNull(),
  metaLeadId: varchar("metaLeadId", { length: 128 }).notNull().unique(),
  status: mysqlEnum("status", ["requested", "webhook_received", "processed", "manual_review", "failed"]).default("requested").notNull(),
  requestedByUserId: int("requestedByUserId").notNull(),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  webhookReceivedAt: timestamp("webhookReceivedAt"),
  processedAt: timestamp("processedAt"),
  errorCode: varchar("errorCode", { length: 96 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  index("meta_lead_test_run_integration_created_idx").on(table.integrationId, table.createdAt),
  index("meta_lead_test_run_status_idx").on(table.status, table.requestedAt),
]);

// ── Rental Onboarding & Identity Verification ───────────────────────────────

// Opaque account-bound match token for local memberships. verifiedAt is reserved for hosted verification.
export const creditBuilderEnrollments = mysqlTable("credit_builder_enrollments", {
  userId: int("userId").primaryKey(),
  reference: varchar("reference", { length: 64 }).notNull().unique(),
  applicationType: mysqlEnum("applicationType", ["rental", "rent_to_own"]).notNull(),
  consentVersion: varchar("consentVersion", { length: 48 }).notNull(),
  requestedAt: timestamp("requestedAt").notNull(),
  verifiedAt: timestamp("verifiedAt"),
});

export const rentalApplications = mysqlTable("rental_applications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  applicationType: mysqlEnum("applicationType", ["rental", "rent_to_own"]).default("rental").notNull(),
  status: mysqlEnum("status", [
    "not_started",
    "in_progress",
    "submitted",
    "under_review",
    "approved",
    "needs_attention",
    "declined",
  ]).default("not_started").notNull(),
  currentStep: int("currentStep").default(1).notNull(),
  phone: varchar("phone", { length: 32 }),
  addressLine1: varchar("addressLine1", { length: 255 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 64 }),
  postalCode: varchar("postalCode", { length: 24 }),
  dateOfBirth: varchar("dateOfBirth", { length: 10 }),
  licenseState: varchar("licenseState", { length: 64 }),
  licenseClass: varchar("licenseClass", { length: 24 }),
  licenseExpiresOn: varchar("licenseExpiresOn", { length: 10 }),
  drivingExperience: varchar("drivingExperience", { length: 32 }),
  recentClaims: varchar("recentClaims", { length: 32 }),
  insuranceChoice: mysqlEnum("insuranceChoice", ["own_insurance", "needs_insurance"]),
  insuranceCarrier: varchar("insuranceCarrier", { length: 120 }),
  insurancePolicyLastFour: varchar("insurancePolicyLastFour", { length: 4 }),
  insuranceExpiry: varchar("insuranceExpiry", { length: 10 }),
  softCreditConsentAt: timestamp("softCreditConsentAt"),
  pickupDepositMethod: varchar("pickupDepositMethod", {length:24}),
  pickupDepositVehicle: varchar("pickupDepositVehicle", {length:96}),
  pickupDepositReceivedAt: timestamp("pickupDepositReceivedAt"),
  pickupDepositReceivedBy: int("pickupDepositReceivedBy"),
  agreementStatus: mysqlEnum("agreementStatus", ["not_prepared", "awaiting_signature", "signed"]).default("not_prepared").notNull(),
  agreementVersion: varchar("agreementVersion", { length: 64 }),
  agreementContentSnapshot: text("agreementContentSnapshot"),
  agreementSignerName: varchar("agreementSignerName", { length: 160 }),
  agreementSignerAcknowledgedAt: timestamp("agreementSignerAcknowledgedAt"),
  agreementSignatureHash: varchar("agreementSignatureHash", { length: 128 }),
  agreementSignedDocumentKey: varchar("agreementSignedDocumentKey", { length: 512 }),
  agreementSignedAt: timestamp("agreementSignedAt"),
  depositConsentAt: timestamp("depositConsentAt"),
  depositAmountCents: int("depositAmountCents"),
  depositCheckoutSku: varchar("depositCheckoutSku", { length: 96 }),
  depositHoldVerifiedAt: timestamp("depositHoldVerifiedAt"),
  depositGatewayTransactionId: varchar("depositGatewayTransactionId", { length: 160 }),
  insuranceDailyConsentAt: timestamp("insuranceDailyConsentAt"),
  insuranceVaultId: varchar("insuranceVaultId", { length: 160 }),
  insuranceBillingStatus: mysqlEnum("insuranceBillingStatus", ["inactive", "active", "stopped", "manual_review"]).default("inactive").notNull(),
  insuranceCoverageReference: varchar("insuranceCoverageReference", { length: 160 }),
  insuranceCoverageStart: varchar("insuranceCoverageStart", { length: 10 }),
  insuranceCoverageThrough: varchar("insuranceCoverageThrough", { length: 10 }),
  insuranceBillingTimezone: varchar("insuranceBillingTimezone", { length: 64 }),
  insuranceBillingActivatedBy: int("insuranceBillingActivatedBy"),
  insuranceBillingStoppedAt: timestamp("insuranceBillingStoppedAt"),
  preferredVehicleClasses: text("preferredVehicleClasses"),
  rentalPurpose: varchar("rentalPurpose", { length: 64 }),
  pickupLocation: varchar("pickupLocation", { length: 255 }),
  requestedStartDate: varchar("requestedStartDate", { length: 10 }),
  requestedEndDate: varchar("requestedEndDate", { length: 10 }),
  rentalPlanSnapshot: text("rentalPlanSnapshot"),
  identityVerificationStatus: mysqlEnum("identityVerificationStatus", [
    "not_started",
    "documents_uploaded",
    "pending_review",
    "verified",
    "manual_review",
    "failed",
  ]).default("not_started").notNull(),
  verificationProvider: varchar("verificationProvider", { length: 64 }),
  identityProviderSessionId: varchar("identityProviderSessionId", { length: 160 }),
  identityConsentAt: timestamp("identityConsentAt"),
  rentalTermsConsentAt: timestamp("rentalTermsConsentAt"),
  submittedAt: timestamp("submittedAt"),
  reviewedAt: timestamp("reviewedAt"),
  reviewNote: text("reviewNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("rental_application_user_type_unique").on(table.userId, table.applicationType)]);

// A staff-confirmed inspection stage for a rent-to-own application. Evidence is append-only until submitted.
export const applicationConditionReports = mysqlTable("application_condition_reports", {
  id:int("id").autoincrement().primaryKey(),
  applicationId:int("applicationId").notNull(),
  vehicleId:varchar("vehicleId",{length:96}).notNull(),
  vehicleName:varchar("vehicleName",{length:160}).notNull(),
  stage:mysqlEnum("stage",["pickup","return"]).notNull(),
  status:mysqlEnum("status",["open","submitted"]).default("open").notNull(),
  openedByUserId:int("openedByUserId").notNull(),
  completedByUserId:int("completedByUserId"),
  odometerReading:int("odometerReading"),
  fuelLevel:varchar("fuelLevel",{length:32}),
  notes:text("notes"),
  submittedAt:timestamp("submittedAt"),
  createdAt:timestamp("createdAt").defaultNow().notNull(),
},table=>[uniqueIndex("application_condition_report_stage_unique").on(table.applicationId,table.stage)]);

export const applicationConditionPhotos = mysqlTable("application_condition_photos",{
  id:int("id").autoincrement().primaryKey(),
  reportId:int("reportId").notNull(),
  userId:int("userId").notNull(),
  capturedByUserId:int("capturedByUserId").notNull(),
  view:mysqlEnum("view",["front","rear","driver_side","passenger_side","interior","odometer"]).notNull(),
  storageKey:varchar("storageKey",{length:512}).notNull(),
  originalFilename:varchar("originalFilename",{length:120}).notNull(),
  contentType:varchar("contentType",{length:128}).notNull(),
  createdAt:timestamp("createdAt").defaultNow().notNull(),
});

export const rentToOwnInsuranceCharges = mysqlTable("rent_to_own_insurance_charges", {
  id: int("id").autoincrement().primaryKey(),
  applicationId: int("applicationId").notNull(),
  billingDate: varchar("billingDate", { length: 10 }).notNull(),
  amountCents: int("amountCents").notNull(),
  status: mysqlEnum("status", ["processing", "paid", "declined", "uncertain", "skipped"]).default("processing").notNull(),
  gatewayTransactionId: varchar("gatewayTransactionId", { length: 160 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("rto_insurance_application_day_unique").on(table.applicationId, table.billingDate)]);

export const rentalApplicationDocuments = mysqlTable("rental_application_documents", {
  id: int("id").autoincrement().primaryKey(),
  applicationId: int("applicationId").notNull(),
  userId: int("userId").notNull(),
  documentType: mysqlEnum("documentType", ["license_front", "license_back", "live_selfie"]).notNull(),
  storageKey: varchar("storageKey", { length: 512 }).notNull(),
  originalFilename: varchar("originalFilename", { length: 255 }).notNull(),
  contentType: varchar("contentType", { length: 128 }).notNull(),
  reviewStatus: mysqlEnum("reviewStatus", ["pending", "approved", "rejected"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Reusable, account-bound profile for transactional onboarding. This stores
 * necessary contact and verification outcomes, never payment credentials,
 * facial templates, identity-document images, or provider client secrets.
 */
export const customerProfiles = mysqlTable("customer_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  fullName: varchar("fullName", { length: 160 }),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  phoneVerifiedAt: timestamp("phoneVerifiedAt"),
  emailVerifiedAt: timestamp("emailVerifiedAt"),
  addressLine1: varchar("addressLine1", { length: 255 }),
  addressLine2: varchar("addressLine2", { length: 255 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 64 }),
  postalCode: varchar("postalCode", { length: 24 }),
  dateOfBirth: varchar("dateOfBirth", { length: 10 }),
  identityStatus: mysqlEnum("identityStatus", ["not_started", "pending", "verified", "requires_input", "manual_review", "redacted"]).default("not_started").notNull(),
  licenseStatus: mysqlEnum("licenseStatus", ["not_started", "pending", "verified", "expired", "manual_review", "failed"]).default("not_started").notNull(),
  identityProvider: varchar("identityProvider", { length: 64 }),
  identityProviderSessionId: varchar("identityProviderSessionId", { length: 160 }),
  identityVerifiedAt: timestamp("identityVerifiedAt"),
  licenseVerifiedAt: timestamp("licenseVerifiedAt"),
  verificationExpiresAt: timestamp("verificationExpiresAt"),
  profileStatus: mysqlEnum("profileStatus", ["incomplete", "ready_for_verification", "verified", "manual_review", "restricted"]).default("incomplete").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * A customer-confirmed vehicle-path preference captured by DreamCarz Concierge.
 * Free-form chat content, payment data, identity documents, biometric material,
 * government identifiers, and addresses are intentionally excluded.
 */
export const conciergeJourneyPreferences = mysqlTable("concierge_journey_preferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  intent: mysqlEnum("intent", ["rental", "purchase", "membership", "explore"]).default("explore").notNull(),
  preferredVehicleClass: mysqlEnum("preferredVehicleClass", ["sedan", "suv"]),
  selectedVehicleId: varchar("selectedVehicleId", { length: 96 }),
  selectedVehicleName: varchar("selectedVehicleName", { length: 160 }),
  timeline: mysqlEnum("timeline", ["exploring", "soon", "this_week"]),
  savedAt: timestamp("savedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Account-owned Future Driver preference. This records a neutral planning mode
 * only; it does not create a membership, DCP balance, accelerator schedule,
 * vehicle reservation, financial eligibility, or program entitlement.
 */
export const futureDriverProfiles = mysqlTable("future_driver_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  mode: mysqlEnum("mode", ["inactive", "future_driver"]).default("future_driver").notNull(),
  goalArea: mysqlEnum("goalArea", ["vehicle_discovery", "rental_readiness", "membership_review", "transportation_plan"]).default("vehicle_discovery").notNull(),
  desiredVehicleId: varchar("desiredVehicleId", { length: 96 }),
  horizon: mysqlEnum("horizon", ["exploring", "later", "preparing"]).default("exploring").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Immutable account-owned mode and goal activity. No financial or eligibility metadata is stored. */
export const futureDriverGoalEvents = mysqlTable("future_driver_goal_events", {
  id: int("id").autoincrement().primaryKey(),
  futureDriverProfileId: int("futureDriverProfileId").notNull(),
  userId: int("userId").notNull(),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  fromMode: varchar("fromMode", { length: 24 }),
  toMode: varchar("toMode", { length: 24 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ── Vehicle Reservation Requests ────────────────────────────────────────────

export const reservationRequests = mysqlTable("reservation_requests", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  reference: varchar("reference", { length: 24 }).notNull().unique(),
  vehicleId: int("vehicleId").notNull(),
  vehicleName: varchar("vehicleName", { length: 160 }).notNull(),
  vehicleCategory: varchar("vehicleCategory", { length: 48 }).notNull(),
  vehicleImage: varchar("vehicleImage", { length: 512 }).notNull(),
  memberTier: mysqlEnum("memberTier", ["freedom", "plus", "pro", "elite"]).notNull(),
  estimatedWeeklyFee: int("estimatedWeeklyFee").notNull(),
  requestedStartDate: varchar("requestedStartDate", { length: 10 }).notNull(),
  requestedEndDate: varchar("requestedEndDate", { length: 10 }).notNull(),
  pickupLocation: varchar("pickupLocation", { length: 255 }).notNull(),
  dropoffLocation: varchar("dropoffLocation", { length: 255 }),
  contactPhone: varchar("contactPhone", { length: 32 }).notNull(),
  notes: text("notes"),
  status: mysqlEnum("status", ["submitted", "under_review", "confirmed", "change_requested", "canceled", "declined"])
    .default("submitted")
    .notNull(),
  reviewNote: text("reviewNote"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ── Vehicle Rental & Purchase Inquiries ─────────────────────────────────────

export const vehicleInquiries = mysqlTable("vehicle_inquiries", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 24 }).notNull().unique(),
  userId: int("userId"),
  inquiryType: mysqlEnum("inquiryType", ["rental", "purchase", "reserve"]).notNull(),
  vehicleId: varchar("vehicleId", { length: 96 }).notNull(),
  vehicleName: varchar("vehicleName", { length: 160 }).notNull(),
  contactName: varchar("contactName", { length: 160 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }).notNull(),
  contactPhone: varchar("contactPhone", { length: 32 }).notNull(),
  preferredContact: mysqlEnum("preferredContact", ["phone", "email"]).default("phone").notNull(),
  requestedStartDate: varchar("requestedStartDate", { length: 10 }),
  requestedEndDate: varchar("requestedEndDate", { length: 10 }),
  pickupLocation: varchar("pickupLocation", { length: 255 }),
  notes: text("notes"),
  status: mysqlEnum("status", ["submitted", "under_review", "contacted", "closed", "declined"])
    .default("submitted")
    .notNull(),
  reviewNote: text("reviewNote"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ── Transactional Rental & Purchase Lifecycle ──────────────────────────────

/**
 * A durable customer transaction created when a member selects Rent or Buy.
 * Provider values are opaque identifiers only; card data, biometrics, client
 * secrets, and raw webhook payloads must never be stored in DreamCarz.
 */
export const vehicleTransactions = mysqlTable("vehicle_transactions", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 32 }).notNull().unique(),
  userId: int("userId").notNull(),
  transactionType: mysqlEnum("transactionType", ["rental", "purchase"]).notNull(),
  vehicleId: varchar("vehicleId", { length: 96 }).notNull(),
  vehicleName: varchar("vehicleName", { length: 160 }).notNull(),
  vehicleImage: varchar("vehicleImage", { length: 512 }),
  membershipPlan: varchar("membershipPlan", { length: 64 }),
  status: mysqlEnum("status", [
    "initiated",
    "profile_incomplete",
    "verification_pending",
    "manual_review",
    "eligibility_review",
    "payment_pending",
    "agreement_pending",
    "ready_for_pickup",
    "active_rental",
    "return_pending",
    "settlement_pending",
    "completed",
    "canceled",
    "declined",
  ]).default("initiated").notNull(),
  currentStep: varchar("currentStep", { length: 64 }).default("vehicle").notNull(),
  contactName: varchar("contactName", { length: 160 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  contactPhone: varchar("contactPhone", { length: 32 }),
  addressLine1: varchar("addressLine1", { length: 255 }),
  addressLine2: varchar("addressLine2", { length: 255 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 64 }),
  postalCode: varchar("postalCode", { length: 24 }),
  identityStatus: mysqlEnum("identityStatus", ["not_started", "pending", "verified", "requires_input", "manual_review", "redacted"]).default("not_started").notNull(),
  licenseStatus: mysqlEnum("licenseStatus", ["not_started", "pending", "verified", "expired", "manual_review", "failed"]).default("not_started").notNull(),
  eligibilityStatus: mysqlEnum("eligibilityStatus", ["not_started", "pending", "cleared", "manual_review", "ineligible"]).default("not_started").notNull(),
  insuranceStatus: mysqlEnum("insuranceStatus", ["not_required", "pending", "verified", "manual_review", "rejected"]).default("pending").notNull(),
  paymentStatus: mysqlEnum("paymentStatus", ["not_required", "pending", "authorized", "paid", "failed", "refunded", "manual_review"]).default("pending").notNull(),
  agreementStatus: mysqlEnum("agreementStatus", ["not_required", "draft", "awaiting_signature", "signed", "declined", "voided"]).default("draft").notNull(),
  conditionStatus: mysqlEnum("conditionStatus", ["not_started", "pickup_complete", "return_complete", "review_required"]).default("not_started").notNull(),
  pickupStatus: mysqlEnum("pickupStatus", ["not_applicable", "pending", "verified", "completed", "missed"]).default("pending").notNull(),
  activeRentalStatus: mysqlEnum("activeRentalStatus", ["not_applicable", "pending", "active", "paused", "ended", "incident_review"]).default("not_applicable").notNull(),
  returnStatus: mysqlEnum("returnStatus", ["not_applicable", "pending", "in_progress", "inspected", "complete"]).default("not_applicable").notNull(),
  settlementStatus: mysqlEnum("settlementStatus", ["not_applicable", "pending", "complete", "adjustment_required", "disputed"]).default("not_applicable").notNull(),
  deliveryStatus: mysqlEnum("deliveryStatus", ["not_applicable", "pending", "scheduled", "verified", "completed", "missed"]).default("not_applicable").notNull(),
  identityProvider: varchar("identityProvider", { length: 64 }),
  identitySessionId: varchar("identitySessionId", { length: 160 }),
  paymentProvider: varchar("paymentProvider", { length: 64 }),
  paymentProviderTransactionId: varchar("paymentProviderTransactionId", { length: 160 }),
  paymentProviderAuthorizationId: varchar("paymentProviderAuthorizationId", { length: 160 }),
  paymentProviderCustomerVaultId: varchar("paymentProviderCustomerVaultId", { length: 160 }),
  cocardCheckoutAttemptToken: varchar("cocardCheckoutAttemptToken", { length: 96 }),
  cocardCheckoutAttemptedAt: timestamp("cocardCheckoutAttemptedAt"),
  stripeCustomerId: varchar("stripeCustomerId", { length: 160 }),
  stripePaymentMethodId: varchar("stripePaymentMethodId", { length: 160 }),
  stripeSetupIntentId: varchar("stripeSetupIntentId", { length: 160 }),
  stripeCheckoutSessionId: varchar("stripeCheckoutSessionId", { length: 160 }),
  stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 160 }),
  agreementProvider: varchar("agreementProvider", { length: 64 }),
  agreementEnvelopeId: varchar("agreementEnvelopeId", { length: 160 }),
  requestedStartDate: varchar("requestedStartDate", { length: 10 }),
  requestedEndDate: varchar("requestedEndDate", { length: 10 }),
  pickupLocation: varchar("pickupLocation", { length: 255 }),
  deliveryLocation: varchar("deliveryLocation", { length: 255 }),
  eligibilityDetails: text("eligibilityDetails"),
  insuranceDetails: text("insuranceDetails"),
  tradeInDetails: text("tradeInDetails"),
  purchasePaymentPath: mysqlEnum("purchasePaymentPath", ["not_applicable", "undecided", "cash", "finance"]).default("not_applicable").notNull(),
  financingStatus: mysqlEnum("financingStatus", ["not_applicable", "not_started", "provider_required", "submitted", "approved", "manual_review", "declined"]).default("not_applicable").notNull(),
  pricingSnapshot: text("pricingSnapshot"),
  cocardProductSku: varchar("cocardProductSku", { length: 128 }),
  internalNote: text("internalNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const transactionConsents = mysqlTable("transaction_consents", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  userId: int("userId").notNull(),
  consentType: mysqlEnum("consentType", ["identity_biometric", "identity_document", "insurance_review", "payment_authorization", "credit_authorization", "electronic_signature", "communications"]).notNull(),
  policyVersion: varchar("policyVersion", { length: 64 }).notNull(),
  acceptedAt: timestamp("acceptedAt").defaultNow().notNull(),
  withdrawnAt: timestamp("withdrawnAt"),
  source: varchar("source", { length: 64 }).default("transaction_flow").notNull(),
});

export const transactionDocuments = mysqlTable("transaction_documents", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  userId: int("userId").notNull(),
  documentType: mysqlEnum("documentType", ["license_front", "license_back", "live_selfie", "insurance_card", "additional_driver_license", "trade_in_document", "condition_photo", "agreement_copy", "other"]).notNull(),
  storageKey: varchar("storageKey", { length: 512 }).notNull(),
  originalFilename: varchar("originalFilename", { length: 255 }).notNull(),
  contentType: varchar("contentType", { length: 128 }).notNull(),
  status: mysqlEnum("status", ["pending", "accepted", "rejected", "redacted"]).default("pending").notNull(),
  conditionStage: mysqlEnum("conditionStage", ["pickup", "return"]),
  conditionEvidenceView: mysqlEnum("conditionEvidenceView", ["front", "rear", "driver_side", "passenger_side", "interior", "odometer"]),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const transactionAdditionalDrivers = mysqlTable("transaction_additional_drivers", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  fullName: varchar("fullName", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  licenseStatus: mysqlEnum("licenseStatus", ["not_started", "pending", "verified", "manual_review", "rejected"]).default("not_started").notNull(),
  identityStatus: mysqlEnum("identityStatus", ["not_started", "pending", "verified", "manual_review", "rejected"]).default("not_started").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const transactionAgreements = mysqlTable("transaction_agreements", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  templateId: int("templateId"),
  agreementType: mysqlEnum("agreementType", ["rental", "purchase", "addendum"]).notNull(),
  version: varchar("version", { length: 64 }).notNull(),
  provider: varchar("provider", { length: 64 }),
  providerEnvelopeId: varchar("providerEnvelopeId", { length: 160 }),
  status: mysqlEnum("status", ["draft", "awaiting_signature", "signed", "declined", "voided"]).default("draft").notNull(),
  signingMethod: mysqlEnum("signingMethod", ["native_attestation", "external_provider"]).default("native_attestation").notNull(),
  signerUserId: int("signerUserId"),
  signerName: varchar("signerName", { length: 160 }),
  signerAcknowledgedAt: timestamp("signerAcknowledgedAt"),
  signatureHash: varchar("signatureHash", { length: 128 }),
  signerIpHash: varchar("signerIpHash", { length: 128 }),
  contentSnapshot: text("contentSnapshot"),
  signedDocumentKey: varchar("signedDocumentKey", { length: 512 }),
  sentAt: timestamp("sentAt"),
  signedAt: timestamp("signedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const agreementTemplates = mysqlTable("agreement_templates", {
  id: int("id").autoincrement().primaryKey(),
  agreementType: mysqlEnum("agreementType", ["rental", "purchase"]).notNull(),
  version: varchar("version", { length: 64 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  content: text("content").notNull(),
  jurisdiction: varchar("jurisdiction", { length: 80 }),
  legalApprovalReference: varchar("legalApprovalReference", { length: 255 }),
  legalReviewNotes: text("legalReviewNotes"),
  legalApprovedAt: timestamp("legalApprovedAt"),
  legalApprovedByUserId: int("legalApprovedByUserId"),
  isActive: boolean("isActive").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("agreement_template_version_unique").on(table.agreementType, table.version)]);

export const vehicleConditionReports = mysqlTable("vehicle_condition_reports", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  stage: mysqlEnum("stage", ["pickup", "return"]).notNull(),
  completedByUserId: int("completedByUserId"),
  odometerReading: int("odometerReading"),
  fuelLevel: varchar("fuelLevel", { length: 32 }),
  notes: text("notes"),
  photoKeys: text("photoKeys"),
  status: mysqlEnum("status", ["draft", "submitted", "reviewed", "disputed"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const transactionEvents = mysqlTable("transaction_events", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  actorUserId: int("actorUserId"),
  actorType: mysqlEnum("actorType", ["customer", "admin", "system", "provider"]).notNull(),
  eventType: varchar("eventType", { length: 96 }).notNull(),
  fromStatus: varchar("fromStatus", { length: 64 }),
  toStatus: varchar("toStatus", { length: 64 }),
  note: text("note"),
  metadata: text("metadata"),
  providerEventId: varchar("providerEventId", { length: 160 }).unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Partner access is explicit and account-bound; public marketing pages do not create fleet operations access. */
export const fleetPartnerProfiles = mysqlTable("fleet_partner_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  businessName: varchar("businessName", { length: 160 }),
  status: mysqlEnum("status", ["pending", "active", "suspended", "inactive"]).default("pending").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const fleetPartnerVehicleAssignments = mysqlTable("fleet_partner_vehicle_assignments", {
  id: int("id").autoincrement().primaryKey(),
  partnerUserId: int("partnerUserId").notNull(),
  vehiclePassportId: int("vehiclePassportId").notNull(),
  accessStatus: mysqlEnum("accessStatus", ["active", "paused", "ended"]).default("active").notNull(),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  endedAt: timestamp("endedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("partner_passport_assignment_unique").on(table.partnerUserId, table.vehiclePassportId)]);

// ── Service & Incident Reports ─────────────────────────────────────────────

export const serviceReports = mysqlTable("service_reports", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  reference: varchar("reference", { length: 24 }).notNull().unique(),
  vehicleName: varchar("vehicleName", { length: 160 }).notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  description: text("description").notNull(),
  reportedLocation: varchar("reportedLocation", { length: 255 }),
  urgency: mysqlEnum("urgency", ["standard", "urgent"]).default("standard").notNull(),
  status: mysqlEnum("status", ["submitted", "under_review", "assigned", "resolved", "closed"])
    .default("submitted")
    .notNull(),
  reviewNote: text("reviewNote"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const serviceReportPhotos = mysqlTable("service_report_photos", {
  id: int("id").autoincrement().primaryKey(),
  reportId: int("reportId").notNull(),
  userId: int("userId").notNull(),
  storageKey: varchar("storageKey", { length: 512 }).notNull(),
  originalFilename: varchar("originalFilename", { length: 255 }).notNull(),
  contentType: varchar("contentType", { length: 128 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const serviceReportReviewEvents = mysqlTable("service_report_review_events", {
  id: int("id").autoincrement().primaryKey(),
  reportId: int("reportId").notNull(),
  reviewerId: int("reviewerId"),
  status: mysqlEnum("status", ["submitted", "under_review", "assigned", "resolved", "closed"]).notNull(),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const partnerLocations = mysqlTable("partner_locations", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  category: varchar("category", { length: 48 }).notNull(),
  address: varchar("address", { length: 255 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 16 }).notNull(),
  postalCode: varchar("postalCode", { length: 24 }).notNull(),
  phone: varchar("phone", { length: 32 }),
  hours: varchar("hours", { length: 255 }),
  description: text("description"),
  tags: text("tags"),
  latitude: varchar("latitude", { length: 24 }),
  longitude: varchar("longitude", { length: 24 }),
  isInNetwork: int("isInNetwork").default(1).notNull(),
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Extension requests are proposals only; an approved administrator decision is required before the rental schedule changes. */
export const rentalExtensionRequests = mysqlTable("rental_extension_requests", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  userId: int("userId").notNull(),
  requestedEndDate: varchar("requestedEndDate", { length: 10 }).notNull(),
  customerNote: text("customerNote"),
  status: mysqlEnum("status", ["pending", "approved", "declined", "canceled"]).default("pending").notNull(),
  reviewNote: text("reviewNote"),
  reviewedByUserId: int("reviewedByUserId"),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Return settlements record reviewed accounting decisions; all payment collection remains provider-managed and separately authorized. */
export const transactionSettlements = mysqlTable("transaction_settlements", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull().unique(),
  status: mysqlEnum("status", ["pending", "under_review", "settled", "disputed", "waived"]).default("pending").notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  approvedSubtotalCents: int("approvedSubtotalCents").default(0).notNull(),
  depositAppliedCents: int("depositAppliedCents").default(0).notNull(),
  adjustmentsCents: int("adjustmentsCents").default(0).notNull(),
  finalAmountCents: int("finalAmountCents").default(0).notNull(),
  summary: text("summary"),
  receiptStorageKey: varchar("receiptStorageKey", { length: 512 }),
  reviewedByUserId: int("reviewedByUserId"),
  settledAt: timestamp("settledAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const transactionAdjustments = mysqlTable("transaction_adjustments", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  settlementId: int("settlementId"),
  adjustmentType: mysqlEnum("adjustmentType", ["deposit", "damage", "toll", "ticket", "cleaning", "fuel_charge", "other"]).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "waived", "disputed"]).default("pending").notNull(),
  amountCents: int("amountCents").notNull(),
  description: text("description").notNull(),
  evidenceStorageKey: varchar("evidenceStorageKey", { length: 512 }),
  reviewedByUserId: int("reviewedByUserId"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReferralProfile = typeof referralProfiles.$inferSelect;
export type Referral = typeof referrals.$inferSelect;
export type Commission = typeof commissions.$inferSelect;
export type RentalApplication = typeof rentalApplications.$inferSelect;
export type RentalApplicationDocument = typeof rentalApplicationDocuments.$inferSelect;
export type CustomerProfile = typeof customerProfiles.$inferSelect;
export type ReservationRequest = typeof reservationRequests.$inferSelect;
export type VehicleInquiry = typeof vehicleInquiries.$inferSelect;
export type VehicleTransaction = typeof vehicleTransactions.$inferSelect;
export type TransactionConsent = typeof transactionConsents.$inferSelect;
export type TransactionDocument = typeof transactionDocuments.$inferSelect;
export type TransactionAdditionalDriver = typeof transactionAdditionalDrivers.$inferSelect;
export type TransactionAgreement = typeof transactionAgreements.$inferSelect;
export type VehicleConditionReport = typeof vehicleConditionReports.$inferSelect;
export type TransactionEvent = typeof transactionEvents.$inferSelect;
export type FleetPartnerProfile = typeof fleetPartnerProfiles.$inferSelect;
export type FleetPartnerVehicleAssignment = typeof fleetPartnerVehicleAssignments.$inferSelect;
export type ServiceReport = typeof serviceReports.$inferSelect;
export type ServiceReportPhoto = typeof serviceReportPhotos.$inferSelect;
export type ServiceReportReviewEvent = typeof serviceReportReviewEvents.$inferSelect;

export const fleetTickets = mysqlTable("fleet_tickets", {
  id: int("id").autoincrement().primaryKey(),
  revision: int("revision").default(1).notNull(),
  citationNumber: varchar("citationNumber", { length: 100 }).notNull(),
  authority: varchar("authority", { length: 160 }).notNull(),
  duplicateKey: varchar("duplicateKey", { length: 64 }).notNull().unique(),
  plate: varchar("plate", { length: 32 }).notNull(),
  citedName: varchar("citedName", { length: 160 }),
  violationAt: timestamp("violationAt").notNull(),
  amountCents: int("amountCents").notNull(),
  photo: mediumtext("photo").notNull(),
  transactionId: int("transactionId"),
  createdBy: int("createdBy").notNull(),
  reviewedBy: int("reviewedBy"),
  authorizationReference: varchar("authorizationReference", { length: 240 }),
  status: mysqlEnum("status", ["review", "scheduled", "charging", "paid", "declined", "blocked", "uncertain", "void"]).default("review").notNull(),
  dueAt: timestamp("dueAt"),
  attemptedAt: timestamp("attemptedAt"),
  providerTransactionId: varchar("providerTransactionId", { length: 160 }),
  outcome: varchar("outcome", { length: 240 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("fleet_ticket_due_idx").on(table.status, table.dueAt)]);

export const fleetPilotReports = mysqlTable("fleet_pilot_reports", {
  id: int("id").autoincrement().primaryKey(),
  vehiclePassportId: int("vehiclePassportId").notNull().references(() => vehiclePassports.id),
  recordedBy: int("recordedBy").notNull().references(() => users.id),
  periodStart: varchar("periodStart", { length: 10 }).notNull(),
  periodDays: int("periodDays").notNull(),
  rentedDays: int("rentedDays").notNull(),
  rentCents: int("rentCents").notNull(),
  operatingCents: int("operatingCents").notNull(),
  debtCents: int("debtCents").notNull(),
  operatorFeeCents: int("operatorFeeCents").notNull(),
  reserveCents: int("reserveCents").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("fleet_pilot_vehicle_period").on(table.vehiclePassportId, table.periodStart),
]);


/** Immutable reconciled evidence and computed informational TrustScore snapshots. */
export const trustScoreImports = mysqlTable("trust_score_imports", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  applicationId: int("applicationId").notNull(),
  reportDigest: varchar("reportDigest", { length: 64 }).notNull(),
  sourceReference: varchar("sourceReference", { length: 160 }).notNull(),
  reason: varchar("reason", { length: 500 }).notNull(),
  payload: mediumtext("payload").notNull(),
  snapshot: mediumtext("snapshot").notNull(),
  reviewedByUserId: int("reviewedByUserId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("trust_score_import_user_idx").on(table.userId, table.id)]);
export const trustScoreSourceRefs = mysqlTable("trust_score_source_refs", {
  sourceHash: varchar("sourceHash", { length: 64 }).primaryKey(),
  userId: int("userId").notNull(),
});
