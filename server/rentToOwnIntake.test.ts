import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { getDb } from "./db";
import { appRouter } from "./routers";

vi.mock("./db", () => ({ getDb: vi.fn() }));
vi.mock("./rentToOwnDeposit", async original => ({
  ...await original<typeof import("./rentToOwnDeposit")>(),
  rentToOwnDepositReady: () => false,
}));

afterEach(() => vi.mocked(getDb).mockReset());

it("keeps the retired authorization out of the application and review queue", () => {
  for (const name of ["RentalOnboarding", "AdminOperations"]) {
    const page = readFileSync("client/src/pages/dashboard/" + name + ".tsx", "utf8");
    expect(page).not.toMatch(/softCreditConsent|RTO_SOFT_CREDIT_CONSENT|soft credit/i);
  }
});

it("accepts a rent-to-own application without a credit inquiry while enforcing insurance and deposit", async () => {
  const caller = appRouter.createCaller({
    user: { id: 108, role: "user" }, req: { headers: {}, ip: "192.0.2.15" }, res: {},
  } as never).rentalOnboarding;
  const applicationType = "rent_to_own" as const;
  const draft = {
    applicationType, phone: "3015550100", addressLine1: "Test address",
    dateOfBirth: "1992-06-20", licenseState: "MD", licenseExpiresOn: "2035-01-01",
    drivingExperience: "3–5 years", rentalPurpose: "Commuting", requestedStartDate: "2030-05-02",
    insuranceChoice: "needs_insurance" as const,
  };
  const app = { id: 11, status: "in_progress", applicationType, softCreditConsentAt: null,
    verificationProvider: "aws_face_liveness", identityVerificationStatus: "manual_review" };
  const set = vi.fn((values: Record<string, unknown>) => ({
    where: async () => { Object.assign(app, values); return [{ affectedRows: 1 }]; },
  }));
  const select = (fields?: {documentType?: unknown}) => ({ from: () => ({
    where: () => fields?.documentType ? [{ documentType: "license_front" }] : { limit: async () => [app] },
  }) });
  vi.mocked(getDb).mockResolvedValue({ select, update: () => ({ set }) } as never);

  await expect(caller.saveDraft({ applicationType, currentStep: 3 })).rejects.toThrow(/insurance/);
  for (const currentStep of [3, 4, 5]) {
    await caller.saveDraft({ ...draft, currentStep });
  }
  const submit = () => caller.submitApplication({ applicationType, identityConsent: true, rentalTermsConsent: true });
  await expect(submit()).rejects.toThrow(/sign/);
  Object.assign(app, { agreementStatus:"signed", agreementSignedAt:new Date(), agreementSignedDocumentKey:"fixture.pdf" });
  await expect(submit()).rejects.toThrow(/deposit/);
  await expect(caller.requestSecurityDeposit({ authorizeHold: true, expectedAmountCents: 20000 })).rejects.toMatchObject({code:"CONFLICT"});
  expect(app).not.toHaveProperty("depositConsentAt");
  await caller.requestSecurityDeposit({ authorizeHold: true, expectedAmountCents: 30000 });
  expect(app).toMatchObject({ depositAmountCents: 30000, depositConsentAt: expect.any(Date) });
  await expect(submit()).resolves.toEqual({ success: true, status: "under_review" });
  for (const [patch] of set.mock.calls) expect(patch).not.toHaveProperty("softCreditConsentAt");
});
