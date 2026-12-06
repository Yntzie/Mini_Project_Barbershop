export default function CustomerLoading() {
  return <div role="status" aria-live="polite" aria-busy="true" className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
    <span className="sr-only">Sedang menyiapkan halaman. Mohon tunggu.</span>
    <div aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="h-2.5 w-32 rounded-full bg-[#dfd7ca]" />
      <div className="mt-6 h-12 w-4/5 max-w-lg rounded-lg bg-[#e4ddd2]" />
      <div className="mt-4 h-4 w-3/5 max-w-sm rounded-full bg-[#e4ddd2]" />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="rounded-2xl border border-[#e7e2d8] bg-white p-7">
        <div className="mb-10 size-12 rounded-xl bg-[#eee8dc]" /><div className="h-5 w-3/4 rounded bg-[#e4ddd2]" /><div className="mt-4 h-3 w-1/2 rounded bg-[#eee8dc]" /><div className="mt-8 h-11 w-full rounded-full bg-[#eee8dc]" />
      </div>)}</div>
    </div>
  </div>;
}
