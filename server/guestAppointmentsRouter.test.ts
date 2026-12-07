import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ getDb: vi.fn() }));
vi.mock("./staffSms", async importOriginal => ({
  ...await importOriginal<typeof import("./staffSms")>(),
  queueStaffOperationalAlert: vi.fn().mockResolvedValue({ queued: 1, status: "queued" }),
}));

import { getDb } from "./db";
import { appRouter } from "./routers";
import { appointments } from "../drizzle/schema";
import { queueStaffOperationalAlert } from "./staffSms";
import { APPOINTMENT_SMS_CONSENT } from "../shared/appointments";
import { resetRateLimitsForTests } from "./rateLimit";

const guestContext = { user: null, req: { headers: {}, ip: "127.0.0.1" }, res: {} };
const request = {
  appointmentType: "rent_to_own_consultation" as const,
  locationCode: "lanham_md" as const,
  appointmentDate: "2026-12-07",
  appointmentTime: "13:00",
  contactName: "Booking Test",
  contactEmail: "booking@example.test",
  contactPhone: "(202) 555-0100",
};

describe("guest appointment scheduling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T15:00:00Z"));
    vi.mocked(getDb).mockReset();
    resetRateLimitsForTests();
    vi.mocked(queueStaffOperationalAlert).mockClear();
  });

  afterEach(() => vi.useRealTimers());

  it("allows guests to check available slots without returning customer records", async () => {
    const where = vi.fn().mockResolvedValue([{ appointmentTime: "13:00" }]);
    vi.mocked(getDb).mockResolvedValue({ select: vi.fn(() => ({ from: () => ({ where }) })) } as never);
    const result = await appRouter.createCaller(guestContext as never).appointments.availability({ locationCode: request.locationCode, appointmentDate: request.appointmentDate });
    expect(result.find(slot => slot.time === "13:00")).toEqual({ time: "13:00", available: false });
    expect(result.find(slot => slot.time === "13:30")).toEqual({ time: "13:30", available: true });
  });

  it("stores a guest request without creating an account or sending a member notification", async () => {
    const values = vi.fn().mockResolvedValue([{ insertId: 42 }]);
    const insert = vi.fn(() => ({ values }));
    vi.mocked(getDb).mockResolvedValue({ select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }), insert } as never);
    await expect(appRouter.createCaller(guestContext as never).appointments.create(request)).resolves.toEqual({ success: true, id: 42 });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith(appointments);
    expect(queueStaffOperationalAlert).toHaveBeenCalledTimes(1);
    expect(queueStaffOperationalAlert).toHaveBeenCalledWith(expect.objectContaining({
      eventType: "appointment_requested",
      sourceRecordType: "appointment",
      sourceRecordId: 42,
      message: expect.stringContaining("2026-12-07 at 1:00 PM"),
    }), { backgroundDelivery: true });
    expect(values).toHaveBeenCalledWith(expect.objectContaining({ userId: null, contactPhone: "+12025550100", slotKey: "lanham_md|2026-12-07|13:00", smsAppointmentConsent: false, smsMarketingConsent: false, smsConsentVersion: null, smsConsentRecordedAt: null }));
  });

  it("records separate affirmative consent choices and the disclosure version", async () => {
    const values = vi.fn().mockResolvedValue([{ insertId: 43 }]);
    vi.mocked(getDb).mockResolvedValue({ select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }), insert: () => ({ values }) } as never);
    await expect(appRouter.createCaller(guestContext as never).appointments.create({
      ...request, smsAppointmentConsent: true, smsMarketingConsent: false,
    })).resolves.toEqual({ success: true, id: 43 });
    expect(values).toHaveBeenCalledWith(expect.objectContaining({
      smsAppointmentConsent: true, smsMarketingConsent: false,
      smsConsentVersion: APPOINTMENT_SMS_CONSENT.version, smsConsentRecordedAt: new Date("2026-12-07T15:00:00Z"),
    }));
  });

  it("does not alert staff when a slot was already reserved", async () => {
    const values = vi.fn().mockRejectedValue({ code: "ER_DUP_ENTRY" });
    vi.mocked(getDb).mockResolvedValue({ select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }), insert: () => ({ values }) } as never);
    await expect(appRouter.createCaller(guestContext as never).appointments.create(request)).rejects.toMatchObject({ code: "CONFLICT" });
    expect(queueStaffOperationalAlert).not.toHaveBeenCalled();
  });

  it("keeps personal bookings and staff management private", async () => {
    const caller = appRouter.createCaller(guestContext as never).appointments;
    await expect(caller.mine()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.cancel({ id: 42 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.adminList()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
