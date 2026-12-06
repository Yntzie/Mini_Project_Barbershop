import { cardClass } from "@/components/ui";

export default function BarbersLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-4">
      <p className="text-sm text-zinc-600">Memuat kapster dan jadwal kerja…</p>
      {[0, 1].map((item) => <div key={item} aria-hidden="true" className={`${cardClass} space-y-3 motion-safe:animate-pulse`}><div className="h-6 w-40 rounded bg-zinc-200" /><div className="h-20 rounded bg-zinc-100" /></div>)}
    </div>
  );
}
