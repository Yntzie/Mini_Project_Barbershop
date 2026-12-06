import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function Footer() {
  return <footer className="border-t border-[#e7e2d8] bg-[#efebe3]">
    <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 py-10 sm:flex-row sm:items-center sm:px-8 lg:px-10">
      <div><Link href="/" className="inline-flex items-center gap-2.5 text-base font-bold tracking-[-0.04em]"><Icon name="scissors" size={22} />BARBERSHOP<span className="-ml-2 text-[#a8502f]">.</span></Link>
        <p className="mt-2 text-sm text-stone-600">Potongan baru. Semangat baru.</p></div>
      <nav aria-label="Navigasi footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-stone-600">
        <Link href="/services" className="hover:text-[#a8502f]">Layanan</Link><Link href="/book" className="hover:text-[#a8502f]">Reservasi</Link>
        <Link href="/my-bookings" className="hover:text-[#a8502f]">Booking saya</Link>
      </nav>
      <p className="text-xs leading-6 text-stone-500">Grooming, on your schedule.<br />Seluruh jadwal menggunakan WIB.</p>
    </div>
  </footer>;
}
