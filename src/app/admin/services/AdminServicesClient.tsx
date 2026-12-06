"use client";

import { useState } from "react";
import { createServiceAction, updateServiceAction, toggleServiceAction } from "../actions";
import AdminForm from "../AdminForm";
import { formatRupiah } from "@/lib/format";
import { btnSecondary, cardClass, inputClass, labelClass } from "@/components/ui";

interface Service {
  id: string;
  name: string;
  durationMin: number;
  price: number;
  isActive: boolean;
}

function ServiceFields({ service }: { service?: Service }) {
  const prefix = service?.id ?? "new-service";
  return <div className="grid gap-3 sm:grid-cols-3">
    <div><label htmlFor={`${prefix}-name`} className={labelClass}>Nama layanan</label>
      <input id={`${prefix}-name`} name="name" defaultValue={service?.name} required maxLength={100} className={inputClass} /></div>
    <div><label htmlFor={`${prefix}-duration`} className={labelClass}>Durasi (menit)</label>
      <input id={`${prefix}-duration`} name="durationMin" type="number" defaultValue={service?.durationMin} required min={1} max={1440} step={1} className={inputClass} /></div>
    <div><label htmlFor={`${prefix}-price`} className={labelClass}>Harga (Rp)</label>
      <input id={`${prefix}-price`} name="price" type="number" defaultValue={service?.price} required min={0} max={2147483647} step={1} className={inputClass} /></div>
  </div>;
}

export default function AdminServicesClient({ services }: { services: Service[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  return <div className="mt-6 space-y-6">
    <section className={cardClass}>
      <h2 className="mb-3 font-semibold">Tambah layanan</h2>
      <AdminForm serverAction={createServiceAction} submitLabel="Tambah layanan" successMessage="Layanan berhasil ditambahkan.">
        <ServiceFields />
      </AdminForm>
    </section>
    {!services.length && <p role="status" className="text-zinc-600">Belum ada layanan.</p>}
    {services.map((service) => <section key={service.id} className={cardClass}>
      {editingId === service.id ? <>
        <h2 className="mb-3 font-semibold">Ubah {service.name}</h2>
        <AdminForm serverAction={updateServiceAction} submitLabel="Simpan perubahan" successMessage="Layanan berhasil diperbarui.">
          <input type="hidden" name="id" value={service.id} />
          <input type="hidden" name="isActive" value={String(service.isActive)} />
          <ServiceFields service={service} />
        </AdminForm>
        <button type="button" className={`mt-3 ${btnSecondary}`} onClick={() => setEditingId(null)}>Tutup form</button>
      </> : <>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-semibold">{service.name} {!service.isActive && <span className="text-sm font-normal text-zinc-600">(Nonaktif)</span>}</h2>
            <p className="text-sm text-zinc-600">{service.durationMin} menit · {formatRupiah(service.price)}</p></div>
          <button type="button" className={btnSecondary} onClick={() => setEditingId(service.id)}>Ubah</button>
        </div>
        <AdminForm serverAction={toggleServiceAction} submitLabel={service.isActive ? "Nonaktifkan" : "Aktifkan"} successMessage="Status layanan diperbarui.">
          <input type="hidden" name="id" value={service.id} />
        </AdminForm>
      </>}
    </section>)}
  </div>;
}
