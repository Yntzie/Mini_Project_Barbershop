import { cardClass } from "@/components/ui";

export default function BookingsLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-4">
      <p className="text-sm text-zinc-600">Memuat booking, pelanggan, dan slot…</p>
      <div aria-hidden="true" className="grid gap-4 lg:grid-cols-2">{[0, 1].map((item) => <div key={item} className={`${cardClass} space-y-3 motion-safe:animate-pulse`}><div className="h-6 w-36 rounded bg-zinc-200" /><div className="h-28 rounded bg-zinc-100" /></div>)}</div>
    </div>
  );
}
