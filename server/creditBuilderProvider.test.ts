import { afterEach, expect, it, vi } from "vitest";
import { enrollmentConfig, openHostedEnrollment, verifyHostedEnrollment, CREDIT_BUILDER_TERMS } from "./creditBuilderProvider";
import { creditBuilderDepositCents } from "../shared/creditBuilder";

const config = {origin:"https://enroll.example.test",key:"fixture".repeat(6)};
const reference = "a".repeat(64);
const good = {
  reference, mode:"live", program:"credit_builder", status:"enrolled",
  fullSsnVerified:true, identityMatched:true, reportingConsent:true, consentVersion:CREDIT_BUILDER_TERMS,
};
afterEach(() => {vi.unstubAllGlobals();vi.unstubAllEnvs();});

it("requires explicit approval and trusted configuration", () => {
  vi.stubEnv("CREDIT_BUILDER_ENROLLMENT_APPROVED","false");
  vi.stubEnv("CREDIT_BUILDER_ENROLLMENT_ORIGIN",config.origin);
  vi.stubEnv("CREDIT_BUILDER_ENROLLMENT_KEY",config.key);
  expect(enrollmentConfig()).toBeNull();
  vi.stubEnv("CREDIT_BUILDER_ENROLLMENT_APPROVED","true");
  expect(enrollmentConfig()).toEqual(config);
  vi.stubEnv("CREDIT_BUILDER_ENROLLMENT_ORIGIN","http://enroll.example.test");
  expect(enrollmentConfig()).toBeNull();
});

it("limits hosted enrollment to a single-use link on the configured origin", async () => {
  const url = config.origin + "/enroll/" + "b".repeat(48);
  const post = vi.fn(async () => Response.json({url, mode:"live", reference}));
  vi.stubGlobal("fetch",post);
  expect(await openHostedEnrollment(config,reference,"rental")).toEqual(url);
  expect(post).toHaveBeenCalledWith(config.origin + "/v1/sessions", expect.objectContaining({redirect:"error"}));
  for (const invalid of [url + "?token=x", url.replace("enroll.example","wrong.example"), url.replace("https:","http:")]) {
    post.mockResolvedValueOnce(Response.json({url:invalid,mode:"live",reference}));
    await expect(openHostedEnrollment(config,reference,"rent_to_own")).rejects.toThrow();
  }
});

it("keeps the full deposit until secure live enrollment and identity are verified", async () => {
  const post=vi.fn(async () => Response.json(good));
  vi.stubGlobal("fetch",post);
  for (const patch of [{status:"requested"},{status:"pending"},{mode:"test"},{fullSsnVerified:false},
    {reference:"other"},{consentVersion:"obsolete"},{identityMatched:false},{reportingConsent:false},{program:"other"}]) {
    post.mockResolvedValueOnce(Response.json({...good,...patch}));
    expect(creditBuilderDepositCents(30000,await verifyHostedEnrollment(config,reference))).toBe(30000);
  }
  expect(creditBuilderDepositCents(30000,await verifyHostedEnrollment(config,reference))).toBe(20000);
});
