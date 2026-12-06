/**
 * Logika slot murni — tanpa import Prisma, Next, atau IO.
 * Semua waktu disimpan sebagai UTC; zona bisnis = WIB (+07:00).
 */

/** Offset WIB dalam format string */
export const WIB = "+07:00";

/**
 * Membuat Date dari string tanggal "YYYY-MM-DD" dan waktu "HH:mm" di zona tertentu.
 * Melempar error jika format tidak valid atau hasil bukan tanggal yang sah.
 */
export function toDate(
  date: string,
  time: string,
  utcOffset: string = WIB,
): Date {
  validateCalendarDate(date);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error(`Waktu tidak valid: ${time}`);
  }
  parseOffsetMinutes(utcOffset);
  const isoStr = `${date}T${time}:00${utcOffset}`;
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) {
    throw new Error(`Tanggal/waktu tidak valid: ${date} ${time} ${utcOffset}`);
  }
  return d;
}

/**
 * Mengembalikan hari dalam minggu (0=Minggu .. 6=Sabtu) untuk tanggal kalender WIB.
 * `date` berupa string "YYYY-MM-DD".
 */
export function weekdayOf(date: string): number {
  validateCalendarDate(date);
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/**
 * Mengembalikan string tanggal lokal "YYYY-MM-DD" dari sebuah Date dalam zona tertentu.
 */
export function localDateOf(d: Date, utcOffset: string = WIB): string {
  const offsetMin = parseOffsetMinutes(utcOffset);
  const local = new Date(d.getTime() + offsetMin * 60_000);
  if (!Number.isFinite(local.getTime()) || local.getUTCFullYear() < 0 || local.getUTCFullYear() > 9999) {
    throw new Error("Tanggal tidak valid");
  }
  const yyyy = String(local.getUTCFullYear()).padStart(4, "0");
  const mm = String(local.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(local.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Mengembalikan rentang 24 jam lokal (dari 00:00 sampai 24:00) dalam UTC.
 */
export function dayRangeUtc(
  date: string,
  utcOffset: string = WIB,
): { start: Date; end: Date } {
  const start = toDate(date, "00:00", utcOffset);
  const end = new Date(start.getTime() + 24 * 60 * 60_000);
  return { start, end };
}

/** Representasi jendela waktu */
export interface TimeWindow {
  start: string; // "HH:mm"
  end: string;   // "HH:mm"
}

/** Representasi rentang waktu absolut (UTC) */
export interface TimeRange {
  start: Date;
  end: Date;
}

export interface GetAvailableSlotsParams {
  date: string;              // "YYYY-MM-DD"
  workingHours: TimeWindow[];
  busy: TimeRange[];
  durationMin: number;
  stepMin?: number;          // default 30
  now?: Date;                // default new Date()
  minLeadMin?: number;       // default 60
  utcOffset?: string;        // default WIB
}

/**
 * Menghitung slot tersedia dalam satu hari.
 * Slot mulai di kelipatan stepMin dari awal setiap jendela kerja.
 * Slot + durasi harus muat sebelum akhir jendela kerja.
 * Batas berimpit (start === end) BOLEH — bukan tumpang tindih.
 */
export function getAvailableSlots(params: GetAvailableSlotsParams): Date[] {
  const {
    date,
    workingHours,
    busy,
    durationMin,
    stepMin = 30,
    now = new Date(),
    minLeadMin = 60,
    utcOffset = WIB,
  } = params;

  if (!Number.isFinite(durationMin) || !Number.isFinite(stepMin) || durationMin <= 0 || stepMin <= 0) return [];
  if (!Number.isFinite(now.getTime()) || !Number.isFinite(minLeadMin)) {
    throw new Error("Waktu acuan atau jeda tidak valid");
  }
  if (workingHours.length === 0) return [];

  const earliestStart = new Date(now.getTime() + minLeadMin * 60_000);
  const stepMs = stepMin * 60_000;
  const durationMs = durationMin * 60_000;

  const seen = new Set<number>();
  const slots: Date[] = [];

  for (const wh of workingHours) {
    const windowStart = toDate(date, wh.start, utcOffset);
    const windowEnd = toDate(date, wh.end, utcOffset);

    if (windowEnd.getTime() <= windowStart.getTime()) continue;

    let current = windowStart.getTime();

    while (current + durationMs <= windowEnd.getTime()) {
      const slotStart = current;
      const slotEnd = slotStart + durationMs;

      if (slotStart >= earliestStart.getTime()) {
        // Cek tumpang tindih dengan busy (batas berimpit boleh)
        const overlaps = busy.some(
          (b) => slotStart < b.end.getTime() && slotEnd > b.start.getTime(),
        );

        if (!overlaps && !seen.has(slotStart)) {
          seen.add(slotStart);
          slots.push(new Date(slotStart));
        }
      }

      const next = current + stepMs;
      if (next <= current) break;
      current = next;
    }
  }

  // Urutkan berdasarkan waktu
  slots.sort((a, b) => a.getTime() - b.getTime());
  return slots;
}

// --- Utilitas internal ---

function validateCalendarDate(date: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Tanggal tidak valid: ${date}`);
  }
  const parsed = new Date(`${date}T00:00:00Z`);
  // Date menormalkan tanggal seperti 30 Februari; jangan terima hasil normalisasi.
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`Tanggal tidak valid: ${date}`);
  }
}

function parseOffsetMinutes(offset: string): number {
  const match = offset.match(/^([+-])(\d{2}):(\d{2})$/);
  if (!match || Number(match[2]) > 23 || Number(match[3]) > 59) {
    throw new Error(`Offset tidak valid: ${offset}`);
  }
  const sign = match[1] === "+" ? 1 : -1;
  return sign * (parseInt(match[2], 10) * 60 + parseInt(match[3], 10));
}

