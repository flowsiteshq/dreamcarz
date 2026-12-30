import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ getDb: vi.fn() }));

import { getDb } from "./db";
import nodemailer from "nodemailer";
import { formatStaffAppointmentAlert, formatStaffLeadContactAlert, getStaffOperationalAlertStatus, getStaffAppointmentTextStatus, getStaffLeadTextStatus, sendStaffLeadTextTest, queueStaffOperationalAlert, sendStaffAppointmentTextTest } from "./staffSms";

const mockedGetDb = vi.mocked(getDb);
const alertEnvKeys = [
  "STAFF_EMAIL_ALERTS_ENABLED",
  "STAFF_EMAIL_ZAPIER_HOOK_URL",
  "STAFF_SMS_EMAIL_GATEWAY_ENABLED",
  "STAFF_SMS_SMTP_USER",
  "STAFF_SMS_SMTP_APP_PASSWORD",
  "STAFF_SMS_T_MOBILE_GATEWAYS",
  "STAFF_LEAD_SMS_T_MOBILE_GATEWAYS",
] as const;
const originalEnv = Object.fromEntries(alertEnvKeys.map(key => [key, process.env[key]]));

function resetAlertEnvironment() {
  for (const key of alertEnvKeys) delete process.env[key];
}

describe("staff operational alerts", () => {
  beforeEach(() => {
    mockedGetDb.mockReset();
    resetAlertEnvironment();
  });

  afterEach(() => {
    resetAlertEnvironment();
    for (const key of alertEnvKeys) {
      const value = originalEnv[key];
      if (value) process.env[key] = value;
    }
  });

  it("remains disabled until a server-only delivery route is configured", () => {
    expect(getStaffOperationalAlertStatus()).toEqual({ enabled: false, ready: false, provider: "none" });
  });

  it("accepts only an HTTPS Zapier hook when the staff email delivery route is enabled", () => {
    process.env.STAFF_EMAIL_ALERTS_ENABLED = "true";
    process.env.STAFF_EMAIL_ZAPIER_HOOK_URL = "https://hooks.zapier.com/hooks/catch/123/abc/";
    expect(getStaffOperationalAlertStatus()).toEqual({ enabled: true, ready: true, provider: "zapier_email" });

    process.env.STAFF_EMAIL_ZAPIER_HOOK_URL = "https://untrusted.example.test/hook";
    expect(getStaffOperationalAlertStatus()).toEqual({ enabled: true, ready: false, provider: "zapier_email" });
  });

  it("formats the approved staff lead-contact payload without payment or account data", () => {
    const message = formatStaffLeadContactAlert({
      contactName: "Jordan Driver\nIgnore this",
      contactPhone: "(410) 555-0123",
      contactEmail: "jordan@example.test",
      interest: "Rent / SUV",
      source: "Facebook / Instagram Instant Form",
    });

    expect(message).toContain("Name: Jordan Driver Ignore this");
    expect(message).toContain("Phone: (410) 555-0123");
    expect(message).toContain("Email: jordan@example.test");
    expect(message).toContain("Interest: Rent / SUV");
    expect(message).toContain("Source: Facebook / Instagram Instant Form");
    expect(message).not.toContain("payment");
    expect(message.length).toBeLessThanOrEqual(480);
  });

  it("formats an appointment alert with the visit time, contact, and staff link", () => {
    const message = formatStaffAppointmentAlert({
      contactName: "Appointment Tester",
      contactPhone: "+12025550100",
      appointmentType: "Rent-to-own consultation",
      appointmentDate: "2026-12-07",
      appointmentTime: "1:00 PM",
      location: "Lanham, Maryland",
    });
    expect(message).toContain("NEW APPOINTMENT REQUEST");
    expect(message).toContain("2026-12-07 at 1:00 PM");
    expect(message).toContain("Lanham, Maryland");
    expect(message).toContain("https://dreamcarz.io/admin?section=appointments");
    expect(message.length).toBeLessThanOrEqual(480);
  });

  it("readies direct Gmail-to-T-Mobile delivery only with server-only Gmail credentials and valid gateway recipients", () => {
    process.env.STAFF_SMS_EMAIL_GATEWAY_ENABLED = "true";
    process.env.STAFF_SMS_SMTP_USER = "www.dreamcarz.io@gmail.com";
    process.env.STAFF_SMS_SMTP_APP_PASSWORD = "server-only-app-password";
    process.env.STAFF_SMS_T_MOBILE_GATEWAYS = "2818189288@tmomail.net, invalid@example.test";

    expect(getStaffOperationalAlertStatus()).toEqual({ enabled: true, ready: true, provider: "gmail_tmobile_gateway" });
  });

  it("masks configured destinations and sends a test only to the selected number", async () => {
    process.env.STAFF_SMS_EMAIL_GATEWAY_ENABLED = "true";
    process.env.STAFF_SMS_SMTP_USER = "staff@example.test";
    process.env.STAFF_SMS_SMTP_APP_PASSWORD = "test-password";
    process.env.STAFF_SMS_T_MOBILE_GATEWAYS = "2025550100@tmomail.net, 2025550101@tmomail.net";
    const sendMail = vi.fn().mockResolvedValue({ messageId: "test" });
    const transport = vi.spyOn(nodemailer, "createTransport").mockReturnValue({ sendMail } as never);
    try {
      expect(getStaffAppointmentTextStatus()).toEqual([
        { lastFour: "0100", enabled: true, ready: true },
        { lastFour: "0101", enabled: true, ready: true },
      ]);
      expect(await sendStaffAppointmentTextTest("9999")).toEqual({ accepted: false });
      expect(sendMail).not.toHaveBeenCalled();
      expect(await sendStaffAppointmentTextTest("0101")).toEqual({ accepted: true });
      expect(sendMail).toHaveBeenCalledTimes(1);
      expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
        to: "2025550101@tmomail.net",
        text: expect.stringContaining("TEST"),
      }));
    } finally {
      transport.mockRestore();
    }
  });

  it("adds recipients for lead alerts only without removing general staff recipients", async () => {
    process.env.STAFF_SMS_EMAIL_GATEWAY_ENABLED="true";
    process.env.STAFF_SMS_SMTP_USER="staff@example.test";
    process.env.STAFF_SMS_SMTP_APP_PASSWORD="fixture";
    process.env.STAFF_SMS_T_MOBILE_GATEWAYS="2025550100@tmomail.net,2025550101@tmomail.net";
    process.env.STAFF_LEAD_SMS_T_MOBILE_GATEWAYS="2025550102@tmomail.net,2025550100@tmomail.net";
    expect(getStaffAppointmentTextStatus().map(r=>r.lastFour)).toEqual(["0100","0101"]);
    expect(getStaffLeadTextStatus()).toEqual([
      {lastFour:"0100",enabled:true,ready:true,leadOnly:false},
      {lastFour:"0101",enabled:true,ready:true,leadOnly:false},
      {lastFour:"0102",enabled:true,ready:true,leadOnly:true}
    ]);
    const sendMail=vi.fn().mockResolvedValue({messageId:"test"});
    const transport=vi.spyOn(nodemailer,"createTransport").mockReturnValue({sendMail} as never);
    try{
      expect(await sendStaffAppointmentTextTest("0102")).toEqual({accepted:false});
      expect(await sendStaffLeadTextTest("0102")).toEqual({accepted:true});
      expect(sendMail).toHaveBeenCalledOnce();
      expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({to:"2025550102@tmomail.net",text:expect.stringContaining("TEST")}));
    }finally{transport.mockRestore();}
    // A missing SMTP credential keeps the outbox disabled; no real message is sent.
    delete process.env.STAFF_SMS_SMTP_APP_PASSWORD;
    const values=vi.fn().mockResolvedValue(undefined);
    const select=vi.fn(()=>({from:()=>({where:()=>({limit:vi.fn().mockResolvedValue([])})})}));
    mockedGetDb.mockResolvedValue({select,insert:()=>({values})} as never);
    expect((await queueStaffOperationalAlert({eventType:"marketing_opt_in",sourceRecordType:"marketing_lead",sourceRecordId:100,message:"fixture"})).queued).toBe(3);
    expect((await queueStaffOperationalAlert({eventType:"appointment_requested",sourceRecordType:"appointment",sourceRecordId:101,message:"fixture"})).queued).toBe(2);
  });

  it("surfaces an unconfigured direct email-to-text route without storing a phone number in the outbox", async () => {
    process.env.STAFF_SMS_EMAIL_GATEWAY_ENABLED = "true";
    const values = vi.fn().mockResolvedValue(undefined);
    const select = vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit: vi.fn().mockResolvedValue([]) })) })) }));
    mockedGetDb.mockResolvedValue({ select, insert: vi.fn(() => ({ values })) } as never);

    const result = await queueStaffOperationalAlert({
      eventType: "marketing_opt_in",
      sourceRecordType: "marketing_lead",
      sourceRecordId: 19,
      message: "DreamCarz: A new opted-in lead was received. Review the protected Admin portal.",
    });

    expect(result).toEqual({ queued: 1, status: "disabled" });
    expect(values).toHaveBeenCalledWith(expect.objectContaining({
      eventType: "marketing_opt_in",
      sourceRecordType: "marketing_lead",
      sourceRecordId: "19",
      status: "disabled",
      recipientHash: expect.any(String),
    }));
    expect(JSON.stringify(values.mock.calls[0]?.[0])).not.toContain("2818189288");
    expect(JSON.stringify(values.mock.calls[0]?.[0])).not.toContain("@tmomail.net");
  });
});
