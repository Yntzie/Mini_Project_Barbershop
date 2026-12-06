import Link from "next/link";
import { auth, signOut } from "@/auth";
import { Icon } from "@/components/Icon";

export default async function Navbar() {
  const session = await auth();
  const user = session?.user;
  const navLink = "rounded-lg px-2 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-[#a8502f]";
  return <header className="relative z-30 border-b border-[#e7e2d8] bg-[#f7f4ee]/95">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4 sm:px-8 lg:px-10">
      <Link href="/" aria-label="BarberShop — beranda" className="flex shrink-0 items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-[#252520] text-[#f2d8bd]"><Icon name="scissors" size={24} /></span>
        <span><span className="block text-lg font-bold leading-tight tracking-[-0.06em]">BARBER<span className="font-normal">SHOP</span><span className="text-[#a8502f]">.</span></span>
          <span className="mt-0.5 hidden text-[9px] font-medium tracking-[0.22em] text-stone-500 sm:block">YOUR EVERYDAY CONFIDENCE</span></span>
      </Link>
      <nav aria-label="Navigasi utama" className="order-3 flex w-full items-center justify-center gap-4 border-t border-[#e7e2d8] pt-2 sm:order-0 sm:w-auto sm:border-0 sm:pt-0 lg:gap-6">
        <Link href="/" className={navLink}>Beranda</Link><Link href="/services" className={navLink}>Layanan</Link>
        {user ? <Link href="/my-bookings" className={navLink}>Booking saya</Link> : <Link href="/#cara-booking" className={navLink}>Cara booking</Link>}
        {!user && <Link href="/login" className={`${navLink} sm:hidden`}>Masuk</Link>}
        {user?.role === "ADMIN" && <Link href="/admin" className={navLink}>Admin</Link>}
      </nav>
      <div className="flex items-center gap-2 sm:gap-4">
        {user ? <>
          <span className="hidden max-w-28 truncate text-sm text-stone-500 xl:block">Hai, {user.name?.split(" ")[0]}</span>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
            <button type="submit" className="rounded-lg px-2 py-2 text-sm font-medium text-stone-600 hover:text-[#a8502f]">Keluar</button>
          </form>
        </> : <Link href="/login" className="hidden rounded-lg px-2 py-2 text-sm font-medium hover:text-[#a8502f] sm:inline-flex">Masuk</Link>}
        <Link href="/book" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#252520] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#a8502f] sm:px-5 sm:text-sm">Booking<span className="hidden lg:inline"> sekarang</span><Icon name="arrow" size={16} /></Link>
      </div>
    </div>
  </header>;
}
