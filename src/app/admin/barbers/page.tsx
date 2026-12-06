import { prisma } from "@/lib/prisma";
import { formatDateShortWIB, formatTimeWIB } from "@/lib/format";
import { cardClass, inputClass, labelClass } from "@/components/ui";
import AdminForm from "../AdminForm";
import {
  createBarberAction, updateBarberAction, toggleBarberAction,
  createWorkingHourAction, updateWorkingHourAction, deleteWorkingHourAction,
  createTimeOffAction, updateTimeOffAction, deleteTimeOffAction,
} from "../actions";

export const metadata = { title: "Kelola Kapster — Admin" };
const weekdays = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function BarberFields({ prefix, name = "", isActive = true }: { prefix: string; name?: string; isActive?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div><label htmlFor={`${prefix}-name`} className={labelClass}>Nama kapster</label><input id={`${prefix}-name`} name="name" required maxLength={100} defaultValue={name} className={inputClass} /></div>
      <div><label htmlFor={`${prefix}-active`} className={labelClass}>Status kapster</label><select id={`${prefix}-active`} name="isActive" defaultValue={String(isActive)} className={inputClass}><option value="true">Aktif</option><option value="false">Nonaktif</option></select></div>
    </div>
  );
}

function HourFields({ prefix, weekday = 1, startTime = "09:00", endTime = "17:00" }: { prefix: string; weekday?: number; startTime?: string; endTime?: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div><label htmlFor={`${prefix}-day`} className={labelClass}>Hari</label><select id={`${prefix}-day`} name="weekday" defaultValue={weekday} className={inputClass}>{weekdays.map((day, value) => <option key={day} value={value}>{day}</option>)}</select></div>
      <div><label htmlFor={`${prefix}-start`} className={labelClass}>Mulai (WIB)</label><input id={`${prefix}-start`} name="startTime" type="time" required step={60} defaultValue={startTime} className={inputClass} /></div>
      <div><label htmlFor={`${prefix}-end`} className={labelClass}>Selesai (WIB)</label><input id={`${prefix}-end`} name="endTime" type="time" required step={60} defaultValue={endTime} className={inputClass} /></div>
    </div>
  );
}

function wibInput(date: Date): string {
  return new Date(date.getTime() + 7 * 60 * 60_000).toISOString().slice(0, 16);
}

function TimeOffFields({ prefix, startsAt, endsAt, reason }: { prefix: string; startsAt?: Date; endsAt?: Date; reason?: string | null }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label htmlFor={`${prefix}-start`} className={labelClass}>Mulai cuti (WIB)</label><input id={`${prefix}-start`} name="startsAt" type="datetime-local" required step={60} defaultValue={startsAt ? wibInput(startsAt) : ""} className={inputClass} /></div>
        <div><label htmlFor={`${prefix}-end`} className={labelClass}>Selesai cuti (WIB)</label><input id={`${prefix}-end`} name="endsAt" type="datetime-local" required step={60} defaultValue={endsAt ? wibInput(endsAt) : ""} className={inputClass} /></div>
      </div>
      <div><label htmlFor={`${prefix}-reason`} className={labelClass}>Alasan (opsional)</label><textarea id={`${prefix}-reason`} name="reason" maxLength={300} rows={2} defaultValue={reason ?? ""} className={inputClass} /></div>
    </>
  );
}

export default async function AdminBarbersPage() {
  const barbers = await prisma.barber.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true, name: true, isActive: true,
      workingHours: { orderBy: [{ weekday: "asc" }, { startTime: "asc" }], select: { id: true, weekday: true, startTime: true, endTime: true } },
      timeOffs: { orderBy: { startsAt: "desc" }, select: { id: true, startsAt: true, endsAt: true, reason: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header><h1 className="text-2xl font-bold">Kelola Kapster</h1><p className="mt-2 text-sm text-zinc-600">Atur status, beberapa jendela jam kerja per hari, dan cuti. Semua waktu menggunakan WIB.</p></header>
      <section className={cardClass} aria-labelledby="new-barber-heading">
        <h2 id="new-barber-heading" className="mb-4 text-lg font-semibold">Tambah kapster</h2>
        <AdminForm serverAction={createBarberAction} submitLabel="Tambah kapster"><BarberFields prefix="new-barber" /></AdminForm>
      </section>
      {barbers.length === 0 && <p className={cardClass}>Belum ada kapster. Tambahkan kapster pertama untuk mengatur jadwal.</p>}
      {barbers.map((barber) => (
        <article key={barber.id} className={`${cardClass} space-y-6`} aria-labelledby={`barber-${barber.id}`}>
          <header className="flex flex-wrap items-center gap-3"><h2 id={`barber-${barber.id}`} className="text-xl font-semibold">{barber.name}</h2><span className={`rounded-full px-2 py-1 text-xs font-medium ${barber.isActive ? "bg-green-100 text-green-800" : "bg-zinc-100 text-zinc-700"}`}>{barber.isActive ? "Aktif" : "Nonaktif"}</span></header>
          <AdminForm serverAction={updateBarberAction} submitLabel="Simpan kapster"><input type="hidden" name="id" value={barber.id} /><BarberFields prefix={`edit-${barber.id}`} name={barber.name} isActive={barber.isActive} /></AdminForm>
          <AdminForm serverAction={toggleBarberAction} submitLabel={barber.isActive ? "Nonaktifkan kapster" : "Aktifkan kapster"} danger={barber.isActive}><input type="hidden" name="id" value={barber.id} /><p className="text-sm text-zinc-600">Nonaktifkan kapster untuk menghentikan pemesanan baru, tanpa menghapus riwayat.</p></AdminForm>
          <section className="space-y-4 border-t border-zinc-200 pt-5" aria-labelledby={`hours-${barber.id}`}>
            <h3 id={`hours-${barber.id}`} className="text-lg font-semibold">Jam kerja mingguan</h3>
            <p className="text-sm text-zinc-600">Tambahkan beberapa jendela untuk jeda istirahat. Hari tanpa jendela dianggap libur.</p>
            {weekdays.map((day, weekday) => {
              const hours = barber.workingHours.filter((hour) => hour.weekday === weekday);
              return (
                <div key={day} className="space-y-3 rounded-md border border-zinc-200 p-3">
                  <h4 className="font-medium">{day}</h4>
                  {hours.length === 0 && <p className="text-sm text-zinc-500">Libur / belum ada jam kerja.</p>}
                  {hours.map((hour) => (
                    <div key={hour.id} className="space-y-3 border-t border-zinc-100 pt-3">
                      <AdminForm serverAction={updateWorkingHourAction} submitLabel="Simpan jam kerja"><input type="hidden" name="id" value={hour.id} /><input type="hidden" name="barberId" value={barber.id} /><HourFields prefix={`hour-${hour.id}`} {...hour} /></AdminForm>
                      <AdminForm serverAction={deleteWorkingHourAction} submitLabel={`Hapus jendela ${hour.startTime}–${hour.endTime}`} danger successMessage="Jendela jam kerja dihapus."><input type="hidden" name="id" value={hour.id} /></AdminForm>
                    </div>
                  ))}
                </div>
              );
            })}
            <details className="rounded-md border border-zinc-200 p-3"><summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-blue-600">Tambah jendela jam kerja</summary><div className="mt-4"><AdminForm serverAction={createWorkingHourAction} submitLabel="Tambah jam kerja"><input type="hidden" name="barberId" value={barber.id} /><HourFields prefix={`new-hour-${barber.id}`} /></AdminForm></div></details>
          </section>
          <section className="space-y-4 border-t border-zinc-200 pt-5" aria-labelledby={`leave-${barber.id}`}>
            <h3 id={`leave-${barber.id}`} className="text-lg font-semibold">Cuti / waktu tidak tersedia</h3>
            <p className="text-sm text-zinc-600">Perubahan jadwal tidak otomatis membatalkan booking. Periksa warning dan tindak lanjuti booking terdampak di halaman Booking.</p>
            <details className="rounded-md border border-zinc-200 p-3"><summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-blue-600">Tambah cuti</summary><div className="mt-4"><AdminForm serverAction={createTimeOffAction} submitLabel="Tambah cuti" wibFields={["startsAt", "endsAt"]}><input type="hidden" name="barberId" value={barber.id} /><TimeOffFields prefix={`new-leave-${barber.id}`} /></AdminForm></div></details>
            {barber.timeOffs.length === 0 && <p className="text-sm text-zinc-500">Belum ada cuti.</p>}
            {barber.timeOffs.map((leave) => (
              <div key={leave.id} className="space-y-3 rounded-md border border-zinc-200 p-3">
                <h4 className="text-sm font-medium">{formatDateShortWIB(leave.startsAt)}, {formatTimeWIB(leave.startsAt)} — {formatDateShortWIB(leave.endsAt)}, {formatTimeWIB(leave.endsAt)}</h4>
                <AdminForm serverAction={updateTimeOffAction} submitLabel="Simpan cuti" wibFields={["startsAt", "endsAt"]}><input type="hidden" name="id" value={leave.id} /><input type="hidden" name="barberId" value={barber.id} /><TimeOffFields prefix={`leave-${leave.id}`} {...leave} /></AdminForm>
                <AdminForm serverAction={deleteTimeOffAction} submitLabel="Hapus cuti" danger successMessage="Cuti dihapus."><input type="hidden" name="id" value={leave.id} /></AdminForm>
              </div>
            ))}
          </section>
        </article>
      ))}
    </div>
  );
}
