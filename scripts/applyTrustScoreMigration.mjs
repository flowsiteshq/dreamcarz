import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const connection = await mysql.createConnection(process.env.DATABASE_URL);
try {
  // Additive-only, idempotent migration. No existing account or payment rows
  // are rewritten or populated with fabricated data.
  await connection.execute(`CREATE TABLE IF NOT EXISTS trust_score_imports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NOT NULL,
    applicationId INT NOT NULL,
    reportDigest VARCHAR(64) NOT NULL,
    sourceReference VARCHAR(160) NOT NULL,
    reason VARCHAR(500) NOT NULL,
    payload MEDIUMTEXT NOT NULL,
    snapshot MEDIUMTEXT NOT NULL,
    reviewedByUserId INT NOT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX trust_score_import_user_idx (userId, id)
  )`);
  await connection.execute(`CREATE TABLE IF NOT EXISTS trust_score_source_refs (
    sourceHash VARCHAR(64) PRIMARY KEY NOT NULL,
    userId INT NOT NULL
  )`);
  console.log("TrustScore informational reconciliation schema ready.");
} finally { await connection.end(); }
