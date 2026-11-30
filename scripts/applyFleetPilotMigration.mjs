import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const migration = await readFile(new URL("../drizzle/0064_sparta_fleet_pilot.sql", import.meta.url), "utf8");
const [createTable, ...constraints] = migration.trim().split("--> statement-breakpoint");
const db = await mysql.createConnection(process.env.DATABASE_URL);
try {
  await db.execute(createTable.replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS "));
  for (const statement of constraints) {
    try {
      await db.execute(statement);
    } catch (error) {
      if (error.code !== "ER_FK_DUP_NAME") throw error;
    }
  }
  await db.execute("SELECT vehiclePassportId, recordedBy, periodStart, periodDays, rentedDays, rentCents, operatingCents, debtCents, operatorFeeCents, reserveCents FROM fleet_pilot_reports LIMIT 0");
  console.log("Fleet pilot schema ready.");
} finally {
  await db.end();
}
