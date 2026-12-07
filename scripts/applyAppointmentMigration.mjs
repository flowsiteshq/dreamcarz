import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const connection = await mysql.createConnection(process.env.DATABASE_URL);
try {
  await connection.execute(`CREATE TABLE IF NOT EXISTS appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NULL,
    appointmentType ENUM('rental_consultation','rent_to_own_consultation','vehicle_viewing','pickup_or_return','verification_help','service_appointment','account_support') NOT NULL,
    locationCode ENUM('lanham_md','houston_tx') NOT NULL,
    appointmentDate VARCHAR(10) NOT NULL,
    appointmentTime VARCHAR(5) NOT NULL,
    timezone VARCHAR(64) NOT NULL,
    durationMinutes INT NOT NULL DEFAULT 30,
    slotKey VARCHAR(64) NULL,
    contactName VARCHAR(160) NOT NULL,
    contactEmail VARCHAR(320) NOT NULL,
    contactPhone VARCHAR(32) NOT NULL,
    notes TEXT NULL,
    smsAppointmentConsent BOOLEAN NOT NULL DEFAULT FALSE,
    smsMarketingConsent BOOLEAN NOT NULL DEFAULT FALSE,
    smsConsentVersion VARCHAR(32) NULL,
    smsConsentRecordedAt TIMESTAMP NULL,
    status ENUM('requested','confirmed','completed','cancelled','reschedule_requested','no_show') NOT NULL DEFAULT 'requested',
    adminNote TEXT NULL,
    reviewedByUserId INT NULL,
    reviewedAt TIMESTAMP NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE INDEX appointments_active_slot_unique (slotKey),
    INDEX appointments_user_date_idx (userId, appointmentDate),
    INDEX appointments_status_date_idx (status, appointmentDate)
  )`);
  const [columns] = await connection.query("SHOW COLUMNS FROM appointments LIKE 'userId'");
  if (columns[0]?.Null === "NO") {
    await connection.execute("ALTER TABLE appointments MODIFY COLUMN userId INT NULL");
  }
  const [appointmentColumns] = await connection.query("SHOW COLUMNS FROM appointments");
  const existingColumns = new Set(appointmentColumns.map(column => column.Field));
  const additions = {
    smsAppointmentConsent: "BOOLEAN NOT NULL DEFAULT FALSE",
    smsMarketingConsent: "BOOLEAN NOT NULL DEFAULT FALSE",
    smsConsentVersion: "VARCHAR(32) NULL",
    smsConsentRecordedAt: "TIMESTAMP NULL",
  };
  for (const [name, definition] of Object.entries(additions)) {
    if (!existingColumns.has(name)) {
      await connection.execute(`ALTER TABLE appointments ADD COLUMN ${name} ${definition}`);
    }
  }
  const [alertColumns] = await connection.query("SHOW COLUMNS FROM staff_sms_notifications");
  const eventColumn = alertColumns.find(column => column.Field === "eventType");
  const recordColumn = alertColumns.find(column => column.Field === "sourceRecordType");
  if (!eventColumn?.Type.includes("'appointment_requested'")) {
    await connection.execute("ALTER TABLE staff_sms_notifications MODIFY COLUMN eventType ENUM('marketing_opt_in','associate_opt_in','associate_enrollment_activated','appointment_requested') NOT NULL");
  }
  if (!recordColumn?.Type.includes("'appointment'")) {
    await connection.execute("ALTER TABLE staff_sms_notifications MODIFY COLUMN sourceRecordType ENUM('marketing_lead','advertising_lead','associate_lead','associate_enrollment','appointment') NOT NULL");
  }
  console.log("Appointment scheduling, SMS consent, and staff alert schema ready.");
} finally {
  await connection.end();
}
