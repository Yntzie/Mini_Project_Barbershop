/**
 * Server actions untuk booking pelanggan.
 */
"use server";

import { auth } from "@/auth";
import { createBooking, cancelBooking } from "@/lib/booking";
import { createBookingSchema } from "@/lib/validators";
import { z } from "zod";

export interface BookingActionResult {
  ok?: boolean;
  bookingId?: string;
  error?: string;
  errorCode?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  SLOT_UNAVAILABLE: "Slot sudah tidak tersedia. Silakan pilih slot lain.",
  INVALID_SLOT: "Slot yang dipilih tidak valid.",
  BARBER_NOT_FOUND: "Kapster tidak ditemukan atau tidak aktif.",
  SERVICE_NOT_FOUND: "Layanan tidak ditemukan atau tidak aktif.",
  TOO_FAR_AHEAD: "Booking hanya bisa dilakukan maksimal 14 hari ke depan.",
  NOT_FOUND: "Booking tidak ditemukan.",
  TOO_LATE: "Pembatalan hanya bisa dilakukan minimal 2 jam sebelum jadwal.",
};

export async function createBookingAction(
  _prev: BookingActionResult,
  formData: FormData,
): Promise<BookingActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Silakan masuk terlebih dahulu." };
  }

  const raw = {
    barberId: formData.get("barberId"),
    serviceId: formData.get("serviceId"),
    startsAt: formData.get("startsAt"),
  };

  const parsed = createBookingSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }

  const result = await createBooking(session.user.id, parsed.data);

  if (!result.ok) {
    return {
      error: ERROR_MESSAGES[result.error] ?? "Terjadi kesalahan.",
      errorCode: result.error,
    };
  }

  return { ok: true, bookingId: result.bookingId };
}

const cancelSchema = z.object({
  bookingId: z.string().min(1, "bookingId wajib diisi"),
});

export async function cancelBookingAction(
  _prev: BookingActionResult,
  formData: FormData,
): Promise<BookingActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Silakan masuk terlebih dahulu." };
  }

  const parsed = cancelSchema.safeParse({
    bookingId: formData.get("bookingId"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }

  const result = await cancelBooking(session.user.id, parsed.data.bookingId);

  if (!result.ok) {
    return { error: ERROR_MESSAGES[result.error] ?? "Terjadi kesalahan." };
  }

  return { ok: true };
}

