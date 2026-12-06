import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { adminBookingFilterSchema } from "@/lib/validators";
import { dayRangeUtc, localDateOf } from "@/lib/slots";
import { formatDateWIB, formatTimeWIB } from "@/lib/format";
import { btnPrimary, btnSecondary, cardClass, inputClass, labelClass, statusBadge, statusLabel } from "@/components/ui";
import { updateBookingStatusAction } from "../actions";
import AdminForm from "../AdminForm";
import WalkInForm from "./WalkInForm";

export const metadata = { title: "Kelola Booking — Admin" };
type SearchParams = Record<string, string | string[] | undefined>;
const statuses = ["PENDING", "CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"] as const;

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const raw = Object.fromEntries(
    ["date", "barberId", "status"]
      .map((name) => [name, params[name]] as const)
      .filter(([, value]) => value !== undefined && !(typeof value === "string" && value.trim() === "")),
  );
  const parsed = adminBookingFilterSchema.safeParse(raw);
  const filters = parsed.success ? parsed.data : undefined;
  const range = filters?.date ? dayRangeUtc(filters.date) : undefined;
  const [barbers, services, customers, bookings] = await Promise.all([
    prisma.barber.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, isActive: true } }),
    prisma.service.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, durationMin: true, price: true } }),
    prisma.user.findMany({ where: { role: "CUSTOMER" }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
    parsed.success ? prisma.booking.findMany({
      where: {
        ...(range ? { startsAt: { gte: range.start, lt: range.end } } : {}),
        ...(filters?.barberId ? { barberId: filters.barberId } : {}),
        ...(filters?.status ? { status: filters.status } : {}),
      },
      orderBy: [{ startsAt: "desc" }, { id: "asc" }],
      select: {
        id: true, startsAt: true, endsAt: true, status: true,
        user: { select: { name: true, email: true } },
        barber: { select: { name: true } },
        service: { select: { name: true } },
      },
    }) : Promise.resolve([]),
  ]);
  const now = new Date();
  const today = localDateOf(now);
  const lastDate = localDateOf(new Date(now.getTime() + 14 * 24 * 60 * 60_000));

  return (
    <div className="space-y-6">
      <header><h1 className="text-2xl font-bold">Kelola Booking</h1><p className="mt-2 text-sm text-zinc-600">Cari booking, catat hasil kunjungan, atau buat booking walk-in. Semua tanggal dan jam ditampilkan dalam WIB.</p></header>
      <section className={cardClass} aria-labelledby="booking-filter-heading">
        <h2 id="booking-filter-heading" className="mb-4 text-lg font-semibold">Filter booking</h2>
        <form method="get" action="/admin/bookings" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label htmlFor="filter-date" className={labelClass}>Tanggal (WIB)</label><input id="filter-date" name="date" type="date" defaultValue={typeof params.date === "string" ? params.date : ""} className={inputClass} /></div>
            <div><label htmlFor="filter-barber" className={labelClass}>Kapster</label><select id="filter-barber" name="barberId" defaultValue={typeof params.barberId === "string" ? params.barberId : ""} className={inputClass}><option value="">Semua kapster</option>{barbers.map((barber) => <option key={barber.id} value={barber.id}>{barber.name}{barber.isActive ? "" : " (nonaktif)"}</option>)}</select></div>
            <div><label htmlFor="filter-status" className={labelClass}>Status</label><select id="filter-status" name="status" defaultValue={typeof params.status === "string" ? params.status : ""} className={inputClass}><option value="">Semua status</option>{statuses.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}</select></div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row"><button type="submit" className={`${btnPrimary} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}>Terapkan filter</button><Link href="/admin/bookings" className={`${btnSecondary} text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}>Reset filter</Link></div>
        </form>
        {!parsed.success && <div role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700"><p className="font-medium">Filter tidak valid. Perbaiki filter atau pilih Reset filter.</p><ul className="mt-1 list-inside list-disc">{parsed.error.issues.map((issue, index) => <li key={index}>{issue.message}</li>)}</ul></div>}
      </section>
      <section className="space-y-4" aria-labelledby="booking-list-heading">
        <h2 id="booking-list-heading" className="text-lg font-semibold">Daftar booking{parsed.success ? ` (${bookings.length})` : ""}</h2>
        {!parsed.success ? <p className={cardClass}>Daftar tidak dimuat karena filter tidak valid.</p> : bookings.length === 0 ? <p className={cardClass}>Belum ada booking yang cocok dengan filter ini.</p> : (
          <div className="grid gap-4 lg:grid-cols-2">
            {bookings.map((booking) => {
              const active = booking.status === "PENDING" || booking.status === "CONFIRMED";
              return (
                <article key={booking.id} className={`${cardClass} min-w-0 space-y-4`} aria-labelledby={`booking-${booking.id}`}>
                  <header className="flex flex-wrap items-start justify-between gap-2"><h3 id={`booking-${booking.id}`} className="break-words font-semibold">{booking.user.name}</h3><span className={statusBadge[booking.status]}>{statusLabel[booking.status]}</span></header>
                  <dl className="space-y-2 text-sm">
                    <div><dt className="text-zinc-500">Email pelanggan</dt><dd className="break-all">{booking.user.email}</dd></div>
                    <div><dt className="text-zinc-500">Layanan · Kapster</dt><dd>{booking.service.name} · {booking.barber.name}</dd></div>
                    <div><dt className="text-zinc-500">Jadwal (WIB)</dt><dd>{formatDateWIB(booking.startsAt)}<br />{formatTimeWIB(booking.startsAt)} — {formatTimeWIB(booking.endsAt)}</dd></div>
                    <div><dt className="text-zinc-500">ID booking</dt><dd className="break-all font-mono text-xs">{booking.id}</dd></div>
                  </dl>
                  {active ? (
                    <AdminForm serverAction={updateBookingStatusAction} submitLabel="Simpan status" successMessage="Status booking berhasil diperbarui.">
                      <input type="hidden" name="bookingId" value={booking.id} />
                      <div><label htmlFor={`status-${booking.id}`} className={labelClass}>Ubah status booking</label><select id={`status-${booking.id}`} name="status" required defaultValue="" className={inputClass}><option value="" disabled>Pilih status akhir</option><option value="COMPLETED">Selesai</option><option value="NO_SHOW">Tidak hadir</option><option value="CANCELLED">Batalkan booking</option></select></div>
                      <p className="text-xs text-zinc-500">Status akhir tidak dapat diubah kembali melalui halaman ini.</p>
                    </AdminForm>
                  ) : <p className="text-sm text-zinc-500">Booking sudah berstatus akhir.</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>
      <WalkInForm customers={customers} barbers={barbers.filter((barber) => barber.isActive)} services={services} today={today} lastDate={lastDate} />
    </div>
  );
}
