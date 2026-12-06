"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, formatTimeWIB, formatDateShortWIB } from "@/lib/format";
import { cancelBookingAction, type BookingActionResult } from "../booking-actions";
import { statusBadge, statusLabel, btnDanger, btnSecondary, cardClass } from "@/components/ui";

interface BookingItem {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  barber: { name: string };
  service: { name: string; price: number; durationMin: number };
}
interface Props { upcoming: BookingItem[]; history: BookingItem[]; nowMs: number; cancelCutoffMin: number }
const initialState: BookingActionResult = {};

export default function MyBookingsList({ upcoming, history, nowMs, cancelCutoffMin }: Props) {
  const router = useRouter();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [state, action, pending] = useActionState(async (previous: BookingActionResult, form: FormData) => {
    const result = await cancelBookingAction(previous, form);
    if (result.ok) { setConfirmId(null); router.refresh(); }
    return result;
  }, initialState);
  function details(booking: BookingItem) {
    return <div className="flex flex-wrap items-start justify-between gap-2">
      <div><h3 className="font-medium">{booking.service.name}</h3><p className="text-sm text-zinc-600">
        {booking.barber.name} · {formatDateShortWIB(new Date(booking.startsAt))}, {formatTimeWIB(new Date(booking.startsAt))} · {formatRupiah(booking.service.price)}
      </p></div>
      <span className={statusBadge[booking.status]}>{statusLabel[booking.status] ?? booking.status}</span>
    </div>;
  }
  return <div className="mt-6 space-y-8">
    {state.ok && <p role="status" className="rounded-md bg-green-50 p-3 text-green-800">Booking berhasil dibatalkan.</p>}
    {state.error && <p role="alert" aria-live="assertive" className="rounded-md bg-red-50 p-3 text-red-700">{state.error}</p>}
    <section><h2 className="text-lg font-semibold">Akan datang</h2>
      {!upcoming.length && <p className="mt-2 text-zinc-600">Tidak ada booking akan datang.</p>}
      <div className="mt-3 space-y-3">{upcoming.map((booking) => {
        const canCancel = new Date(booking.startsAt).getTime() - nowMs >= cancelCutoffMin * 60000;
        return <article key={booking.id} className={cardClass}>{details(booking)}
          {!canCancel ? <p className="mt-2 text-sm text-zinc-600">Tidak bisa dibatalkan (kurang dari 2 jam sebelum jadwal).</p>
            : confirmId === booking.id ? <div className="mt-3">
              <p className="mb-2">Yakin ingin membatalkan booking ini?</p><div className="flex flex-wrap gap-2">
                <form action={action}><input type="hidden" name="bookingId" value={booking.id} />
                  <button disabled={pending} className={btnDanger}>{pending ? "Membatalkan..." : "Ya, batalkan"}</button></form>
                <button type="button" disabled={pending} onClick={() => setConfirmId(null)} className={btnSecondary}>Tidak</button>
              </div></div>
              : <button type="button" disabled={pending} onClick={() => setConfirmId(booking.id)} className={`mt-3 ${btnSecondary}`}>Batalkan</button>}
        </article>;
      })}</div>
    </section>
    <section><h2 className="text-lg font-semibold">Riwayat</h2>
      {!history.length && <p className="mt-2 text-zinc-600">Belum ada riwayat booking.</p>}
      <div className="mt-3 space-y-3">{history.map((booking) => <article key={booking.id} className={cardClass}>{details(booking)}</article>)}</div>
    </section>
  </div>;
}
