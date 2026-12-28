import { randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { creditBuilderEnrollments as enrollment } from "../drizzle/schema";
import { router, protectedProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { consumeRateLimit } from "./rateLimit";
import {
  CREDIT_BUILDER_TERMS, enrollmentConfig, openHostedEnrollment, verifyHostedEnrollment,
} from "./creditBuilderProvider";

type Reader = Pick<NonNullable<Awaited<ReturnType<typeof getDb>>>, "select">;
async function record(db: Reader, userId: number) {
  return (await db.select().from(enrollment).where(eq(enrollment.userId, userId)).limit(1))[0];
}

// Availability controls new sign-ups. Honor already confirmed memberships even during outages.
export async function creditBuilderEnrolled(db: Reader, userId: number): Promise<boolean> {
  return Boolean((await record(db, userId))?.verifiedAt);
}

function unavailable(): never {
  throw new TRPCError({code: "SERVICE_UNAVAILABLE", message: "Secure enrollment is unavailable. You can continue your rental without Credit Builder."});
}

async function setup(userId: number, action: "start" | "refresh") {
  const config = enrollmentConfig();
  if (!config) unavailable();
  const limit = consumeRateLimit({key: "credit-builder:" + action + ":" + userId, limit: action === "start" ? 5 : 24, windowMs: 900_000});
  if (!limit.allowed) throw new TRPCError({code: "TOO_MANY_REQUESTS", message: "Please wait before trying again."});
  const db = await getDb();
  if (!db) unavailable();
  return { db, config };
}

export const creditBuilderRouter = router({
  status: protectedProcedure.query(async ({ctx}) => {
    ctx.res.setHeader("Cache-Control", "private, no-store");
    const db = await getDb();
    if (!db) unavailable();
    const row = await record(db, ctx.user.id);
    return {
      enrolled: Boolean(row?.verifiedAt),
      requested: Boolean(row && !row.verifiedAt),
      available: Boolean(enrollmentConfig()),
    };
  }),
  start: protectedProcedure.input(z.object({
    applicationType: z.enum(["rental","rent_to_own"]), optIn: z.literal(true),
  }).strict()).mutation(async ({ctx,input}) => {
    ctx.res.setHeader("Cache-Control", "private, no-store");
    const userId = ctx.user.id;
    const {db,config} = await setup(userId,"start");
    const current = await record(db, userId);
    if (current?.verifiedAt) return {url: null};
    // Retrying a handoff uses the same opaque membership reference. Never reset a prior verification.
    if (!current) {
      const values = {
        userId, reference: randomBytes(32).toString("hex"), applicationType: input.applicationType,
        consentVersion: CREDIT_BUILDER_TERMS, requestedAt: new Date(),
      };
      await db.insert(enrollment).values(values).onDuplicateKeyUpdate({ set: { userId: enrollment.userId } });
    }
    const saved = await record(db, userId);
    if (!saved || saved.consentVersion !== CREDIT_BUILDER_TERMS) unavailable();
    if (saved.verifiedAt) return {url:null};
    try {
      return {url: await openHostedEnrollment(config, saved.reference, saved.applicationType)};
    } catch { unavailable(); }
  }),
  // A user can ask to refresh but cannot supply the reference, identity data, price or outcome.
  refresh: protectedProcedure.input(z.void()).mutation(async ({ctx}) => {
    const userId = ctx.user.id;
    const {db,config} = await setup(userId,"refresh");
    const row = await record(db, userId);
    if (!row || row.verifiedAt) return {enrolled: Boolean(row?.verifiedAt)};
    if (row.consentVersion !== CREDIT_BUILDER_TERMS) unavailable();
    let confirmed: boolean;
    try { confirmed = await verifyHostedEnrollment(config, row.reference); }
    catch { unavailable(); }
    if (!confirmed) return {enrolled:false};
    await db.update(enrollment).set({verifiedAt:new Date()}).where(and(
      eq(enrollment.userId,userId), eq(enrollment.reference,row.reference), isNull(enrollment.verifiedAt),
    ));
    return {enrolled:await creditBuilderEnrolled(db,userId)};
  }),
});
