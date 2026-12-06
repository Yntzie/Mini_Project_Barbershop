import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { btnPrimary, btnSecondary } from "@/components/ui";

export const metadata = { title: "Layanan — BarberShop" };

export default async function ServicesPage() {
  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 text-[#252520] sm:px-6 sm:py-16">
      <header className="grid gap-8 border-b border-[#e7e2d8] pb-10 md:grid-cols-[1fr_320px] md:items-end">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#a8502f]">
            <Icon name="scissors" size={16} /> THE SERVICE MENU
          </p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">Perawatan pilihan.<br />Penampilan berkesan.</h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-[#252520]/65">Temukan perawatan yang sesuai dengan Anda. Pilih layanan, lalu tentukan kapster dan jadwal kunjungan.</p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#e7e2d8] bg-[#eee8dc]">
          <Image src="/images/studio-interior.webp" alt="Interior barbershop dengan kursi kulit, cermin berbingkai emas, dan dinding bata hangat" fill sizes="(min-width: 768px) 320px, 100vw" className="object-cover" />
          <span className="absolute bottom-3 left-3 rounded-full bg-[#f7f4ee]/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#815035] backdrop-blur-sm">Ruang perawatan</span>
        </div>
      </header>

      {services.length === 0 ? (
        <section role="status" className="mt-10 rounded-2xl border border-[#e7e2d8] bg-[#f7f4ee] px-6 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#e7e2d8] bg-white text-[#a8502f]"><Icon name="scissors" size={24} /></span>
          <h2 className="mt-5 font-display text-2xl">Menu perawatan belum tersedia.</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#252520]/65">Belum ada layanan aktif yang dapat dipesan. Silakan kunjungi halaman ini kembali nanti.</p>
          <Link href="/" className={`mt-6 inline-flex items-center justify-center gap-2 ${btnSecondary}`}>Kembali ke beranda <Icon name="arrow" size={16} /></Link>
        </section>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {services.map((s, index) => (
            <article key={s.id} className="group flex flex-col rounded-2xl border border-[#e7e2d8] bg-white p-6 transition-colors hover:border-[#a8502f]/40 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl text-[#a8502f]/60">{String(index + 1).padStart(2, "0")}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f7f4ee] text-[#a8502f]"><Icon name="scissors" size={20} /></span>
              </div>
              <h2 className="mt-7 break-words font-display text-3xl">{s.name}</h2>
              <p className="mt-3 flex items-center gap-2 text-sm text-[#252520]/60"><Icon name="clock" size={16} /> {s.durationMin} menit</p>
              <div className="mt-auto pt-8">
                <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[#e7e2d8] pt-6">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#252520]/55">Harga perawatan</p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight">{formatRupiah(s.price)}</p>
                  </div>
                  <a href={`/book?serviceId=${encodeURIComponent(s.id)}`} aria-label={`Pilih layanan ${s.name}`} className={`inline-flex items-center justify-center gap-2 ${btnPrimary}`}>Pilih layanan <Icon name="arrow" size={16} /></a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

