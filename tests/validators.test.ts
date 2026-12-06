/**
 * Test validators dan safePath.
 */
import { describe, it, expect } from "vitest";
import {
  registerSchema,
  loginSchema,
  slotsQuerySchema,
  createBookingSchema,
  timeOffSchema,
  updateBookingStatusSchema,
} from "@/lib/validators";
import { safePath } from "@/lib/safe-path";

describe("registerSchema", () => {
  it("valid input", () => {
    const result = registerSchema.safeParse({
      name: "John Doe",
      email: "JOHN@Example.COM",
      password: "password123",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("john@example.com");
      expect(result.data.phone).toBeUndefined();
    }
  });

  it("nama terlalu pendek", () => {
    const result = registerSchema.safeParse({
      name: "A",
      email: "a@b.com",
      password: "12345678",
    });
    expect(result.success).toBe(false);
  });

  it("nama terlalu panjang", () => {
    const result = registerSchema.safeParse({
      name: "A".repeat(61),
      email: "a@b.com",
      password: "12345678",
    });
    expect(result.success).toBe(false);
  });

  it("email tidak valid", () => {
    const result = registerSchema.safeParse({
      name: "John",
      email: "not-an-email",
      password: "12345678",
    });
    expect(result.success).toBe(false);
  });

  it("password terlalu pendek", () => {
    const result = registerSchema.safeParse({
      name: "John",
      email: "a@b.com",
      password: "1234567",
    });
    expect(result.success).toBe(false);
  });

  it("password terlalu panjang", () => {
    const result = registerSchema.safeParse({
      name: "John",
      email: "a@b.com",
      password: "A".repeat(73),
    });
    expect(result.success).toBe(false);
  });

  it("phone opsional, string kosong menjadi undefined", () => {
    const result = registerSchema.safeParse({
      name: "John",
      email: "a@b.com",
      password: "12345678",
      phone: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.phone).toBeUndefined();
    }
  });
});

describe("loginSchema", () => {
  it("valid", () => {
    const result = loginSchema.safeParse({
      email: "TEST@mail.com",
      password: "pass",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe("test@mail.com");
  });

  it("email tidak valid", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "x" }).success).toBe(false);
  });
});

describe("slotsQuerySchema", () => {
  it("valid", () => {
    const result = slotsQuerySchema.safeParse({
      barberId: "abc",
      serviceId: "def",
      date: "2026-10-10",
    });
    expect(result.success).toBe(true);
  });

  it("format tanggal salah", () => {
    expect(
      slotsQuerySchema.safeParse({
        barberId: "a",
        serviceId: "b",
        date: "10-10-2026",
      }).success,
    ).toBe(false);
  });
});

describe("createBookingSchema", () => {
  it("valid — coerce date dari string", () => {
    const result = createBookingSchema.safeParse({
      barberId: "abc",
      serviceId: "def",
      startsAt: "2026-10-10T02:00:00Z",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.startsAt).toBeInstanceOf(Date);
    }
  });
});

describe("input server tidak valid", () => {
  it.each([null, "", false, "bukan-tanggal"])("menolak waktu kosong atau tidak valid: %s", (startsAt) => {
    expect(createBookingSchema.safeParse({ barberId: "a", serviceId: "b", startsAt }).success).toBe(false);
  });
  it("menolak tanggal kalender yang dinormalisasi JavaScript", () => {
    expect(slotsQuerySchema.safeParse({ barberId: "a", serviceId: "b", date: "2026-02-30" }).success).toBe(false);
  });
  it("menerima nomor telepon null dari form opsional", () => {
    expect(registerSchema.safeParse({ name: "Raka", email: "raka@example.test", password: "12345678", phone: null }).success).toBe(true);
  });
  it.each(["/\t/evil.com", "/\n/evil.com", "/\\evil.com", 123])("menolak callback tidak aman: %s", (value) => {
    expect(safePath(value)).toBe("/");
  });
});

describe("pesan validasi Zod v4", () => {
  it("mengembalikan pesan tanggal booking melalui issues", () => {
    const result = createBookingSchema.safeParse({
      barberId: "abc",
      serviceId: "def",
      startsAt: "bukan-tanggal",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Waktu mulai wajib diisi dan valid");
    }
  });

  it("mengembalikan pesan tanggal selesai time off", () => {
    const result = timeOffSchema.safeParse({
      barberId: "abc",
      startsAt: "2026-10-10T02:00:00Z",
      endsAt: "bukan-tanggal",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Waktu selesai wajib diisi dan valid");
    }
  });

  it("mengembalikan pesan status admin yang tidak valid", () => {
    const result = updateBookingStatusSchema.safeParse({
      bookingId: "abc",
      status: "INVALID",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Status tidak valid");
    }
  });
});

describe("safePath", () => {
  it("path internal valid", () => {
    expect(safePath("/my-bookings")).toBe("/my-bookings");
  });

  it("null -> /", () => {
    expect(safePath(null)).toBe("/");
  });

  it("undefined -> /", () => {
    expect(safePath(undefined)).toBe("/");
  });

  it("//evil.com -> /", () => {
    expect(safePath("//evil.com")).toBe("/");
  });

  it("/\\evil.com -> /", () => {
    expect(safePath("/\\evil.com")).toBe("/");
  });

  it("https://evil.com -> /", () => {
    expect(safePath("https://evil.com")).toBe("/");
  });

  it("string kosong -> /", () => {
    expect(safePath("")).toBe("/");
  });

  it("relative path -> /", () => {
    expect(safePath("evil.com")).toBe("/");
  });
});

