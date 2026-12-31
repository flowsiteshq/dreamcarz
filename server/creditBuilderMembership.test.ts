import { afterEach, expect, it, vi } from "vitest";
import { creditBuilderRouter } from "./creditBuilder";
import { getDb } from "./db";

vi.mock("./db", () => ({ getDb: vi.fn() }));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it("closes the offer on older clients without reading or writing enrollment data", async () => {
  vi.stubEnv("CREDIT_BUILDER_MATCH_KEY", "ab".repeat(32));
  const caller = creditBuilderRouter.createCaller({
    user: { id: 44 }, req: { method: "POST", headers: {} }, res: { setHeader: vi.fn() },
  } as never);
  expect(await caller.status()).toEqual({enrolled: false, available: false});
  for (const applicationType of ["rental", "rent_to_own"]) {
    await expect(caller.enroll({
      applicationType, optIn: true, version: "dreamcarz-last4-v1", lastFour: "0012",
    })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  }
  expect(getDb).not.toHaveBeenCalled();
});
