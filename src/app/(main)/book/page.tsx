import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { localDateOf, WIB } from "@/lib/slots";
import BookingWizard from "./BookingWizard";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Booking — BarberShop" };

export default async function BookPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const searchParams = await props.searchParams;
  const session = await auth();

  // Data server: layanan dan kapster aktif
  const [services, barbers] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, durationMin: true, price: true },
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  // Rentang tanggal: hari ini WIB s.d. +14 hari
  const now = new Date();
  const todayStr = localDateOf(now, WIB);
  const maxDate = new Date(now.getTime() + 14 * 24 * 60 * 60_000);
  const maxDateStr = localDateOf(maxDate, WIB);

  // Pilihan dari query string (agar dipertahankan setelah login)
  const initialServiceId = services.some((service) => service.id === searchParams.serviceId) ? searchParams.serviceId as string : undefined;
  const initialBarberId = barbers.some((barber) => barber.id === searchParams.barberId) ? searchParams.barberId as string : undefined;
  const initialDate = typeof searchParams.date === "string" && searchParams.date >= todayStr && searchParams.date <= maxDateStr
    ? searchParams.date : undefined;
  const initialStartsAt = typeof searchParams.startsAt === "string" ? searchParams.startsAt : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 text-[#252520] sm:px-6 sm:py-16">
      <header className="grid gap-8 md:grid-cols-[1fr_300px] md:items-center">
        <div className="max-w-3xl">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#a8502f]">
            <Icon name="calendar" size={16} /> Reservasi online
          </p>
          <h1 className="mt-5 font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">Waktunya tampil lebih percaya diri.</h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#252520]/65">
            Pilih perawatan, kapster, dan waktu yang pas untuk Anda. Semua dimulai dari satu jadwal.
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#e7e2d8] bg-[#eee8dc]">
          <Image src="/images/fresh-cut.webp" alt="Pelanggan dengan potongan rambut dan jenggot rapi di barbershop" fill sizes="(min-width: 768px) 300px, 100vw" className="object-cover object-[center_30%]" />
        </div>
      </header>

      <BookingWizard
        services={services}
        barbers={barbers}
        minDate={todayStr}
        maxDate={maxDateStr}
        isLoggedIn={!!session?.user}
        initialServiceId={initialServiceId}
        initialBarberId={initialBarberId}
        initialDate={initialDate}
        initialStartsAt={initialStartsAt}
      />
    </div>
  );
}

