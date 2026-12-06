import { randomUUID } from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { toDate } from "@/lib/slots";

const describeDb = process.env.DATABASE_URL ? describe : describe.skip;

describeDb("booking DB: constraint dan kepemilikan", () => {
  let prisma: import("@prisma/client").PrismaClient | undefined;
  let createBooking: typeof import("@/lib/booking").createBooking;
  let cancelBooking: typeof import("@/lib/booking").cancelBooking;
  const userA = randomUUID();
  const userB = randomUUID();
  const barberId = randomUUID();
  const serviceId = randomUUID();
  const hourIds = Array.from({ length: 7 }, () => randomUUID());
  const bookingIds: string[] = [];
  const now = toDate("2026-10-09", "08:00");
  const input = (date: string, time = "09:00") => ({ barberId, serviceId, startsAt: toDate(date, time) });
  const track = (result: import("@/lib/booking").BookingResult) => {
    if (result.ok) bookingIds.push(result.bookingId);
    return result;
  };

  beforeAll(async () => {
    prisma = (await import("@/lib/prisma")).prisma;
    ({ createBooking, cancelBooking } = await import("@/lib/booking"));
    await prisma.user.createMany({ data: [userA, userB].map((id) => ({
      id, name: "Pelanggan test", email: `${id}@booking.test`, passwordHash: "tidak-digunakan-untuk-login",
    })) });
    await prisma.barber.create({ data: { id: barberId, name: "Kapster test" } });
    await prisma.service.create({ data: { id: serviceId, name: "Layanan test", durationMin: 30, price: 50000 } });
    await prisma.workingHour.createMany({ data: hourIds.map((id, weekday) => ({
      id, barberId, weekday, startTime: "09:00", endTime: "17:00",
    })) });
  }, 30000);

  afterAll(async () => {
    if (!prisma) return;
    // Setiap filter memakai ID yang dialokasikan test; aman walaupun setup gagal sebagian.
    try {
      await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
      await prisma.workingHour.deleteMany({ where: { id: { in: hourIds } } });
      await prisma.barber.deleteMany({ where: { id: barberId } });
      await prisma.service.deleteMany({ where: { id: serviceId } });
      await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  it("10 pemesanan bersamaan: tepat 1 berhasil dan 9 SLOT_UNAVAILABLE", async () => {
    const settled = await Promise.allSettled(Array.from({ length: 10 }, async () =>
      track(await createBooking(userA, input("2026-10-10"), now)),
    ));
    // Tunggu semua request sebelum assertion/cleanup, termasuk saat salah satunya melempar.
    expect(settled.every((item) => item.status === "fulfilled")).toBe(true);
    const results = settled.flatMap((item) => item.status === "fulfilled" ? [item.value] : []);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok)).toEqual(
      Array.from({ length: 9 }, () => ({ ok: false, error: "SLOT_UNAVAILABLE" })),
    );
  }, 30000);

  it("pelanggan A tidak dapat membatalkan booking B", async () => {
    const result = track(await createBooking(userB, input("2026-10-11"), now));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await cancelBooking(userA, result.bookingId, now)).toEqual({ ok: false, error: "NOT_FOUND" });
    expect((await prisma!.booking.findUnique({ where: { id: result.bookingId } }))?.status).toBe("CONFIRMED");
  });

  it("menolak tanggal lebih dari 14 hari", async () => {
    expect(track(await createBooking(userA, input("2026-10-24"), now)))
      .toEqual({ ok: false, error: "TOO_FAR_AHEAD" });
  });

  it("menolak slot valid dalam jam kerja tetapi jedanya hanya 30 menit", async () => {
    expect(track(await createBooking(userA, input("2026-10-12", "10:00"), toDate("2026-10-12", "09:30"))))
      .toEqual({ ok: false, error: "SLOT_UNAVAILABLE" });
  });

  it("menolak pembatalan kurang dari 2 jam", async () => {
    const bookingInput = input("2026-10-13", "11:00");
    const result = track(await createBooking(userA, bookingInput, now));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await cancelBooking(userA, result.bookingId, toDate("2026-10-13", "09:01")))
      .toEqual({ ok: false, error: "TOO_LATE" });
    expect((await prisma!.booking.findUnique({ where: { id: result.bookingId } }))?.status).toBe("CONFIRMED");
  });

  it("mengizinkan pembatalan tepat pada batas 120 menit", async () => {
    const result = track(await createBooking(userA, input("2026-10-14", "11:00"), now));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await cancelBooking(userA, result.bookingId, toDate("2026-10-14", "09:00"))).toEqual({ ok: true });
  });
});
