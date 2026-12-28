import { afterEach, expect, it, vi } from "vitest";
import { creditBuilderRouter, qualifiesForDeposit } from "./creditBuilder";
import { getDb } from "./db";
import { CREDIT_BUILDER_VERSION, validLastFour, creditBuilderDepositCents } from "../shared/creditBuilder";

vi.mock("./db",()=>({getDb:vi.fn()}));
afterEach(()=>{vi.unstubAllEnvs(); vi.clearAllMocks();});

it("accepts only four digits, preserving leading zeroes",()=>{
  expect(validLastFour("0012")).toBe(true);
  for (const value of ["","0000","123","12345","123456789","123-45-6789","12 3","12ab","1234\n",1234,null])
    expect(validLastFour(value)).toBe(false);
});

it("confirms a voluntary membership once, keeps the digits out of database rows and responses, and leaves bureau verification empty", async()=>{
  vi.stubEnv("CREDIT_BUILDER_MATCH_KEY","ab".repeat(32));
  const caller = creditBuilderRouter.createCaller({user:{id:44},req:{method:"POST",headers:{}},res:{setHeader:vi.fn()}} as never);
  const input={applicationType:"rental" as const, optIn:true as const, lastFour:"0012", version:CREDIT_BUILDER_VERSION};
  for (const bad of [{optIn:false},{lastFour:"123456789"},{version:"old"},{ssn:"invalid"},{amount:1}])
    await expect(caller.enroll({...input,...bad} as typeof input)).rejects.toThrow();
  expect(getDb).not.toHaveBeenCalled();
  const rows:Record<string,unknown>[]=[];
  const db={select:()=>({from:()=>({where:()=>({limit:()=>rows,for:()=>[{id:44}]})})}),
    transaction:async(fn:(tx:unknown)=>unknown)=>fn(db),
    insert:()=>({values:(row:Record<string,unknown>)=>rows.push(row)})};
  vi.mocked(getDb).mockResolvedValue(db as never);
  expect(await caller.status()).toEqual({enrolled:false,available:true});
  expect(await caller.enroll(input)).toEqual({enrolled:true,available:true});
  await caller.enroll({...input,applicationType:"rent_to_own"});
  expect(rows).toHaveLength(1);
  expect(Object.keys(rows[0]).sort()).toEqual(["applicationType","consentVersion","reference","requestedAt","userId"]);
  expect(rows[0].reference).toMatch(/^[a-f0-9]{64}$/);
  expect(await caller.status()).toEqual({enrolled:true,available:true});
  expect(creditBuilderDepositCents(30000,(await caller.status()).enrolled)).toBe(20000);
  expect(qualifiesForDeposit({verifiedAt:null,consentVersion:"hosted-enrollment-v1",reference:"b".repeat(64)})).toBe(false);
});
