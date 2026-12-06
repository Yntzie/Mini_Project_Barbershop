"use server";

import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createBooking } from "@/lib/booking";
import { localDateOf, weekdayOf, toDate } from "@/lib/slots";
import {
  serviceSchema, updateServiceSchema, barberSchema, updateBarberSchema, recordIdSchema,
  workingHourSchema, updateWorkingHourSchema, timeOffSchema, updateTimeOffSchema,
  updateBookingStatusSchema, walkInBookingSchema, affectedBookingsSchema,
} from "@/lib/validators";
import { revalidatePath } from "next/cache";

export interface AdminActionResult { ok?: boolean; error?: string; warning?: string; count?: number }
const denied: AdminActionResult = { error: "Akses ditolak" };
const notFound: AdminActionResult = { error: "Data tidak ditemukan" };

// Layout bukan pengaman action; setiap export di bawah memanggil guard ini sendiri.
async function requireAdmin(): Promise<boolean> {
  const session = await auth();
  return Boolean(session?.user?.id && session.user.role === "ADMIN");
}
function activeValue(value: FormDataEntryValue | null): unknown {
  if (value === null || value === "true" || value === "on") return true;
  if (value === "false") return false;
  return value;
}
function serviceInput(form: FormData) {
  return {
    name: form.get("name"),
    durationMin: form.get("durationMin") === null || form.get("durationMin") === "" ? undefined : Number(form.get("durationMin")),
    price: form.get("price") === null || form.get("price") === "" ? undefined : Number(form.get("price")),
    isActive: activeValue(form.get("isActive")),
  };
}
function saved(result: AdminActionResult, ...paths: string[]): AdminActionResult {
  if (result.ok) for (const path of paths) revalidatePath(path);
  return result;
}
async function lockBarber(tx: Prisma.TransactionClient, barberId: string): Promise<boolean> {
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Barber" WHERE "id" = ${barberId} FOR UPDATE`;
  return rows.length > 0;
}

async function scheduleWarning(tx: Prisma.TransactionClient, barberId: string, weekdays: number[]): Promise<string | undefined> {
  const now = new Date();
  const [bookings, hours, timeOffs] = await Promise.all([
    tx.booking.findMany({
      where: { barberId, status: { in: ["PENDING", "CONFIRMED"] }, endsAt: { gt: now } },
      select: { startsAt: true, endsAt: true },
    }),
    tx.workingHour.findMany({ where: { barberId } }),
    tx.timeOff.findMany({ where: { barberId, endsAt: { gt: now } } }),
  ]);
  const affected = bookings.filter((booking) => {
    const date = localDateOf(booking.startsAt);
    const weekday = weekdayOf(date);
    if (!weekdays.includes(weekday)) return false;
    const covered = hours.some((hour) => hour.weekday === weekday
      && toDate(date, hour.startTime) <= booking.startsAt && toDate(date, hour.endTime) >= booking.endsAt);
    const onLeave = timeOffs.some((leave) => leave.startsAt < booking.endsAt && leave.endsAt > booking.startsAt);
    return !covered || onLeave;
  }).length;
  return affected ? `Peringatan: ${affected} booking aktif terdampak. Booking tetap tersimpan; hubungi pelanggan untuk penanganan.` : undefined;
}

export async function createServiceAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = serviceSchema.safeParse(serviceInput(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  await prisma.service.create({ data: parsed.data });
  return saved({ ok: true }, "/admin/services", "/services", "/book");
}
export async function updateServiceAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = updateServiceSchema.safeParse({ ...serviceInput(form), id: form.get("id") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  const { id, ...data } = parsed.data;
  const result = await prisma.service.updateMany({ where: { id }, data });
  return result.count ? saved({ ok: true }, "/admin/services", "/services", "/book") : notFound;
}
export async function toggleServiceAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = recordIdSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "ID tidak valid" };
  const service = await prisma.service.findUnique({ where: parsed.data, select: { isActive: true } });
  if (!service) return notFound;
  await prisma.service.updateMany({ where: parsed.data, data: { isActive: !service.isActive } });
  return saved({ ok: true }, "/admin/services", "/services", "/book");
}
export async function createBarberAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = barberSchema.safeParse({ name: form.get("name"), isActive: activeValue(form.get("isActive")) });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  await prisma.barber.create({ data: parsed.data });
  return saved({ ok: true }, "/admin/barbers", "/book");
}
export async function updateBarberAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = updateBarberSchema.safeParse({ id: form.get("id"), name: form.get("name"), isActive: activeValue(form.get("isActive")) });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  const { id, ...data } = parsed.data;
  const result = await prisma.barber.updateMany({ where: { id }, data });
  return result.count ? saved({ ok: true }, "/admin/barbers", "/book") : notFound;
}
export async function toggleBarberAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = recordIdSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "ID tidak valid" };
  const barber = await prisma.barber.findUnique({ where: parsed.data, select: { isActive: true } });
  if (!barber) return notFound;
  await prisma.barber.updateMany({ where: parsed.data, data: { isActive: !barber.isActive } });
  return saved({ ok: true }, "/admin/barbers", "/book");
}

async function saveHours(form: FormData, update: boolean): Promise<AdminActionResult> {
  const raw = { id: form.get("id"), barberId: form.get("barberId"), weekday: form.get("weekday") === null || form.get("weekday") === "" ? undefined : Number(form.get("weekday")), startTime: form.get("startTime"), endTime: form.get("endTime") };
  const parsed = (update ? updateWorkingHourSchema : workingHourSchema).safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Jam kerja tidak valid" };
  const { barberId, weekday, startTime, endTime } = parsed.data;
  const id = "id" in parsed.data && typeof parsed.data.id === "string" ? parsed.data.id : undefined;
  const result = await prisma.$transaction(async (tx): Promise<AdminActionResult> => {
    // Kunci baris kapster agar dua admin tidak menambah jendela yang bentrok bersamaan.
    if (!(await lockBarber(tx, barberId))) return notFound;
    const previous = id ? await tx.workingHour.findFirst({ where: { id, barberId } }) : null;
    if (update && !previous) return notFound;
    const hours = await tx.workingHour.findMany({ where: { barberId, weekday } });
    if (hours.some((hour) => hour.id !== id && startTime < hour.endTime && endTime > hour.startTime)) {
      return { error: "Jam kerja tumpang tindih dengan jendela yang sudah ada" };
    }
    const data = { barberId, weekday, startTime, endTime };
    if (id) await tx.workingHour.updateMany({ where: { id, barberId }, data });
    else await tx.workingHour.create({ data });
    return { ok: true, warning: await scheduleWarning(tx, barberId, [weekday, ...(previous ? [previous.weekday] : [])]) };
  });
  return saved(result, "/admin/barbers", "/book");
}
export async function createWorkingHourAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  return saveHours(form, false);
}
export async function updateWorkingHourAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  return saveHours(form, true);
}
export async function deleteWorkingHourAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = recordIdSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "ID tidak valid" };
  const hour = await prisma.workingHour.findUnique({ where: parsed.data });
  if (!hour) return notFound;
  const result = await prisma.$transaction(async (tx): Promise<AdminActionResult> => {
    if (!(await lockBarber(tx, hour.barberId))) return notFound;
    await tx.workingHour.deleteMany({ where: parsed.data });
    return { ok: true, warning: await scheduleWarning(tx, hour.barberId, [hour.weekday]) };
  });
  return saved(result, "/admin/barbers", "/book");
}

async function saveTimeOff(form: FormData, update: boolean): Promise<AdminActionResult> {
  const raw = {
    id: form.get("id"), barberId: form.get("barberId"), startsAt: form.get("startsAt"), endsAt: form.get("endsAt"),
    reason: form.get("reason") === null ? undefined : form.get("reason"),
  };
  const parsed = (update ? updateTimeOffSchema : timeOffSchema).safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Waktu cuti tidak valid" };
  const { barberId, startsAt, endsAt, reason } = parsed.data;
  const id = "id" in parsed.data && typeof parsed.data.id === "string" ? parsed.data.id : undefined;
  const result = await prisma.$transaction(async (tx): Promise<AdminActionResult> => {
    if (!(await lockBarber(tx, barberId))) return notFound;
    if (update && (!id || !await tx.timeOff.findFirst({ where: { id, barberId } }))) return notFound;
    const affected = await tx.booking.findMany({
      where: { barberId, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
      select: { id: true },
    });
    const data = { barberId, startsAt, endsAt, reason };
    if (id) await tx.timeOff.updateMany({ where: { id, barberId }, data });
    else await tx.timeOff.create({ data });
    return { ok: true, warning: affected.length ? `Peringatan: ${affected.length} booking aktif terdampak cuti. Booking tidak dihapus; hubungi pelanggan.` : undefined };
  });
  return saved(result, "/admin/barbers", "/book");
}
export async function createTimeOffAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  return saveTimeOff(form, false);
}
export async function updateTimeOffAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  return saveTimeOff(form, true);
}
export async function deleteTimeOffAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = recordIdSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "ID tidak valid" };
  const result = await prisma.timeOff.deleteMany({ where: parsed.data });
  return result.count ? saved({ ok: true }, "/admin/barbers", "/book") : notFound;
}
export async function updateBookingStatusAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = updateBookingStatusSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Status tidak valid" };
  const { bookingId, status } = parsed.data;
  const result = await prisma.booking.updateMany({
    where: { id: bookingId, status: { in: status === "NO_SHOW" ? ["CONFIRMED"] : ["PENDING", "CONFIRMED"] } },
    data: { status },
  });
  return result.count ? saved({ ok: true }, "/admin", "/admin/bookings", "/my-bookings", "/book")
    : { error: "Booking tidak ditemukan atau statusnya sudah berubah" };
}
export async function walkInBookingAction(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = walkInBookingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  const { customerId, ...input } = parsed.data;
  const customer = await prisma.user.findUnique({ where: { id: customerId, role: "CUSTOMER" }, select: { id: true } });
  if (!customer) return { error: "Pelanggan tidak ditemukan" };
  const result = await createBooking(customerId, input);
  if (!result.ok) {
    const messages: Record<string, string> = {
      SLOT_UNAVAILABLE: "Slot sudah terisi", INVALID_SLOT: "Waktu tidak valid", BARBER_NOT_FOUND: "Kapster tidak ditemukan",
      SERVICE_NOT_FOUND: "Layanan tidak ditemukan", TOO_FAR_AHEAD: "Melebihi batas 14 hari",
    };
    return { error: messages[result.error] ?? "Gagal membuat booking" };
  }
  return saved({ ok: true }, "/admin", "/admin/bookings", "/my-bookings", "/book");
}
export async function checkAffectedBookings(barberId: string, weekday: number): Promise<AdminActionResult> {
  if (!(await requireAdmin())) return denied;
  const parsed = affectedBookingsSchema.safeParse({ barberId, weekday });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid" };
  const bookings = await prisma.booking.findMany({
    where: { barberId: parsed.data.barberId, status: { in: ["PENDING", "CONFIRMED"] }, endsAt: { gt: new Date() } },
    select: { startsAt: true },
  });
  return { ok: true, count: bookings.filter((booking) => weekdayOf(localDateOf(booking.startsAt)) === parsed.data.weekday).length };
}
