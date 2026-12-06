/** Callback hanya boleh menuju path internal; karakter kontrol dinormalisasi oleh URL parser. */
export function safePath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")
    || value.startsWith("//") || value.includes("\\") || /[\u0000-\u0020\u007f]/.test(value)) {
    return "/";
  }
  return value;
}
