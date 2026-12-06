import { prisma } from "@/lib/prisma";
import { dayRangeUtc } from "@/lib/slots";
import { localDateOf, WIB } from "@/lib/slots";
import { formatDateWIB, formatTimeWIB } from "@/lib/format";

export const metadata = { title: "Admin — BarberShop" };

export default async function AdminDashboard() {
  const now = new Date();
  const todayStr = localDateOf(now, WIB);
  const { start, end } = dayRangeUtc(todayStr);

  // Booking hari ini
  const todayBookings = await prisma.booking.findMany({
    where: {
      startsAt: { gte: start, lt: end },
      status: { in: ["PENDING", "CONFIRMED"] },
    },
    include: {
      barber: { select: { name: true } },
      service: { select: { name: true } },
      user: { select: { name: true } },
    },
    orderBy: { startsAt: "asc" },
  });

  // Booking berikutnya (dari sekarang)
  const nextBooking = todayBookings.find((b) => b.startsAt >= now);

  return (
    <div>
      <h1 className="text-2xl font-bold">Ringkasan Hari Ini</h1>
      <p className="mt-1 text-sm text-zinc-600">{formatDateWIB(new Date(`${todayStr}T00:00:00+07:00`))}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">Jumlah Booking</p>
          <p className="mt-1 text-3xl font-bold">{todayBookings.length}</p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">Booking Berikutnya</p>
          {nextBooking ? (
            <div className="mt-1">
              <p className="font-semibold">
                {formatTimeWIB(nextBooking.startsAt)} — {nextBooking.user.name}
              </p>
              <p className="text-sm text-zinc-600">
                {nextBooking.service.name} • {nextBooking.barber.name}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-sm text-zinc-500">Tidak ada booking lagi hari ini</p>
          )}
        </div>
      </div>

      {/* Daftar booking hari ini */}
      {todayBookings.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold mb-3">Jadwal Hari Ini</h2>
          <div className="space-y-2">
            {todayBookings.map((b) => (
              <div key={b.id} className="rounded-lg border border-zinc-200 bg-white p-3 flex justify-between items-center">
                <div>
                  <span className="font-medium">{formatTimeWIB(b.startsAt)}</span>
                  <span className="text-sm text-zinc-600 ml-2">
                    {b.user.name} • {b.service.name} • {b.barber.name}
                  </span>
                </div>
                <span className="text-xs text-zinc-500">{b.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

