import { describe, expect, it } from "vitest";
import { kaiIntroduction, kaiPreviewReply, KAI_BOOKING_URL, rentalCreditProgramAnswer } from "./kaiSales";
describe("Kai test mode", () => {
  it("identifies the assistant and includes opt-out", () => {
    expect(kaiIntroduction("Alex Smith")).toContain("Hi Alex!");
    expect(kaiIntroduction()).toContain("Reply STOP");
  });
  it("handles opt-outs before other requests", () => expect(kaiPreviewReply("STOP, can I book?").disposition).toBe("opt_out"));
  it("hands off sensitive or unconfirmed details", () => expect(kaiPreviewReply("Can you guarantee approval?").disposition).toBe("handoff"));
  it("offers a link without claiming confirmation", () => {
    const r=kaiPreviewReply("Book tomorrow");expect(r.disposition).toBe("booking");expect(r.text).toContain(KAI_BOOKING_URL);expect(r.text).toContain("subject to confirmation");
  });
  it.each(["How much down?", "What is the deposit?", "Is a 25% down payment required?", "Is there a 50% deposit for a rental?"])("states the deposit requirement without advertising an amount: %s", question => {
    const reply = kaiPreviewReply(question);
    expect(reply.text).toContain("Deposit required");
    expect(reply.text).toContain("confirm the final terms");
    expect(reply.text).not.toMatch(/\d|\$|%/);
  });
  it.each([
    "How do I earn rental credit?",
    "Can I use the 50% credit toward a down payment?",
    "Do eligible rental payments earn program credit?",
  ])("explains rental credit separately from personal credit checks: %s", question => {
    const reply = kaiPreviewReply(question);
    expect(reply.disposition).toBe("continue");
    expect(reply.text).toContain("may earn up to 50%");
    expect(reply.text).toContain("when ready to lease");
    expect(reply.text).toContain("written agreement");
    expect(reply.text).not.toContain("25%");
  });
  it("keeps opt-outs and requested human support ahead of program information", () => {
    expect(kaiPreviewReply("STOP, what is the 50% program credit?").disposition).toBe("opt_out");
    expect(kaiPreviewReply("I want a human to discuss rental credit").disposition).toBe("handoff");
  });
  it.each(["Do you check my credit?", "Is a soft pull needed?", "Do I need good credit to rent?"])("explains the rent-to-own application policy for %s", question => {
    const reply = kaiPreviewReply(question);
    expect(reply.text).toContain("No credit check is required to apply for rent-to-own.");
    expect(reply.text).not.toContain("50%");
  });
  it.each([
    "Can I use a credit card?",
    "Is there a rental credit check?",
    "How can I build my credit score?",
    "Do you look at rental credit history?",
    "What does 50% mean?",
  ])("does not mistake other credit or percentage questions for program benefits: %s", question => {
    expect(rentalCreditProgramAnswer(question)).toBeNull();
  });
  it("keeps card payment questions with the team", () => {
    const reply = kaiPreviewReply("Can I use a credit card?");
    expect(reply.disposition).toBe("handoff");
    expect(reply.text).not.toContain("50%");
  });
  it("explains the distinction when program credit is explicitly compared with a credit score", () => {
    expect(rentalCreditProgramAnswer("Does rental credit improve my personal credit score?")).toContain("not a promise to improve your personal credit score");
  });
});
