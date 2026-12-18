import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ getDb: vi.fn() }));
import { getDb } from "./db";
import { appRouter } from "./routers";
import { resetRateLimitsForTests } from "./rateLimit";
import { supportRequests, supportRequestEvents } from "../drizzle/schema";

const caller = appRouter.createCaller({user:null,req:{headers:{},ip:"192.0.2.10"},res:{}} as never);
const input = {
  name: "Priority Test",
  email: "test@example.test",
  message: "Please add me to the Dream Carz Credit Builder priority list.",
  topic:"credit_builder_priority" as const,
  consentToContact:true,
};

describe("Credit Builder priority list",()=>{
  beforeEach(()=>{vi.mocked(getDb).mockReset();resetRateLimitsForTests()});
  afterEach(()=>resetRateLimitsForTests());
  it("records interest and consent in the team queue with one audit event", async()=>{
    const values=vi.fn().mockResolvedValue([{insertId:42}]);
    const insert=vi.fn(()=>({values}));
    const transaction=vi.fn(fn=>fn({insert}));
    vi.mocked(getDb).mockResolvedValue({transaction} as never);
    const result=await caller.supportRequests.contact(input);
    expect(result.success).toBe(true);
    expect(insert.mock.calls).toEqual([[supportRequests],[supportRequestEvents]]);
    expect(values).toHaveBeenCalledWith(expect.objectContaining({
      reference:result.reference,userId:0,subject:"Credit Builder priority list",
      description:expect.stringContaining("Consent: contact about Credit Builder"),
    }));
    await expect(caller.supportRequests.queue()).rejects.toMatchObject({code:"UNAUTHORIZED"});
  });
  it("does not accept a priority registration without contact consent",async()=>{
    await expect(caller.supportRequests.contact({...input,consentToContact:false})).rejects.toMatchObject({code:"BAD_REQUEST"});
    await expect(caller.supportRequests.contact({...input,consentToContact:undefined})).rejects.toMatchObject({code:"BAD_REQUEST"});
    expect(getDb).not.toHaveBeenCalled();
  });
  it("does not show success when storage is unavailable",async()=>{
    vi.mocked(getDb).mockResolvedValue(null);
    await expect(caller.supportRequests.contact(input)).rejects.toMatchObject({code:"SERVICE_UNAVAILABLE"});
  });
  it("retains ordinary contact form compatibility",async()=>{
    const values=vi.fn().mockResolvedValue([{insertId:43}]);
    vi.mocked(getDb).mockResolvedValue({transaction:vi.fn(fn=>fn({insert:()=>({values})}))} as never);
    await caller.supportRequests.contact({name:"Alex Driver",email:"alex@example.test",message:"I have a question about the fleet."});
    expect(values).toHaveBeenCalledWith(expect.objectContaining({subject:"Website contact inquiry"}));
  });
});
