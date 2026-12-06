"use client";

import { useState, useEffect, useActionState } from "react";
import { formatRupiah, formatTimeWIB, formatDateWIB } from "@/lib/format";
import { createBookingAction, type BookingActionResult } from "../booking-actions";
import { btnPrimary, btnSecondary, inputClass, labelClass } from "@/components/ui";
import { Icon } from "@/components/Icon";

interface Props {
  services: { id: string; name: string; durationMin: number; price: number }[];
  barbers: { id: string; name: string }[];
  minDate: string;
  maxDate: string;
  isLoggedIn: boolean;
  initialServiceId?: string;
  initialBarberId?: string;
  initialDate?: string;
  initialStartsAt?: string;
}
const initialState: BookingActionResult = {};

export default function BookingWizard({ services, barbers, minDate, maxDate, isLoggedIn,
  initialServiceId, initialBarberId, initialDate, initialStartsAt }: Props) {
  const [serviceId, setServiceId] = useState(initialServiceId ?? "");
  const [barberId, setBarberId] = useState(initialBarberId ?? "");
  const [date, setDate] = useState(initialDate ?? minDate);
  const [slotChoice, setSlotChoice] = useState(initialStartsAt ?? "");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [slotResult, setSlotResult] = useState<{ key: string; slots: string[]; error: string } | null>(null);
  const [state, formAction, pending] = useActionState(async (previous: BookingActionResult, form: FormData) => {
    const result = await createBookingAction(previous, form);
    if (result.errorCode === "SLOT_UNAVAILABLE") {
      setSlotChoice("");
      setRefreshVersion((version) => version + 1);
    }
    return result;
  }, initialState);

  const query = serviceId && barberId && date >= minDate && date <= maxDate
    ? new URLSearchParams({ serviceId, barberId, date }).toString() : "";
  const requestKey = JSON.stringify([query, refreshVersion]);
  const current = query && slotResult?.key === requestKey ? slotResult : null;
  const slots = current?.slots ?? [];
  const selectedSlot = slots.includes(slotChoice) ? slotChoice : "";
  const loading = Boolean(query && !current);
  const selectedService = services.find((service) => service.id === serviceId);
  const selectedBarber = barbers.find((barber) => barber.id === barberId);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    let active = true;
    async function load() {
      try {
        const response = await fetch(`/api/slots?${query}`, { signal: controller.signal, cache: "no-store" });
        const data: unknown = await response.json();
        if (!active) return;
        if (!response.ok) {
          const message = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string"
            ? data.error : "Gagal memuat slot.";
          setSlotResult({ key: requestKey, slots: [], error: message });
          return;
        }
        if (typeof data !== "object" || data === null || !("slots" in data) || !Array.isArray(data.slots)
          || !data.slots.every((slot: unknown) => typeof slot === "string" && Number.isFinite(Date.parse(slot)))) {
          throw new Error("Respons slot tidak valid");
        }
        setSlotResult({ key: requestKey, slots: data.slots, error: "" });
      } catch {
        if (active) setSlotResult({ key: requestKey, slots: [], error: "Gagal memuat slot. Silakan coba lagi." });
      }
    }
    void load();
    return () => { active = false; controller.abort(); };
  }, [query, requestKey]);

  const callbackQuery = new URLSearchParams({ serviceId, barberId, date, startsAt: selectedSlot });
  const loginUrl = `/login?callbackUrl=${encodeURIComponent(`/book?${callbackQuery}`)}`;
  if (state.ok) return <div role="status" className="mt-10 rounded-2xl border border-[#e7e2d8] bg-white px-6 py-12 text-center sm:p-14">
    <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f7f4ee] text-[#a8502f]"><Icon name="check" size={28} /></span>
    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#a8502f]">Reservasi dikonfirmasi</p>
    <h2 className="mt-3 font-display text-3xl sm:text-4xl">Reservasi berhasil!</h2>
    <p className="mt-4 text-sm leading-relaxed text-[#252520]/65">Reservasi telah dikonfirmasi. Sampai jumpa di kursi perawatan.</p>
    <a className={`mt-7 inline-flex items-center justify-center gap-2 ${btnPrimary}`} href="/my-bookings">Lihat reservasi saya <Icon name="arrow" size={16} /></a>
  </div>;

  return <div className="mt-10">
    <ol aria-label="Tahapan reservasi" className="mb-8 grid grid-cols-3 gap-3 border-y border-[#e7e2d8] py-5 sm:gap-6">
      {[
        { number: "01", title: "Pilih perawatan", active: true, complete: Boolean(selectedService) },
        { number: "02", title: "Jadwal kunjungan", active: Boolean(selectedService), complete: Boolean(selectedSlot) },
        { number: "03", title: "Konfirmasi", active: Boolean(selectedSlot), complete: false },
      ].map((step) => <li key={step.number} aria-current={step.number === (selectedSlot ? "03" : selectedService ? "02" : "01") ? "step" : undefined}
        className={`flex flex-col gap-2 text-xs sm:flex-row sm:items-center sm:gap-3 sm:text-sm ${step.active ? "text-[#a8502f]" : "text-[#252520]/45"}`}>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${step.active ? "border-[#a8502f]/25 bg-[#a8502f]/10" : "border-[#e7e2d8]"}`}>
          {step.complete ? <Icon name="check" size={14} /> : step.number}
        </span>
        <span className="font-medium">{step.title}</span>
      </li>)}
    </ol>
    {(!services.length || !barbers.length) && <p role="status" className="mb-6 rounded-xl border border-[#e7e2d8] bg-[#f7f4ee] p-5 text-sm leading-relaxed">Layanan atau kapster belum tersedia. Silakan kembali nanti untuk membuat reservasi.</p>}
    <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <section className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-7">
          <div className="mb-5 flex items-start gap-4">
            <span className="font-display text-3xl text-[#a8502f]/60">01</span>
            <div><h2 className="font-display text-2xl">Perawatan untuk Anda</h2><p className="mt-1 text-sm leading-relaxed text-[#252520]/60">Pilih layanan sesuai kebutuhan penampilan Anda.</p></div>
          </div>
          <label htmlFor="service" className={labelClass}>1. Pilih layanan</label>
          <select id="service" value={serviceId} disabled={pending} className={inputClass} onChange={(event) => { setServiceId(event.target.value); setSlotChoice(""); }}>
            <option value="">— Pilih layanan —</option>
            {services.map((service) => <option key={service.id} value={service.id}>{service.name} ({service.durationMin} menit, {formatRupiah(service.price)})</option>)}
          </select>
          {selectedService && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f7f4ee] px-4 py-3 text-sm">
            <span className="flex items-center gap-2 text-[#252520]/65"><Icon name="clock" size={16} />{selectedService.durationMin} menit perawatan</span>
            <span className="font-semibold text-[#a8502f]">{formatRupiah(selectedService.price)}</span>
          </div>}
        </section>
        <section className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-7">
          <div className="mb-5 flex items-start gap-4">
            <span className="font-display text-3xl text-[#a8502f]/60">02</span>
            <div><h2 className="font-display text-2xl">Pilih kapster Anda</h2><p className="mt-1 text-sm leading-relaxed text-[#252520]/60">Tentukan siapa yang akan menangani perawatan Anda.</p></div>
          </div>
          <label htmlFor="barber" className={labelClass}>2. Pilih kapster</label>
          <select id="barber" value={barberId} disabled={pending} className={inputClass} onChange={(event) => { setBarberId(event.target.value); setSlotChoice(""); }}>
            <option value="">— Pilih kapster —</option>
            {barbers.map((barber) => <option key={barber.id} value={barber.id}>{barber.name}</option>)}
          </select>
        </section>
        <section className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-7">
          <div className="mb-5 flex items-start gap-4">
            <span className="font-display text-3xl text-[#a8502f]/60">03</span>
            <div><h2 className="font-display text-2xl">Tentukan hari kunjungan</h2><p className="mt-1 text-sm leading-relaxed text-[#252520]/60">Reservasi tersedia hingga 14 hari ke depan.</p></div>
          </div>
          <label htmlFor="date" className={labelClass}>3. Pilih tanggal (WIB)</label>
          <input id="date" type="date" value={date} min={minDate} max={maxDate} disabled={pending} className={inputClass}
            onChange={(event) => { setDate(event.target.value); setSlotChoice(""); }} />
          {date && (date < minDate || date > maxDate) && <p role="alert" className="mt-3 text-sm text-red-700">Pilih tanggal hari ini hingga 14 hari ke depan.</p>}
        </section>
        <section className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-7">
          <div className="mb-5 flex items-start gap-4">
            <span className="font-display text-3xl text-[#a8502f]/60">04</span>
            <div><h2 className="font-display text-2xl">Waktu yang pas</h2><p className="mt-1 text-sm leading-relaxed text-[#252520]/60">Semua waktu ditampilkan dalam WIB.</p></div>
          </div>
          <fieldset aria-busy={loading}>
            <legend className={labelClass}>4. Pilih waktu</legend>
            <div aria-live="polite" className="text-sm leading-relaxed text-[#252520]/65">
              {!query && <p className="mt-2 rounded-xl border border-dashed border-[#e7e2d8] bg-[#f7f4ee] p-5">Pilih layanan, kapster, dan tanggal yang valid untuk melihat waktu tersedia.</p>}
              {loading && <div className="mt-3">
                <p className="mb-3">Memuat waktu tersedia...</p>
                <div aria-hidden="true" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-xl bg-[#e7e2d8] motion-reduce:animate-none" />)}
                </div>
              </div>}
              {current?.error && <div className="mt-3 space-y-3 rounded-xl bg-[#f7f4ee] p-4"><p role="alert" className="text-red-700">{current.error}</p>
                <button type="button" className={btnSecondary} onClick={() => setRefreshVersion((version) => version + 1)}>Coba lagi</button></div>}
              {current && !current.error && slots.length === 0 && <p className="mt-3 rounded-xl bg-[#f7f4ee] p-5">Tidak ada slot tersedia pada tanggal ini. Silakan pilih tanggal atau kapster lain.</p>}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {slots.map((slot) => <button key={slot} type="button" disabled={pending} aria-pressed={selectedSlot === slot}
                onClick={() => setSlotChoice(slot)} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a8502f] disabled:cursor-not-allowed disabled:opacity-50 ${selectedSlot === slot ? "border-[#a8502f] bg-[#a8502f] text-white" : "border-[#e7e2d8] bg-white text-[#252520] hover:border-[#a8502f]/50 hover:bg-[#f7f4ee]"}`}>
                {selectedSlot === slot && <Icon name="check" size={14} />}{formatTimeWIB(new Date(slot))}</button>)}
            </div>
          </fieldset>
        </section>
      </div>
      <aside aria-label="Ringkasan reservasi" className="rounded-2xl border border-[#e7e2d8] bg-[#f7f4ee] p-6 lg:sticky lg:top-24">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a8502f]">Kunjungan Anda</p>
        <h2 className="mt-2 font-display text-2xl">Ringkasan reservasi</h2>
        <div className="mt-6 rounded-xl border border-[#e7e2d8] bg-white p-4">
          <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f7f4ee] text-[#a8502f]"><Icon name="scissors" size={18} /></span>
          <p className="break-words font-display text-xl">{selectedService?.name ?? "Belum memilih layanan"}</p>
          <p className="mt-2 flex items-center gap-2 text-sm text-[#252520]/60"><Icon name="clock" size={14} />{selectedService ? `${selectedService.durationMin} menit` : "Durasi menyesuaikan layanan"}</p>
        </div>
        <dl className="my-6 space-y-5 text-sm">
          <div className="flex items-start gap-3"><Icon name="user" size={17} className="mt-0.5 shrink-0 text-[#a8502f]" /><div className="min-w-0"><dt className="text-xs text-[#252520]/55">Kapster</dt><dd className="mt-1 break-words font-medium">{selectedBarber?.name ?? "Belum dipilih"}</dd></div></div>
          <div className="flex items-start gap-3"><Icon name="calendar" size={17} className="mt-0.5 shrink-0 text-[#a8502f]" /><div><dt className="text-xs text-[#252520]/55">Tanggal kunjungan</dt><dd className="mt-1 font-medium">{selectedSlot ? formatDateWIB(new Date(selectedSlot)) : date && date >= minDate && date <= maxDate ? formatDateWIB(new Date(`${date}T00:00:00+07:00`)) : "Belum dipilih"}</dd></div></div>
          <div className="flex items-start gap-3"><Icon name="clock" size={17} className="mt-0.5 shrink-0 text-[#a8502f]" /><div><dt className="text-xs text-[#252520]/55">Waktu kunjungan</dt><dd className="mt-1 font-medium">{selectedSlot ? `${formatTimeWIB(new Date(selectedSlot))} WIB` : "Belum dipilih"}</dd></div></div>
        </dl>
        <div className="mb-6 flex items-center justify-between gap-3 border-t border-[#e7e2d8] pt-5">
          <span className="text-sm text-[#252520]/65">Total perawatan</span><span className="text-xl font-semibold text-[#a8502f]">{selectedService ? formatRupiah(selectedService.price) : "—"}</span>
        </div>
        {state.error && <p role="alert" aria-live="assertive" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
        {!selectedSlot && <><button type="button" disabled className={`w-full ${btnPrimary}`}>{isLoggedIn ? "Konfirmasi reservasi" : "Masuk untuk memesan"}</button><p className="mt-3 text-center text-xs leading-relaxed text-[#252520]/55">Lengkapi pilihan dan pilih waktu tersedia untuk melanjutkan.</p></>}
        {selectedSlot && (isLoggedIn ? <form action={formAction}>
          <input type="hidden" name="serviceId" value={serviceId} /><input type="hidden" name="barberId" value={barberId} />
          <input type="hidden" name="startsAt" value={selectedSlot} />
          <button disabled={pending} className={`w-full ${btnPrimary}`}>{pending ? "Memproses..." : "Konfirmasi reservasi"}</button>
        </form> : <div className="text-center"><p className="mb-3 text-sm text-[#252520]/65">Masuk untuk menyelesaikan reservasi Anda.</p><a href={loginUrl} className={`inline-flex w-full items-center justify-center gap-2 ${btnPrimary}`}>Masuk untuk memesan <Icon name="arrow" size={16} /></a></div>)}
        <p className="mt-5 flex items-start gap-2 border-t border-[#e7e2d8] pt-4 text-xs leading-relaxed text-[#252520]/55"><Icon name="calendar" size={14} className="mt-0.5 shrink-0" />Periksa kembali pilihan Anda sebelum mengonfirmasi reservasi.</p>
      </aside>
    </div>
  </div>;
}
