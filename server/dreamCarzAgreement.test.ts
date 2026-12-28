import { describe, expect, it } from "vitest";
import { dreamCarzAgreement as template, isBusinessAgreement } from "./dreamCarzAgreement";
import { charlesRentalAgreementDraft } from "./charlesRentalAgreementDraft";

describe("Business-approved rental agreement", () => {
  it("uses both documents and removes only the editor notes", () => {
    expect(isBusinessAgreement(template)).toBe(true);
    expect(template.content).toBe(charlesRentalAgreementDraft.content.split("\n\n").filter(p=>!p.startsWith("[[REVIEW:")).join("\n\n"));
    expect(template.content).toContain("{{RENTAL_SCHEDULE}}");
    expect(template.content).toContain("Rideshare Renters");
    expect(template).not.toHaveProperty("legalApprovedAt");
  });
  it("does not allow another document to inherit approval", () => {
    for (const change of [{isActive:false},{agreementType:"purchase"},{version:"different"},{content:template.content+"x"},{jurisdiction:"Texas"}])
      expect(isBusinessAgreement({...template,...change})).toBe(false);
  });
});
