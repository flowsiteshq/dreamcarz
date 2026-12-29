import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const connection = await mysql.createConnection(process.env.DATABASE_URL);
try {
  const [columns] = await connection.query("SHOW COLUMNS FROM rental_applications");
  if (!columns.some(column => column.Field === "applicationType")) {
    await connection.execute("ALTER TABLE rental_applications ADD COLUMN applicationType ENUM('rental','rent_to_own') NOT NULL DEFAULT 'rental'");
  }
  if (!columns.some(column => column.Field === "identityProviderSessionId")) {
    await connection.execute("ALTER TABLE rental_applications ADD COLUMN identityProviderSessionId VARCHAR(160)");
  }
  const additions = {
    insuranceChoice: "ENUM('own_insurance','needs_insurance') NULL",
    insuranceCarrier: "VARCHAR(120) NULL",
    insurancePolicyLastFour: "VARCHAR(4) NULL",
    insuranceExpiry: "VARCHAR(10) NULL",
    softCreditConsentAt: "TIMESTAMP NULL",
    rentalPlanSnapshot: "TEXT NULL",
    pickupDepositMethod: "VARCHAR(24) NULL",
    pickupDepositVehicle: "VARCHAR(96) NULL",
    pickupDepositReceivedAt: "TIMESTAMP NULL",
    pickupDepositReceivedBy: "INT NULL",
    agreementStatus: "ENUM('not_prepared','awaiting_signature','signed') NOT NULL DEFAULT 'not_prepared'",
    agreementVersion: "VARCHAR(64) NULL",
    agreementContentSnapshot: "TEXT NULL",
    agreementSignerName: "VARCHAR(160) NULL",
    agreementSignerAcknowledgedAt: "TIMESTAMP NULL",
    agreementSignatureHash: "VARCHAR(128) NULL",
    agreementSignedDocumentKey: "VARCHAR(512) NULL",
    agreementSignedAt: "TIMESTAMP NULL",
    depositConsentAt: "TIMESTAMP NULL",
    depositAmountCents: "INT NULL",
    depositCheckoutSku: "VARCHAR(96) NULL",
    depositHoldVerifiedAt: "TIMESTAMP NULL",
    depositGatewayTransactionId: "VARCHAR(160) NULL",
    insuranceDailyConsentAt: "TIMESTAMP NULL",
    insuranceVaultId: "VARCHAR(160) NULL",
    insuranceBillingStatus: "ENUM('inactive','active','stopped','manual_review') NOT NULL DEFAULT 'inactive'",
    insuranceCoverageReference: "VARCHAR(160) NULL",
    insuranceCoverageStart: "VARCHAR(10) NULL",
    insuranceCoverageThrough: "VARCHAR(10) NULL",
    insuranceBillingTimezone: "VARCHAR(64) NULL",
    insuranceBillingActivatedBy: "INT NULL",
    insuranceBillingStoppedAt: "TIMESTAMP NULL",
  };
  for (const [name, definition] of Object.entries(additions)) {
    if (!columns.some(column => column.Field === name)) {
      await connection.execute(`ALTER TABLE rental_applications ADD COLUMN ${name} ${definition}`);
    }
  }
  await connection.execute('CREATE TABLE IF NOT EXISTS credit_builder_enrollments (' +
    'userId INT PRIMARY KEY, reference VARCHAR(64) NOT NULL UNIQUE, ' +
    "applicationType ENUM('rental','rent_to_own') NOT NULL, " +
    'consentVersion VARCHAR(48) NOT NULL, requestedAt TIMESTAMP NOT NULL, verifiedAt TIMESTAMP NULL)');
  await connection.execute("CREATE TABLE IF NOT EXISTS staff_payment_receipts (receiptKey VARCHAR(96) PRIMARY KEY, recordType VARCHAR(24) NOT NULL, recordId INT NOT NULL, staffId INT NOT NULL, amountCents INT NOT NULL, createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
  const [indexes] = await connection.query("SHOW INDEX FROM rental_applications");
  if (!indexes.some(index => index.Key_name === "rental_application_user_type_unique")) {
    await connection.execute("ALTER TABLE rental_applications ADD UNIQUE INDEX rental_application_user_type_unique (userId, applicationType)");
  }
  if (indexes.some(index => index.Key_name === "rental_applications_userId_unique")) {
    await connection.execute("ALTER TABLE rental_applications DROP INDEX rental_applications_userId_unique");
  }
  await connection.execute(`CREATE TABLE IF NOT EXISTS rent_to_own_insurance_charges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    applicationId INT NOT NULL,
    billingDate VARCHAR(10) NOT NULL,
    amountCents INT NOT NULL,
    status ENUM('processing','paid','declined','uncertain','skipped') NOT NULL DEFAULT 'processing',
    gatewayTransactionId VARCHAR(160) NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE INDEX rto_insurance_application_day_unique (applicationId, billingDate)
  )`);
  await connection.execute(`CREATE TABLE IF NOT EXISTS application_condition_reports (
    id INT AUTO_INCREMENT PRIMARY KEY, applicationId INT NOT NULL, vehicleId VARCHAR(96) NOT NULL, vehicleName VARCHAR(160) NOT NULL,
    stage ENUM('pickup','return') NOT NULL, status ENUM('open','submitted') NOT NULL DEFAULT 'open', openedByUserId INT NOT NULL,
    completedByUserId INT NULL, odometerReading INT NULL, fuelLevel VARCHAR(32) NULL, notes TEXT NULL,
    submittedAt TIMESTAMP NULL, createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE INDEX application_condition_report_stage_unique(applicationId,stage)
  )`);
  await connection.execute(`CREATE TABLE IF NOT EXISTS application_condition_photos (
    id INT AUTO_INCREMENT PRIMARY KEY, reportId INT NOT NULL, userId INT NOT NULL, capturedByUserId INT NOT NULL,
    \`view\` ENUM('front','rear','driver_side','passenger_side','interior','odometer') NOT NULL,
    storageKey VARCHAR(512) NOT NULL, originalFilename VARCHAR(120) NOT NULL, contentType VARCHAR(128) NOT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX application_condition_photos_report(reportId)
  )`);
  console.log("Rent-to-own intake, billing and condition inspection schema ready.");
} finally {
  await connection.end();
}
