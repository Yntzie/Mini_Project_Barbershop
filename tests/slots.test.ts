/**
 * Unit test untuk logika slot.
 * Tanggal tetap: 2026-10-10 (Sabtu).
 */
import { describe, it, expect } from "vitest";
import {
  toDate,
  weekdayOf,
  localDateOf,
  dayRangeUtc,
  getAvailableSlots,
  WIB,
} from "@/lib/slots";

// Tanggal tetap untuk tes
const DATE = "2026-10-10"; // Sabtu

// Helper: buat Date WIB
function wib(time: string): Date {
  return toDate(DATE, time, WIB);
}

// Helper: ambil jam WIB dari Date[]
function hours(slots: Date[]): string[] {
  return slots.map((s) => {
    const offsetMs = 7 * 60 * 60_000;
    const local = new Date(s.getTime() + offsetMs);
    const hh = String(local.getUTCHours()).padStart(2, "0");
    const mm = String(local.getUTCMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  });
}

describe("getAvailableSlots", () => {
  // (1) 09-12 durasi 30: 6 slot
  it("mengembalikan 6 slot untuk jendela 09-12 durasi 30 menit", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "12:00" }],
      busy: [],
      durationMin: 30,
      now: new Date("2026-10-09T00:00:00Z"),
      minLeadMin: 0,
    });
    expect(slots).toHaveLength(6);
    expect(hours(slots)).toEqual([
      "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    ]);
  });

  // (2) durasi 60: slot terakhir 11:00
  it("durasi 60 menit — slot terakhir 11:00", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "12:00" }],
      busy: [],
      durationMin: 60,
      now: new Date("2026-10-09T00:00:00Z"),
      minLeadMin: 0,
    });
    expect(hours(slots)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
  });

  // (3) busy 10:00-10:30 durasi 60: 09:00, 10:30, 11:00
  it("busy 10:00-10:30 durasi 60 — 3 slot", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "12:00" }],
      busy: [{ start: wib("10:00"), end: wib("10:30") }],
      durationMin: 60,
      now: new Date("2026-10-09T00:00:00Z"),
      minLeadMin: 0,
    });
    expect(hours(slots)).toEqual(["09:00", "10:30", "11:00"]);
  });

  // (4) dua jendela 09-11 dan 13-15, durasi dan step 60
  it("dua jendela kerja, durasi dan step 60 menit", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [
        { start: "09:00", end: "11:00" },
        { start: "13:00", end: "15:00" },
      ],
      busy: [],
      durationMin: 60,
      stepMin: 60,
      now: new Date("2026-10-09T00:00:00Z"),
      minLeadMin: 0,
    });
    expect(hours(slots)).toEqual(["09:00", "10:00", "13:00", "14:00"]);
  });

  // (5) now=10:10: minLeadMin 0 -> 10:30,11:00,11:30; default 60 -> hanya 11:30
  it("now=10:10 WIB, minLeadMin 0 -> mulai dari 10:30", () => {
    const now = toDate(DATE, "10:10", WIB);
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "12:00" }],
      busy: [],
      durationMin: 30,
      now,
      minLeadMin: 0,
    });
    expect(hours(slots)).toEqual(["10:30", "11:00", "11:30"]);
  });

  it("now=10:10 WIB, minLeadMin default (60) -> hanya 11:30", () => {
    const now = toDate(DATE, "10:10", WIB);
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "12:00" }],
      busy: [],
      durationMin: 30,
      now,
    });
    expect(hours(slots)).toEqual(["11:30"]);
  });

  // (7) tanpa jam kerja: []
  it("tanpa jam kerja -> array kosong", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [],
      busy: [],
      durationMin: 30,
      now: new Date("2026-10-09T00:00:00Z"),
      minLeadMin: 0,
    });
    expect(slots).toEqual([]);
  });

  // (8) jendela tumpang tindih tanpa slot ganda
  it("jendela tumpang tindih — tanpa duplikat", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [
        { start: "09:00", end: "11:00" },
        { start: "10:00", end: "12:00" },
      ],
      busy: [],
      durationMin: 30,
      now: new Date("2026-10-09T00:00:00Z"),
      minLeadMin: 0,
    });
    // Gabungan 09:00-12:00 = 6 slot unik
    expect(slots).toHaveLength(6);
    const timestamps = slots.map((s) => s.getTime());
    expect(new Set(timestamps).size).toBe(6);
  });

  // Kasus tepi: durasi <= 0
  it("durasi <= 0 -> array kosong", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "12:00" }],
      busy: [],
      durationMin: 0,
    });
    expect(slots).toEqual([]);
  });

  // Kasus tepi: step <= 0
  it("step <= 0 -> array kosong", () => {
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "12:00" }],
      busy: [],
      durationMin: 30,
      stepMin: 0,
    });
    expect(slots).toEqual([]);
  });

  // Kasus tepi: busy tepat berimpit (batas BOLEH)
  it("batas busy berimpit — slot tetap muncul", () => {
    // busy 09:00-09:30, slot 09:30 harus muncul
    const slots = getAvailableSlots({
      date: DATE,
      workingHours: [{ start: "09:00", end: "10:30" }],
      busy: [{ start: wib("09:00"), end: wib("09:30") }],
      durationMin: 30,
      now: new Date("2026-10-09T00:00:00Z"),
      minLeadMin: 0,
    });
    expect(hours(slots)).toEqual(["09:30", "10:00"]);
  });
});

describe("kasus tepi slot", () => {
  const base = {
    date: DATE,
    workingHours: [{ start: "09:00", end: "12:00" }],
    busy: [],
    durationMin: 30,
    now: new Date("2026-10-09T00:00:00Z"),
    minLeadMin: 0,
  };

  it("slot tepat pada batas jeda minimal tetap tersedia", () => {
    expect(hours(getAvailableSlots({ ...base, now: wib("10:00"), minLeadMin: 60 })))
      .toEqual(["11:00", "11:30"]);
  });

  it("durasi lebih panjang daripada jendela tidak menghasilkan slot", () => {
    expect(getAvailableSlots({ ...base, durationMin: 181 })).toEqual([]);
  });

  it("step dihitung dari awal jendela, bukan dari jam bulat", () => {
    expect(hours(getAvailableSlots({
      ...base,
      workingHours: [{ start: "09:10", end: "10:40" }],
    }))).toEqual(["09:10", "09:40", "10:10"]);
  });

  it("mengurutkan dan menghapus duplikat dari jendela yang tidak terurut", () => {
    expect(hours(getAvailableSlots({
      ...base,
      workingHours: [
        { start: "10:00", end: "11:00" },
        { start: "09:00", end: "10:30" },
      ],
    }))).toEqual(["09:00", "09:30", "10:00", "10:30"]);
  });

  it.each([0, -30, NaN, Infinity])("menolak durasi atau step tidak sah: %s", (value) => {
    expect(getAvailableSlots({ ...base, durationMin: value })).toEqual([]);
    expect(getAvailableSlots({ ...base, stepMin: value })).toEqual([]);
  });

  it("jendela terbalik atau berdurasi nol tidak menghasilkan slot", () => {
    expect(getAvailableSlots({
      ...base,
      workingHours: [
        { start: "12:00", end: "09:00" },
        { start: "09:00", end: "09:00" },
      ],
    })).toEqual([]);
  });
});

describe("toDate", () => {
  // (6) 09:00 WIB = 02:00:00.000Z
  it("09:00 WIB = 02:00:00.000Z", () => {
    const d = toDate(DATE, "09:00", WIB);
    expect(d.toISOString()).toBe("2026-10-10T02:00:00.000Z");
  });

  it.each(["invalid", "2026-02-30", "2026-02-29", "2026-04-31", "2026-13-01", "2026-1-01"])(
    "menolak tanggal kalender tidak valid: %s",
    (date) => {
      expect(() => toDate(date, "09:00")).toThrow();
      expect(() => weekdayOf(date)).toThrow();
      expect(() => dayRangeUtc(date)).toThrow();
    },
  );

  it.each(["24:00", "09:60", "9:00", "09:00:00"])("menolak waktu tidak valid: %s", (time) => {
    expect(() => toDate(DATE, time)).toThrow();
  });

  it.each(["+24:00", "+07:60", "07:00", "Z"])("menolak offset tidak valid: %s", (offset) => {
    expect(() => toDate(DATE, "09:00", offset)).toThrow();
    expect(() => localDateOf(wib("09:00"), offset)).toThrow();
  });

  it("menerima tanggal kabisat dan offset negatif", () => {
    expect(toDate("2028-02-29", "09:00", "-05:30").toISOString())
      .toBe("2028-02-29T14:30:00.000Z");
  });
});

describe("weekdayOf", () => {
  // (9)
  it("2026-10-10 = 6 (Sabtu)", () => {
    expect(weekdayOf("2026-10-10")).toBe(6);
  });

  it("2026-10-11 = 0 (Minggu)", () => {
    expect(weekdayOf("2026-10-11")).toBe(0);
  });
});

describe("localDateOf", () => {
  it("menolak Date yang tidak valid", () => {
    expect(() => localDateOf(new Date(NaN))).toThrow();
  });

  it("mendukung pergantian tahun dan offset negatif", () => {
    expect(localDateOf(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-01");
    expect(localDateOf(new Date("2026-10-10T02:00:00Z"), "-05:00"))
      .toBe("2026-10-09");
  });
  // (10)
  it("2026-10-09T18:00:00Z = 2026-10-10 WIB", () => {
    const d = new Date("2026-10-09T18:00:00Z");
    expect(localDateOf(d)).toBe("2026-10-10");
  });

  it("00:00 UTC masih tanggal kalender yang sama di WIB", () => {
    const d = new Date("2026-10-10T00:00:00Z");
    expect(localDateOf(d)).toBe("2026-10-10");
  });
});

describe("dayRangeUtc", () => {
  // (11)
  it("2026-10-10 WIB dimulai 2026-10-09T17:00:00.000Z, panjang 24 jam", () => {
    const { start, end } = dayRangeUtc(DATE);
    expect(start.toISOString()).toBe("2026-10-09T17:00:00.000Z");
    expect(end.toISOString()).toBe("2026-10-10T17:00:00.000Z");
    expect(end.getTime() - start.getTime()).toBe(24 * 60 * 60_000);
  });
});

