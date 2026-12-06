import { z } from "zod";
import { toDate } from "@/lib/slots";

const idSchema = z.string().trim().min(1, "ID wajib diisi").max(128, "ID terlalu panjang");
const emailSchema = z.string().trim().toLowerCase().email("Format email tidak valid");
const passwordSchema = z.string().min(8, "Password minimal 8 karakter").max(72, "Password maksimal 72 karakter");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60, "Nama maksimal 60 karakter"),
  email: emailSchema,
  password: passwordSchema,
  phone: z.preprocess((value) => value === null || value === "" ? undefined : value,
    z.string().trim().max(30, "Nomor telepon maksimal 30 karakter").optional()),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password wajib diisi").max(72, "Password maksimal 72 karakter"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const calendarDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine((date) => {
    try { toDate(date, "00:00"); return true; } catch { return false; }
  }, "Tanggal kalender tidak valid");

export const slotsQuerySchema = z.object({
  barberId: idSchema,
  serviceId: idSchema,
  date: calendarDateSchema,
});
export type SlotsQueryInput = z.infer<typeof slotsQuerySchema>;

// Tolak null/kosong sebelum coercion agar tidak menjadi tanggal epoch.
const requiredDate = (message: string) => z.preprocess(
  (value) => value === null || value === "" || typeof value === "boolean" ? undefined : value,
  z.coerce.date({ error: message }),
);
export const createBookingSchema = z.object({
  barberId: idSchema,
  serviceId: idSchema,
  startsAt: requiredDate("Waktu mulai wajib diisi dan valid"),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export const recordIdSchema = z.object({ id: idSchema });
export const cancelBookingSchema = z.object({ bookingId: idSchema });

export const serviceSchema = z.object({
  name: z.string().trim().min(1, "Nama layanan wajib diisi").max(100, "Nama layanan maksimal 100 karakter"),
  durationMin: z.number().int("Durasi harus bilangan bulat").min(1, "Durasi minimal 1 menit").max(1440, "Durasi maksimal 1440 menit"),
  price: z.number().int("Harga harus bilangan bulat").min(0, "Harga tidak boleh negatif").max(2147483647, "Harga terlalu besar"),
  isActive: z.boolean().default(true),
});
export type ServiceInput = z.infer<typeof serviceSchema>;
export const updateServiceSchema = serviceSchema.extend({ id: idSchema });
export const barberSchema = z.object({
  name: z.string().trim().min(1, "Nama kapster wajib diisi").max(100, "Nama kapster maksimal 100 karakter"),
  isActive: z.boolean().default(true),
});
export type BarberInput = z.infer<typeof barberSchema>;
export const updateBarberSchema = barberSchema.extend({ id: idSchema });
const clockSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format waktu harus HH:mm (00:00–23:59)");
const workingHourFields = z.object({
  barberId: idSchema,
  weekday: z.number().int().min(0).max(6, "Hari harus 0–6"),
  startTime: clockSchema,
  endTime: clockSchema,
});
export const workingHourSchema = workingHourFields.refine((data) => data.startTime < data.endTime, {
  message: "Jam mulai harus sebelum jam selesai", path: ["endTime"],
});
export const updateWorkingHourSchema = workingHourFields.extend({ id: idSchema })
  .refine((data) => data.startTime < data.endTime, {
    message: "Jam mulai harus sebelum jam selesai", path: ["endTime"],
  });
export type WorkingHourInput = z.infer<typeof workingHourSchema>;
const timeOffFields = z.object({
  barberId: idSchema,
  startsAt: requiredDate("Waktu mulai wajib diisi dan valid"),
  endsAt: requiredDate("Waktu selesai wajib diisi dan valid"),
  reason: z.string().trim().max(300, "Alasan maksimal 300 karakter").optional(),
});
export const timeOffSchema = timeOffFields.refine((data) => data.startsAt < data.endsAt, {
  message: "Waktu mulai harus sebelum waktu selesai", path: ["endsAt"],
});
export const updateTimeOffSchema = timeOffFields.extend({ id: idSchema })
  .refine((data) => data.startsAt < data.endsAt, {
    message: "Waktu mulai harus sebelum waktu selesai", path: ["endsAt"],
  });
export type TimeOffInput = z.infer<typeof timeOffSchema>;
export const updateBookingStatusSchema = z.object({
  bookingId: idSchema,
  status: z.enum(["COMPLETED", "NO_SHOW", "CANCELLED"], { error: "Status tidak valid" }),
});
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
export const walkInBookingSchema = createBookingSchema.extend({ customerId: idSchema });
export const affectedBookingsSchema = z.object({ barberId: idSchema, weekday: z.number().int().min(0).max(6) });
export const adminBookingFilterSchema = z.object({
  date: calendarDateSchema.optional(),
  barberId: idSchema.optional(),
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]).optional(),
});
