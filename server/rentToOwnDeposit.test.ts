import { describe, expect, it } from "vitest";
import { isVerifiedRentToOwnHold } from "./rentToOwnDepositVerification";

const xml = `<nm_response><transaction><transaction_id>1234567</transaction_id><condition>pending</condition><currency>USD</currency><authorization_code>ABC123</authorization_code><product><sku>RTO123ABC</sku><quantity>1.0000</quantity></product><action><amount>300.00</amount><action_type>auth</action_type><success>1</success></action></transaction></nm_response>`;

describe("rent-to-own security hold", () => {
  it("requires a pending successful $300 authorization for the unique checkout item", () => {
    expect(isVerifiedRentToOwnHold(xml, "1234567", "RTO123ABC")).toBe(true);
  });
  it.each([
    xml.replace("300.00", "299.00"), xml.replace("auth</action_type>", "sale</action_type>"),
    xml.replace("pending", "complete"), xml.replace("USD", "EUR"),
    xml.replace("RTO123ABC", "OTHER"), xml.replace("1.0000", "2.0000"),
    xml.replace("<success>1", "<success>0"),
    xml.replace("</transaction>", "<action><action_type>capture</action_type><success>1</success></action></transaction>"),
  ])("rejects an invalid gateway return", invalid => {
    expect(isVerifiedRentToOwnHold(invalid, "1234567", "RTO123ABC")).toBe(false);
  });
});
