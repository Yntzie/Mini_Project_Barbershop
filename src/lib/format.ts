/**
 * Fungsi format untuk tampilan — rupiah, jam WIB, tanggal WIB.
 * Menggunakan Intl dengan timeZone Asia/Jakarta.
 */

const TZ = "Asia/Jakarta";

/** Format harga dalam Rupiah */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Format jam WIB (contoh: "09:00 WIB") */
export function formatTimeWIB(date: Date): string {
  const formatted = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
    hour12: false,
  }).format(date);
  return `${formatted} WIB`;
}

/** Format tanggal WIB (contoh: "Sabtu, 10 Oktober 2026") */
export function formatDateWIB(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: TZ,
  }).format(date);
}

/** Format tanggal singkat WIB (contoh: "10 Okt 2026") */
export function formatDateShortWIB(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: TZ,
  }).format(date);
}

