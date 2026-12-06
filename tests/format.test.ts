import { describe, it, expect } from "vitest";
import { formatRupiah, formatTimeWIB, formatDateWIB } from "@/lib/format";

describe("formatRupiah", () => {
  it("format harga tanpa desimal", () => {
    const result = formatRupiah(50000);
    expect(result).toContain("50.000");
  });

  it("format nol", () => {
    const result = formatRupiah(0);
    expect(result).toContain("0");
  });
});

describe("formatTimeWIB", () => {
  it("02:00 UTC = 09:00 WIB", () => {
    const d = new Date("2026-10-10T02:00:00Z");
    expect(formatTimeWIB(d)).toBe("09.00 WIB");
  });
});

describe("formatDateWIB", () => {
  it("mengandung hari dan bulan Indonesia", () => {
    const d = new Date("2026-10-10T02:00:00Z");
    const result = formatDateWIB(d);
    expect(result).toContain("Sabtu");
    expect(result).toContain("Oktober");
    expect(result).toContain("2026");
  });
});

