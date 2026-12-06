"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { btnPrimary, btnSecondary } from "@/components/ui";

export default function CustomerError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="mx-auto max-w-2xl px-5 py-20 text-center sm:py-28">
    <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#eee5d7] text-[#a8502f]"><Icon name="calendar" size={28} /></span>
    <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a8502f]">Sebentar, ya</p>
    <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">Ada kendala saat<br />memuat halaman.</h1>
    <p role="alert" className="mx-auto mt-5 max-w-md text-sm leading-7 text-stone-600">Informasi layanan atau reservasi belum dapat dimuat. Silakan coba kembali beberapa saat lagi. Halaman ini tidak mengonfirmasi booking baru.</p>
    <div className="mt-8 flex flex-wrap justify-center gap-3"><button type="button" onClick={reset} className={btnPrimary}>Coba lagi<Icon name="arrow" size={17} /></button><Link href="/" className={btnSecondary}>Kembali ke beranda</Link></div>
  </section>;
}
