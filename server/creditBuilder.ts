import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, protectedProcedure } from "./_core/trpc";

// Older tabs use this API to price deposits. Never advertise a benefit or
// process last-four submissions from those clients. Retain past records.
export const creditBuilderRouter = router({
  status: protectedProcedure.query(({ctx}) => {
    ctx.res.setHeader("Cache-Control","private, no-store");
    return { enrolled: false, available: false };
  }),
  enroll: protectedProcedure.input(z.unknown()).mutation(() => {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "This deposit offer has ended. Refresh your application to review the standard deposit.",
    });
  }),
});
