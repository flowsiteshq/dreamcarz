import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { creditBuilderEnrollments as enrollment, users } from "../drizzle/schema";
import { CREDIT_BUILDER_VERSION, validLastFour } from "../shared/creditBuilder";
import { router, protectedProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { consumeRateLimit } from "./rateLimit";

type Reader = Pick<NonNullable<Awaited<ReturnType<typeof getDb>>>, "select">;
async function record(db: Reader, userId: number) {
  return (await db.select().from(enrollment).where(eq(enrollment.userId, userId)).limit(1))[0];
}

function matchKey() {
  const key = process.env.CREDIT_BUILDER_MATCH_KEY;
  return key && /^[a-f0-9]{64}$/.test(key) ? Buffer.from(key,"hex") : null;
}

// A member's self-attestation qualifies for the DreamCarz deposit benefit only.
// Never use this as proof of identity, bureau verification or permission to report.
export function qualifiesForDeposit(row: {
  consentVersion: string; reference: string; verifiedAt: Date | null;
} | undefined) {
  return Boolean(row && (row.verifiedAt ||
    (row.consentVersion === CREDIT_BUILDER_VERSION && /^[a-f0-9]{64}$/.test(row.reference))));
}

export async function creditBuilderEnrolled(db: Reader, userId: number): Promise<boolean> {
  return qualifiesForDeposit(await record(db, userId));
}

function unavailable(): never {
  throw new TRPCError({code:"SERVICE_UNAVAILABLE", message:"Enrollment is temporarily unavailable. You can still continue your application."});
}

export const creditBuilderRouter = router({
  status: protectedProcedure.query(async ({ctx}) => {
    ctx.res.setHeader("Cache-Control","private, no-store");
    const db = await getDb();
    if (!db) unavailable();
    return {enrolled:await creditBuilderEnrolled(db,ctx.user.id), available:Boolean(matchKey())};
  }),
  enroll: protectedProcedure.input(z.object({
    applicationType: z.enum(["rental","rent_to_own"]),
    optIn: z.literal(true),
    version: z.literal(CREDIT_BUILDER_VERSION),
    lastFour: z.string().refine(validLastFour,"Enter only the last four digits."),
  }).strict()).mutation(async ({ctx,input}) => {
    ctx.res.setHeader("Cache-Control","private, no-store");
    const userId = ctx.user.id;
    if (ctx.req.method !== "POST" || ctx.req.headers["sec-fetch-site"] === "cross-site")
      throw new TRPCError({code:"FORBIDDEN"});
    if (!consumeRateLimit({key:"credit-builder:enroll:"+userId,limit:8,windowMs:900000}).allowed)
      throw new TRPCError({code:"TOO_MANY_REQUESTS",message:"Please wait before trying again."});
    const key = matchKey();
    if (!key) unavailable();
    const reference = createHmac("sha256",key)
      .update([CREDIT_BUILDER_VERSION,userId,input.lastFour].join("|")).digest("hex");
    const db = await getDb();
    if (!db) unavailable();
    return db.transaction(async tx => {
      // Serialize retries and simultaneous enrollment from the two application paths.
      const member = (await tx.select({id:users.id}).from(users).where(eq(users.id,userId)).for("update"))[0];
      if (!member) throw new TRPCError({code:"UNAUTHORIZED"});
      const previous = await record(tx,userId);
      if (!qualifiesForDeposit(previous)) {
        const values = {reference,applicationType:input.applicationType,
          consentVersion:CREDIT_BUILDER_VERSION,requestedAt:new Date()};
        if (previous) await tx.update(enrollment).set(values).where(eq(enrollment.userId,userId));
        else await tx.insert(enrollment).values({userId,...values});
      }
      return {enrolled:true as const,available:true as const};
    });
  }),
});
