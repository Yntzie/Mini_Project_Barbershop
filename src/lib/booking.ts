import { prisma } from "@/lib/prisma";
import { getAvailableSlots, weekdayOf, dayRangeUtc, localDateOf } from "@/lib/slots";

const MAX_ADVANCE_DAYS = 14;
const MIN_LEAD_MIN = 60;
export const CANCEL_CUTOFF_MIN = 120;

export type BookingResult =
  | { ok: true; bookingId: string }
  | { ok: false; error: "SLOT_UNAVAILABLE" | "INVALID_SLOT" | "BARBER_NOT_FOUND" | "SERVICE_NOT_FOUND" | "TOO_FAR_AHEAD" };
export type CancelResult = { ok: true } | { ok: false; error: "NOT_FOUND" | "TOO_LATE" };

export async function getSlotsFor(barberId: string, serviceId: string, date: string, now = new Date()): Promise<Date[] | null> {
  const { start, end } = dayRangeUtc(date);
  const [barber, service] = await Promise.all([
    prisma.barber.findUnique({ where: { id: barberId, isActive: true }, select: { id: true } }),
    prisma.service.findUnique({ where: { id: serviceId, isActive: true }, select: { durationMin: true } }),
  ]);
  if (!barber || !service) return null;
  const [hours, bookings, timeOffs] = await Promise.all([
    prisma.workingHour.findMany({ where: { barberId, weekday: weekdayOf(date) }, select: { startTime: true, endTime: true } }),
    prisma.booking.findMany({
      where: { barberId, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: end }, endsAt: { gt: start } },
      select: { startsAt: true, endsAt: true },
    }),
    prisma.timeOff.findMany({ where: { barberId, startsAt: { lt: end }, endsAt: { gt: start } }, select: { startsAt: true, endsAt: true } }),
  ]);
  return getAvailableSlots({
    date,
    workingHours: hours.map((hour) => ({ start: hour.startTime, end: hour.endTime })),
    busy: [...bookings, ...timeOffs].map((range) => ({ start: range.startsAt, end: range.endsAt })),
    durationMin: service.durationMin,
    minLeadMin: MIN_LEAD_MIN,
    now,
  });
}

export async function createBooking(
  userId: string,
  input: { barberId: string; serviceId: string; startsAt: Date },
  now = new Date(),
): Promise<BookingResult> {
  const { barberId, serviceId, startsAt } = input;
  if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(now.getTime())) return { ok: false, error: "INVALID_SLOT" };
  const date = localDateOf(startsAt);
  const today = dayRangeUtc(localDateOf(now)).start;
  const day = dayRangeUtc(date).start;
  if (day.getTime() - today.getTime() > MAX_ADVANCE_DAYS * 86400000) return { ok: false, error: "TOO_FAR_AHEAD" };
  if (startsAt.getTime() < now.getTime() + MIN_LEAD_MIN * 60000) return { ok: false, error: "SLOT_UNAVAILABLE" };

  const [barber, service] = await Promise.all([
    prisma.barber.findUnique({ where: { id: barberId, isActive: true }, select: { id: true } }),
    prisma.service.findUnique({ where: { id: serviceId, isActive: true }, select: { durationMin: true } }),
  ]);
  if (!barber) return { ok: false, error: "BARBER_NOT_FOUND" };
  if (!service) return { ok: false, error: "SERVICE_NOT_FOUND" };
  const slots = await getSlotsFor(barberId, serviceId, date, now);
  if (!slots?.some((slot) => slot.getTime() === startsAt.getTime())) return { ok: false, error: "SLOT_UNAVAILABLE" };
  const endsAt = new Date(startsAt.getTime() + service.durationMin * 60000);
  try {
    const booking = await prisma.booking.create({
      data: { userId, barberId, serviceId, startsAt, endsAt, status: "CONFIRMED" },
      select: { id: true },
    });
    return { ok: true, bookingId: booking.id };
  } catch (error: unknown) {
    if (isOverlapError(error)) return { ok: false, error: "SLOT_UNAVAILABLE" };
    throw error;
  }
}

export async function cancelBooking(userId: string, bookingId: string, now = new Date()): Promise<CancelResult> {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId, status: { in: ["PENDING", "CONFIRMED"] } },
    select: { startsAt: true },
  });
  if (!booking) return { ok: false, error: "NOT_FOUND" };
  const cutoff = new Date(now.getTime() + CANCEL_CUTOFF_MIN * 60000);
  if (!Number.isFinite(cutoff.getTime()) || booking.startsAt < cutoff) return { ok: false, error: "TOO_LATE" };
  const result = await prisma.booking.updateMany({
    where: { id: bookingId, userId, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { gte: cutoff } },
    data: { status: "CANCELLED" },
  });
  return result.count === 1 ? { ok: true } : { ok: false, error: "NOT_FOUND" };
}

function isOverlapError(error: unknown, seen = new Set<object>()): boolean {
  if (typeof error === "string") return error.includes("no_overlapping_bookings") || /\b23P01\b/.test(error);
  if (typeof error !== "object" || error === null || seen.has(error)) return false;
  seen.add(error);
  // Prisma dapat membungkus SQLSTATE di meta/cause; P2010 sendiri bukan bukti bentrok.
  const value = error as Record<string, unknown>;
  return value.code === "23P01"
    || isOverlapError(value.message, seen)
    || isOverlapError(value.meta, seen)
    || isOverlapError(value.database_error, seen)
    || isOverlapError(value.cause, seen);
}
