import { beforeEach, describe, expect, it, vi } from "vitest";
import { toDate } from "@/lib/slots";

const db = vi.hoisted(() => ({
  barber: { findUnique: vi.fn() },
  service: { findUnique: vi.fn() },
  workingHour: { findMany: vi.fn() },
  timeOff: { findMany: vi.fn() },
  booking: { findMany: vi.fn(), create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
import { createBooking, cancelBooking } from "@/lib/booking";

const input = { barberId: "barber", serviceId: "service", startsAt: toDate("2026-10-10", "09:00") };
const now = toDate("2026-10-09", "08:00");
beforeEach(() => {
  vi.resetAllMocks();
  db.barber.findUnique.mockResolvedValue({ id: "barber" });
  db.service.findUnique.mockResolvedValue({ durationMin: 30 });
  db.workingHour.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "12:00" }]);
  db.booking.findMany.mockResolvedValue([]);
  db.timeOff.findMany.mockResolvedValue([]);
  db.booking.create.mockResolvedValue({ id: "booking" });
});

describe("error constraint booking", () => {
  it.each([
    { message: 'violates exclusion constraint "no_overlapping_bookings"' },
    { code: "23P01" },
    { code: "P2010", meta: { code: "23P01" } },
    { code: "P2004", meta: { database_error: 'constraint "no_overlapping_bookings"' } },
  ])("hanya mengonversi pelanggaran anti-bentrok: %o", async (error) => {
    db.booking.create.mockRejectedValue(error);
    expect(await createBooking("user", input, now)).toEqual({ ok: false, error: "SLOT_UNAVAILABLE" });
  });
  it("melempar error DB lain termasuk P2010 tanpa SQLSTATE bentrok", async () => {
    const error = Object.assign(new Error("Kegagalan query lain"), { code: "P2010" });
    db.booking.create.mockRejectedValue(error);
    await expect(createBooking("user", input, now)).rejects.toBe(error);
  });
  it("durasi dihitung dari layanan DB", async () => {
    await createBooking("user", input, now);
    expect(db.booking.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({
      endsAt: toDate("2026-10-10", "09:30"),
    }) }));
  });
  it("pembatalan memfilter pemilik, status aktif, dan cutoff dalam update atomik", async () => {
    db.booking.findFirst.mockResolvedValue({ startsAt: input.startsAt });
    db.booking.updateMany.mockResolvedValue({ count: 1 });
    expect(await cancelBooking("user", "booking", now)).toEqual({ ok: true });
    expect(db.booking.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: {
      id: "booking", userId: "user", status: { in: ["PENDING", "CONFIRMED"] },
      startsAt: { gte: new Date(now.getTime() + 120 * 60000) },
    } }));
  });
});
