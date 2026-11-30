import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { fleetPilotReports, vehiclePassports } from "../drizzle/schema";
import { adminProcedure, router } from "./_core/trpc";
import { getDb } from "./db";

const cents = z.number().int().min(0).max(100_000_000);

async function requireDb() {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Pilot records are temporarily unavailable." });
  }
  return db;
}

export const fleetPilotRouter = router({
  list: adminProcedure.query(async () => {
    const db = await requireDb();
    return db.select({
      id: fleetPilotReports.id,
      vehiclePassportId: fleetPilotReports.vehiclePassportId,
      vehicleName: vehiclePassports.vehicleName,
      periodStart: fleetPilotReports.periodStart,
      periodDays: fleetPilotReports.periodDays,
      rentedDays: fleetPilotReports.rentedDays,
      rentCents: fleetPilotReports.rentCents,
      operatingCents: fleetPilotReports.operatingCents,
      debtCents: fleetPilotReports.debtCents,
      operatorFeeCents: fleetPilotReports.operatorFeeCents,
      reserveCents: fleetPilotReports.reserveCents,
    }).from(fleetPilotReports)
      .innerJoin(vehiclePassports, eq(vehiclePassports.id, fleetPilotReports.vehiclePassportId))
      .orderBy(desc(fleetPilotReports.periodStart), desc(fleetPilotReports.id));
  }),
  record: adminProcedure.input(z.object({
    vehiclePassportId: z.number().int().positive(),
    periodStart: z.string().date(),
    periodDays: z.number().int().min(1).max(7),
    rentedDays: z.number().int().min(0).max(7),
    rentCents: cents,
    operatingCents: cents,
    debtCents: cents,
    operatorFeeCents: cents,
    reserveCents: cents,
  }).refine(input => input.rentedDays <= input.periodDays, {
    path: ["rentedDays"],
    message: "Rental days must fit inside the reporting period.",
  })).mutation(async ({ ctx, input }) => {
    const db = await requireDb();
    // Lock the vehicle row so simultaneous submissions cannot create overlapping periods.
    await db.transaction(async tx => {
      const [vehicle] = await tx.select({ id: vehiclePassports.id }).from(vehiclePassports)
        .where(eq(vehiclePassports.id, input.vehiclePassportId)).for("update");
      if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Select an existing fleet vehicle." });
      const periods = await tx.select({
        start: fleetPilotReports.periodStart,
        days: fleetPilotReports.periodDays,
      }).from(fleetPilotReports).where(eq(fleetPilotReports.vehiclePassportId, vehicle.id));
      const day = 86_400_000;
      const start = Date.parse(input.periodStart);
      if (periods.some(period => {
        const existingStart = Date.parse(period.start);
        return start < existingStart + period.days * day && existingStart < start + input.periodDays * day;
      })) {
        throw new TRPCError({ code: "CONFLICT", message: "This vehicle already has a report covering part of that period." });
      }
      await tx.insert(fleetPilotReports).values({ ...input, recordedBy: ctx.user.id });
    });
    return { saved: true };
  }),
});
