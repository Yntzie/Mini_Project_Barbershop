"use client";

import { useEffect, useState } from "react";
import { cardClass, inputClass, labelClass, btnSecondary } from "@/components/ui";
import { formatRupiah, formatTimeWIB } from "@/lib/format";
import { walkInBookingAction } from "../actions";
import AdminForm from "../AdminForm";

type Props = {
  customers: { id: string; name: string; email: string }[];
  barbers: { id: string; name: string }[];
  services: { id: string; name: string; durationMin: number; price: number }[];
  today: string;
  lastDate: string;
};
type SlotState = { key: string; slots: string[]; error: string };

function readSlots(value: unknown): string[] {
  if (typeof value !== "object" || value === null || !("slots" in value) || !Array.isArray(value.slots)) {
    throw new Error("Respons jadwal tidak valid.");
  }
  const slots: unknown[] = value.slots;
  if (!slots.every((slot): slot is string => typeof slot === "string" && /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(slot) && Number.isFinite(Date.parse(slot)))) {
    throw new Error("Respons jadwal tidak valid.");
  }
  return slots;
}

export default function WalkInForm({ customers, barbers, services, today, lastDate }: Props) {
  const [barberId, setBarberId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(today);
  const [selected, setSelected] = useState("");
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([barberId, serviceId, date, revision]);
  const [state, setState] = useState<SlotState>({ key: "", slots: [], error: "" });
  const ready = Boolean(barberId && serviceId && date);
  const current = ready && state.key === key;
  const loading = ready && !current;
  const slots = current ? state.slots : [];
  const selectedSlot = slots.includes(selected) ? selected : "";
  const unavailable = !customers.length || !barbers.length || !services.length;

  useEffect(() => {
    if (!barberId || !serviceId || !date) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ barberId, serviceId, date });
    async function load() {
      try {
        const response = await fetch(`/api/slots?${query.toString()}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Gagal memuat slot. Periksa pilihan atau coba lagi.");
        const body: unknown = await response.json();
        const available = readSlots(body);
        if (!controller.signal.aborted) setState({ key, slots: available, error: "" });
      } catch (error) {
        if (!controller.signal.aborted) setState({ key, slots: [], error: error instanceof Error ? error.message : "Gagal memuat slot." });
      }
    }
    void load();
    return () => controller.abort();
  }, [barberId, serviceId, date, key]);

  function reload() {
    setSelected("");
    setRevision((value) => value + 1);
  }

  return (
    <section className={cardClass} aria-labelledby="walk-in-heading">
      <h2 id="walk-in-heading" className="mb-2 text-lg font-semibold">Booking walk-in</h2>
      <p className="mb-4 text-sm text-zinc-600">Pilih pelanggan terdaftar dan slot tersedia (WIB). Minimal 60 menit dari sekarang, maksimal 14 hari. Harga dan durasi ditentukan ulang oleh server.</p>
      {unavailable ? <p role="status" className="text-sm text-amber-800">Booking memerlukan minimal satu pelanggan, kapster aktif, dan layanan aktif.</p> : (
        <AdminForm serverAction={walkInBookingAction} submitLabel="Buat booking walk-in" successMessage="Booking walk-in berhasil dibuat." disabled={!selectedSlot || loading} onSuccess={reload} onError={reload}>
          <div><label htmlFor="walk-in-customer" className={labelClass}>Pelanggan</label><select id="walk-in-customer" name="customerId" required defaultValue="" className={inputClass}><option value="" disabled>Pilih pelanggan</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} — {customer.email}</option>)}</select></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label htmlFor="walk-in-barber" className={labelClass}>Kapster aktif</label><select id="walk-in-barber" name="barberId" required value={barberId} onChange={(event) => { setBarberId(event.target.value); setSelected(""); }} className={inputClass}><option value="" disabled>Pilih kapster</option>{barbers.map((barber) => <option key={barber.id} value={barber.id}>{barber.name}</option>)}</select></div>
            <div><label htmlFor="walk-in-service" className={labelClass}>Layanan aktif</label><select id="walk-in-service" name="serviceId" required value={serviceId} onChange={(event) => { setServiceId(event.target.value); setSelected(""); }} className={inputClass}><option value="" disabled>Pilih layanan</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.durationMin} menit · {formatRupiah(service.price)}</option>)}</select></div>
            <div><label htmlFor="walk-in-date" className={labelClass}>Tanggal (WIB)</label><input id="walk-in-date" type="date" required min={today} max={lastDate} value={date} onChange={(event) => { setDate(event.target.value); setSelected(""); }} className={inputClass} /></div>
            <div><label htmlFor="walk-in-slot" className={labelClass}>Jam tersedia (WIB)</label><select id="walk-in-slot" name="startsAt" required disabled={!ready || loading || !slots.length} value={selectedSlot} onChange={(event) => setSelected(event.target.value)} className={inputClass} aria-describedby="walk-in-slot-help"><option value="" disabled>{loading ? "Memuat slot…" : "Pilih jam"}</option>{slots.map((slot) => <option key={slot} value={slot}>{formatTimeWIB(new Date(slot))}</option>)}</select></div>
          </div>
          <p id="walk-in-slot-help" role="status" aria-live="polite" className="text-sm text-zinc-600">{!ready ? "Pilih kapster, layanan, dan tanggal untuk melihat slot." : loading ? "Memuat jadwal tersedia…" : current && !state.error && !slots.length ? "Tidak ada slot tersedia. Pilih tanggal atau kapster lain." : "Ketersediaan diperiksa kembali saat booking disimpan. Jika booking gagal, slot dimuat ulang; pilih kembali jam sebelum mencoba lagi."}</p>
          {current && state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
          <button type="button" onClick={reload} disabled={!ready || loading} className={`${btnSecondary} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}>Muat ulang slot</button>
        </AdminForm>
      )}
    </section>
  );
}
