import { describe, expect, it } from "vitest";
import { kaiIntroduction, kaiPreviewReply, KAI_BOOKING_URL } from "./kaiSales";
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
  it("answers program FAQ", () => expect(kaiPreviewReply("How much down?").text).toContain("Deposit Required"));
});
