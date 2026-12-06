/** Kelas bersama untuk form, kartu, dan status; seluruh komponen tetap memakai Tailwind. */
const buttonBase = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a8502f]";

export const btnPrimary = `${buttonBase} bg-[#a8502f] text-white hover:bg-[#874025]`;
export const btnSecondary = `${buttonBase} border border-[#dcd5c9] bg-white text-[#35352e] hover:border-[#a8502f] hover:bg-[#faf7f2]`;
export const btnDanger = `${buttonBase} bg-red-700 text-white hover:bg-red-800`;
export const inputClass = "block min-h-12 w-full rounded-xl border border-[#ded8ce] bg-white px-4 py-3 text-sm text-[#252520] shadow-xs transition-colors placeholder:text-stone-400 focus:border-[#a8502f] focus:outline-none focus:ring-2 focus:ring-[#a8502f]/15 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500";
export const labelClass = "mb-2 block text-sm font-medium text-[#45453c]";
export const cardClass = "rounded-2xl border border-[#e7e2d8] bg-white p-5 shadow-[0_4px_24px_-16px_rgba(37,37,32,0.2)] sm:p-6";

export const statusBadge: Record<string, string> = {
  PENDING: "inline-block rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900",
  CONFIRMED: "inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800",
  COMPLETED: "inline-block rounded-full border border-stone-200 bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700",
  CANCELLED: "inline-block rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-500",
  NO_SHOW: "inline-block rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-800",
};
export const statusLabel: Record<string, string> = {
  PENDING: "Menunggu", CONFIRMED: "Dikonfirmasi", COMPLETED: "Selesai", CANCELLED: "Dibatalkan", NO_SHOW: "Tidak hadir",
};
