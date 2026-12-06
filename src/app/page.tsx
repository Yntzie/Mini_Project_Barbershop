import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { btnPrimary, btnSecondary } from "@/components/ui";

const steps = [
  { number: "01", title: "Pilih perawatanmu", description: "Lihat layanan, durasi, dan harga. Tentukan yang sesuai dengan kebutuhanmu.", icon: "scissors" as const },
  { number: "02", title: "Temukan waktu yang pas", description: "Pilih kapster favorit dan cek slot yang tersedia di tanggal pilihanmu.", icon: "calendar" as const },
  { number: "03", title: "Konfirmasi. Siap datang.", description: "Masuk ke akunmu, periksa ringkasan, lalu simpan booking. Semua jadwal ada di satu tempat.", icon: "check" as const },
];

export default function HomePage() {
  return <>
    <section className="relative overflow-hidden" aria-labelledby="hero-heading">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:px-10 lg:pb-20 lg:pt-12">
        <div className="reveal lg:py-8">
          <p className="mb-6 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.23em] text-[#815035] sm:text-xs"><span className="h-px w-8 bg-[#a8502f]" />A fresh cut. A fresh start.</p>
          <h1 id="hero-heading" className="max-w-xl text-[clamp(3rem,7vw,5.4rem)] font-semibold leading-[1.04] tracking-[-0.065em]">Bukan sekadar<br />potongan baru.<br /><span className="font-display font-normal italic tracking-[-0.055em] text-[#a8502f]">Versi terbaikmu.</span></h1>
          <p className="mt-7 max-w-md text-base leading-7 text-stone-600 sm:text-lg sm:leading-8">Penampilan rapi, langkah lebih percaya diri. Pilih perawatan dan kapstermu, lalu tentukan waktu yang paling pas.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/book" className={`${btnPrimary} px-7`}>Temukan jadwalmu<Icon name="arrow" size={18} /></Link>
            <Link href="/services" className={`${btnSecondary} bg-transparent`}>Jelajahi layanan</Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-[#e2dcd0] pt-6 text-xs font-medium text-stone-600 sm:text-sm">
            <span className="inline-flex items-center gap-2"><Icon name="calendar" size={17} className="text-[#a8502f]" />Booking online</span>
            <span className="inline-flex items-center gap-2"><Icon name="user" size={17} className="text-[#a8502f]" />Pilih kapstermu</span>
            <span className="inline-flex items-center gap-2"><Icon name="clock" size={17} className="text-[#a8502f]" />Jadwal yang jelas</span>
          </div>
        </div>
        <div className="reveal-delayed relative mx-auto w-full max-w-xl lg:pl-6">
          <div className="relative overflow-hidden rounded-t-[9rem] rounded-b-[2rem] bg-[#343b30] p-2 shadow-[0_24px_70px_-40px_rgba(37,37,32,0.6)] sm:rounded-t-[12rem]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[8.5rem] rounded-b-[1.5rem] bg-[#343b30] sm:rounded-t-[11.5rem]">
              <Image src="/images/hero-shave.webp" alt="Barber mencukur pelanggan dengan pisau cukur di barbershop bernuansa hangat" fill priority sizes="(min-width: 1024px) 540px, (min-width: 640px) 70vw, 92vw" className="object-cover object-center" />
            </div>
            <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#f7f4ee] p-5 shadow-lg sm:inset-x-7 sm:bottom-7 sm:p-6">
              <div><p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-500">A little time for yourself</p><p className="mt-1.5 font-display text-2xl leading-none text-[#35352d] sm:text-3xl">Duduk. Santai. Tampil baru.</p></div>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eadfce] text-[#a8502f]"><Icon name="scissors" size={22} /></span>
            </div>
          </div>
          <div className="absolute -right-2 top-10 flex size-20 rotate-12 items-center justify-center rounded-full border-[5px] border-[#f7f4ee] bg-[#b65c37] text-center text-[10px] font-semibold leading-4 tracking-[0.08em] text-white sm:-right-3 sm:top-16 sm:size-24">LOOK GOOD.<br />FEEL GOOD.</div>
        </div>
      </div>
    </section>

    <section className="border-y border-[#e7e2d8] bg-[#eeebe3]" aria-label="Keuntungan reservasi">
      <div className="mx-auto grid max-w-7xl gap-5 px-5 py-6 sm:grid-cols-3 sm:px-8 lg:px-10">
        {[
          { icon: "scissors" as const, title: "Sesuai gayamu", detail: "Pilihan layanan dan kapster" },
          { icon: "calendar" as const, title: "Sesuai waktumu", detail: "Lihat slot sebelum memesan" },
          { icon: "shield" as const, title: "Tetap dalam kendalimu", detail: "Kelola booking lewat akunmu" },
        ].map((item) => <div key={item.title} className="flex items-center gap-4 sm:justify-center">
          <Icon name={item.icon} size={27} className="shrink-0 text-[#8b6246]" />
          <div><p className="text-sm font-semibold">{item.title}</p><p className="mt-0.5 text-xs text-stone-600">{item.detail}</p></div>
        </div>)}
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:px-10" aria-labelledby="experience-heading">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a8502f]">The grooming experience</p>
          <h2 id="experience-heading" className="mt-4 max-w-xl font-display text-4xl leading-[1.15] tracking-tight sm:text-5xl">Detail kecil.<br /><span className="italic text-stone-500">Perubahan yang terasa.</span></h2></div>
        <p className="max-w-sm text-sm leading-7 text-stone-600">Dari memilih layanan sampai menentukan jadwal, semua dibuat sederhana. Karena merawat penampilan tidak perlu jadi urusan yang rumit.</p>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          { number: "01", title: "Gaya pilihanmu", subtitle: "FIND YOUR LOOK", icon: "scissors" as const, image: "/images/fade-cut.webp", alt: "Barber merapikan potongan fade pelanggan dengan clipper", text: "Jelajahi layanan dan tentukan perawatan yang ingin kamu pesan. Durasi dan harga terlihat sebelum konfirmasi.", link: "/services", action: "Lihat layanan" },
          { number: "02", title: "Kapster pilihanmu", subtitle: "MAKE IT PERSONAL", icon: "user" as const, image: "/images/studio-team.webp", alt: "Para kapster sedang melayani pelanggan di barbershop modern", text: "Pilih siapa yang akan menangani potonganmu, lalu sesuaikan dengan jadwal kapster yang tersedia.", link: "/book", action: "Pilih kapster" },
          { number: "03", title: "Waktu untuk dirimu", subtitle: "ON YOUR SCHEDULE", icon: "clock" as const, image: "/images/beard-detail.webp", alt: "Barber merapikan jenggot pelanggan dengan gunting", text: "Rencanakan kunjungan hingga 14 hari ke depan. Cek booking akan datang dan riwayat langsung dari akunmu.", link: "/my-bookings", action: "Kelola booking" },
        ].map((item) => <article key={item.number} className="group flex flex-col overflow-hidden rounded-2xl border border-[#e4ded3] bg-[#fdfcf9] transition-colors hover:border-[#b58a6b]">
          <div className="relative aspect-[4/3] overflow-hidden bg-[#eee8dc]">
            <Image src={item.image} alt={item.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.04]" />
            <span className="absolute right-4 top-4 rounded-full bg-[#f7f4ee]/90 px-2.5 py-1 font-mono text-[10px] text-stone-600 backdrop-blur-sm">/{item.number}</span>
          </div>
          <div className="flex flex-1 flex-col p-7 sm:p-8">
            <span className="flex size-12 items-center justify-center rounded-xl bg-[#eee8dc] text-[#8a5d3e]"><Icon name={item.icon} size={25} /></span>
            <p className="mt-8 text-[9px] font-semibold tracking-[0.2em] text-stone-500">{item.subtitle}</p><h3 className="mt-2 font-display text-3xl">{item.title}</h3>
            <p className="mb-7 mt-4 text-sm leading-7 text-stone-600">{item.text}</p>
            <Link href={item.link} className="mt-auto inline-flex items-center justify-between gap-3 border-t border-[#e7e2d8] pt-5 text-sm font-semibold text-[#8d4327]">{item.action}<Icon name="arrow" size={18} className="transition-transform motion-safe:group-hover:translate-x-1" /></Link>
          </div>
        </article>)}
      </div>
    </section>

    <section id="cara-booking" className="bg-[#252a23] text-[#f7f4ee]" aria-labelledby="steps-heading">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:px-10">
        <div><p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#d6aa83]">Less hassle. More style.</p>
          <h2 id="steps-heading" className="mt-5 font-display text-4xl leading-[1.15] sm:text-5xl">Jadwal rapi.<br />Kamu juga.</h2>
          <p className="mt-6 max-w-sm text-sm leading-7 text-[#c2c5b9]">Tidak perlu bolak-balik tanya jadwal. Temukan slot yang tersedia dan atur kunjunganmu dalam tiga langkah.</p>
          <Link href="/book" className="mt-8 inline-flex min-h-11 items-center gap-3 rounded-full border border-[#858878] px-6 py-3 text-sm font-medium transition-colors hover:border-[#f7f4ee] hover:bg-white/5">Mulai reservasi<Icon name="arrow" size={18} /></Link>
        </div>
        <ol className="divide-y divide-white/15">{steps.map((step) => <li key={step.number} className="flex gap-5 py-6 first:pt-0 last:pb-0 sm:gap-7">
          <span className="pt-0.5 font-mono text-sm text-[#d6aa83]">{step.number}</span><div className="flex-1"><h3 className="text-lg font-medium">{step.title}</h3><p className="mt-2 max-w-md text-sm leading-7 text-[#c2c5b9]">{step.description}</p></div><Icon name={step.icon} size={23} className="mt-1 hidden shrink-0 text-[#a9b09d] sm:block" />
        </li>)}</ol>
      </div>
    </section>

    <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-10" aria-labelledby="cta-heading">
      <div className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl border border-[#e4d9ca] bg-[#eee5d7] lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative min-h-64 lg:min-h-0">
          <Image src="/images/barber-chairs.webp" alt="Deretan kursi barber klasik dengan rangka tembaga di ruang bercermin" fill sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#252520]/70 to-transparent p-5 text-left text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f7f4ee]">Classic comfort, modern care</span>
        </div>
        <div className="px-6 py-12 text-center sm:px-10 sm:py-16 lg:text-left">
          <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full border border-[#cfbaa1] text-[#8c5a36] lg:mx-0"><Icon name="sparkles" size={24} /></div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#815035]">Make time for a fresh start</p>
          <h2 id="cta-heading" className="mx-auto mt-4 max-w-2xl font-display text-4xl leading-tight tracking-tight sm:text-5xl lg:mx-0">Hari yang baik dimulai<br className="hidden sm:block" /> dengan <span className="italic text-[#a8502f]">rasa percaya diri.</span></h2>
          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-stone-600 lg:mx-0">Pilih gayamu. Temukan waktumu. Kami bantu mempermudah langkah pertamanya.</p>
          <Link href="/book" className={`mt-7 ${btnPrimary} px-8`}>Booking sekarang<Icon name="arrow" size={18} /></Link>
          <p className="mt-4 text-xs text-stone-600">Booking minimal 60 menit sebelum kunjungan · Jadwal dalam WIB</p>
        </div>
      </div>
    </section>
  </>;
}
