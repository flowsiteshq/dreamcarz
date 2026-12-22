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
    depositConsentAt: "TIMESTAMP NULL",
    depositCheckoutSku: "VARCHAR(96) NULL",
    depositHoldVerifiedAt: "TIMESTAMP NULL",
    depositGatewayTransactionId: "VARCHAR(160) NULL",
  };
  for (const [name, definition] of Object.entries(additions)) {
    if (!columns.some(column => column.Field === name)) {
      await connection.execute(`ALTER TABLE rental_applications ADD COLUMN ${name} ${definition}`);
    }
  }
  const [indexes] = await connection.query("SHOW INDEX FROM rental_applications");
  if (!indexes.some(index => index.Key_name === "rental_application_user_type_unique")) {
    await connection.execute("ALTER TABLE rental_applications ADD UNIQUE INDEX rental_application_user_type_unique (userId, applicationType)");
  }
  if (indexes.some(index => index.Key_name === "rental_applications_userId_unique")) {
    await connection.execute("ALTER TABLE rental_applications DROP INDEX rental_applications_userId_unique");
  }
  console.log("Rent-to-own intake schema ready.");
} finally {
  await connection.end();
}
