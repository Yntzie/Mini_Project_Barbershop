# BarberShop — Reservasi Online

Aplikasi reservasi barbershop berbasis web untuk memilih layanan, kapster, dan waktu kunjungan tanpa perlu antre atau memesan lewat chat. Pelanggan mengelola booking mereka sendiri, sementara admin mengatur layanan, jadwal kapster, dan operasional harian.

Dibangun dengan **Next.js, TypeScript, PostgreSQL, dan Prisma**, dengan pencegahan booking bentrok di tingkat database.

> **Status:** dalam pengembangan. Fitur inti pelanggan dan admin sudah diimplementasikan; kelulusan pengujian, kesiapan produksi, dan deployment perlu diverifikasi sebelum digunakan secara publik.

## Fitur

### Pelanggan

- Registrasi dan login menggunakan email serta password.
- Daftar layanan aktif beserta durasi dan harga.
- Pemesanan melalui pilihan layanan, kapster, tanggal, dan slot waktu.
- Pembaruan slot ketika waktu yang dipilih sudah dipesan pengguna lain.
- Pilihan booking dipertahankan melalui query string saat pengguna perlu login.
- Daftar booking akan datang dan riwayat, beserta status reservasi.
- Pembatalan booking dengan konfirmasi dan batas waktu yang diperiksa di server.

### Admin

- Ringkasan booking hari ini dan jadwal berikutnya.
- Penambahan, perubahan, serta aktivasi/nonaktivasi layanan dan kapster.
- Jam kerja per hari dengan beberapa jendela waktu untuk mengakomodasi istirahat.
- Pengelolaan cuti kapster dan peringatan booking aktif yang terdampak perubahan jadwal.
- Daftar booking dengan filter tanggal, kapster, dan status.
- Penandaan booking selesai, tidak hadir, atau dibatalkan.
- Input walk-in melalui logika booking yang sama dengan pemesanan pelanggan.

## Teknologi

| Area | Teknologi |
| --- | --- |
| Framework | Next.js 16 — App Router |
| Bahasa | TypeScript dengan strict mode |
| Antarmuka | React 19, Tailwind CSS 4 |
| Database | PostgreSQL |
| ORM | Prisma 6 |
| Autentikasi | Auth.js v5 beta — Credentials, session JWT |
| Validasi | Zod 4 |
| Password | bcryptjs |
| Pengujian | Vitest |

Versi dependensi yang digunakan tersedia di [`package.json`](./package.json); versi hasil resolusinya dikunci melalui `package-lock.json`.

## Aturan reservasi

| Aturan | Ketentuan |
| --- | --- |
| Zona waktu bisnis | WIB / `Asia/Jakarta` |
| Penyimpanan waktu | UTC, menggunakan `timestamptz` di PostgreSQL |
| Interval awal slot | 30 menit dari awal setiap jendela kerja |
| Jeda sebelum kunjungan | Minimal 60 menit |
| Rentang tanggal pemesanan | Hari ini hingga 14 hari kalender ke depan, berdasarkan WIB |
| Ketersediaan | Seluruh durasi layanan harus muat dalam satu jendela kerja, tanpa bentrok booking aktif atau cuti |
| Pembatalan pelanggan | Minimal 120 menit sebelum jadwal |
| Booking yang memblokir slot | `PENDING` dan `CONFIRMED` |

Durasi layanan selalu dibaca dari database. Harga, durasi, dan ketersediaan yang ditampilkan di browser tidak dijadikan sumber kepercayaan untuk membuat booking.

### Pencegahan booking bentrok

Perlindungan dilakukan dalam dua lapis:

1. **Aplikasi** menghitung slot dari jam kerja, durasi layanan, booking aktif, cuti, serta batas waktu pemesanan. Waktu mulai harus tepat cocok dengan salah satu slot yang tersedia.
2. **Database** memakai exclusion constraint PostgreSQL `no_overlapping_bookings` untuk menolak rentang waktu yang beririsan pada kapster yang sama ketika request datang bersamaan.

Slot yang berakhir tepat ketika booking lain dimulai tetap diperbolehkan. Pelanggaran constraint diterjemahkan menjadi pesan ketersediaan slot; error database lain tidak dianggap sebagai bentrok.

## Menjalankan secara lokal

### Prasyarat

- Node.js 22 LTS dan npm. Gunakan `nvm use` untuk mengikuti versi pada `.nvmrc`.
- PostgreSQL dengan dukungan ekstensi `btree_gist` yang diperlukan migrasi anti-bentrok.
- Database development terpisah dari database produksi. Gunakan database test tersendiri untuk pengujian integrasi.

### 1. Instal dependensi

Jalankan dari direktori proyek:

```sh
npm ci
npx prisma generate
```

### 2. Konfigurasi environment

Buat `.env` lokal dengan variabel berikut dan isi menggunakan konfigurasi milik Anda:

```dotenv
DATABASE_URL=
DIRECT_URL=
AUTH_SECRET=
```

| Variabel | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Koneksi aplikasi melalui Prisma; untuk Supabase pooler, ikuti konfigurasi koneksi transaction pooling yang sesuai |
| `DIRECT_URL` | Koneksi langsung untuk migrasi database |
| `AUTH_SECRET` | Secret acak yang kuat untuk Auth.js; gunakan nilai berbeda untuk setiap environment |
| `AUTH_TRUST_HOST` | Set `true` untuk self-hosting atau port non-standar. Di Vercel tidak diperlukan; alternatif yang lebih ketat adalah mengatur `AUTH_URL` ke origin publik aplikasi |

Untuk konfigurasi Supabase proyek ini, URL pooler menggunakan port `6543` dan parameter `pgbouncer=true`. Jangan gunakan URL pooler sebagai pengganti koneksi langsung untuk migrasi.

File `.env*` diabaikan oleh Git. Jangan membagikan connection string, password database, atau secret melalui repository maupun log.

### 3. Terapkan migrasi yang tersedia

Pada database development baru yang memang disiapkan untuk proyek ini:

```sh
npx prisma migrate deploy
```

Untuk database yang sudah digunakan, periksa status migrasi sebelum menerapkan perubahan. Jangan menghapus exclusion constraint atau memakai reset database sebagai langkah setup rutin.

### 4. Jalankan aplikasi

```sh
npm run dev
```

Aplikasi tersedia di `http://localhost:3000`.

### Data demo — opsional dan destruktif

> **Peringatan:** `prisma/seed.ts` menghapus data booking, cuti, jam kerja, kapster, layanan, dan pengguna sebelum membuat data demo. Jangan jalankan pada database yang berisi data penting atau pada database produksi.

Hanya pada database development kosong atau yang aman untuk dihapus:

```sh
node --env-file=.env --import tsx prisma/seed.ts
```

Seed menyediakan akun **khusus demo lokal** berikut:

| Peran | Email | Password demo |
| --- | --- | --- |
| Admin | `admin@demo.test` | `Admin123!` |
| Pelanggan | `user@demo.test` | `Demo123!` |

Kredensial ini bersifat publik dan bukan akun produksi. Jangan menggunakan password demo untuk layanan yang dapat diakses publik.

## Pengujian dan pemeriksaan kualitas

```sh
npm run lint
npm run typecheck
npm test
```

Menjalankan unit test tertentu:

```sh
npm test -- tests/slots.test.ts tests/validators.test.ts tests/format.test.ts tests/booking.test.ts tests/admin.test.ts
```

### Test integrasi database

`tests/booking.db.test.ts` hanya dijalankan ketika `DATABASE_URL` tersedia. Tanpa variabel tersebut, test integrasi dilewati, bukan dinyatakan berhasil menguji database.

Siapkan `.env.test` dengan koneksi ke **database test yang sudah memiliki migrasi dan constraint yang sama**, kemudian jalankan menggunakan Node.js 22:

```sh
node --env-file=.env.test --run test -- tests/booking.db.test.ts
```

Vitest tidak dikonfigurasi untuk otomatis membaca `.env`; perintah di atas secara eksplisit memuat `.env.test`. Test membuat fixture sendiri, tidak menjalankan seed, dan membersihkan data menggunakan ID yang dialokasikan untuk test.

Cakupan test yang tersedia meliputi:

- Perhitungan slot, batas waktu, zona WIB, dan tanggal kalender tidak valid.
- Validator input serta perlindungan redirect ke URL eksternal.
- Format harga dan tanggal untuk tampilan pelanggan.
- Pemetaan error anti-bentrok dan filter pembatalan booking.
- Sepuluh pemesanan paralel ke slot yang sama, kepemilikan booking, serta batas waktu pemesanan dan pembatalan.
- Penolakan action admin bagi tamu/pelanggan, jadwal tumpang tindih, dan walk-in pada slot terisi.

**Catatan:** daftar ini menjelaskan test yang ditulis, bukan laporan kelulusan atau persentase coverage.

## Struktur proyek

```text
src/
├── app/
│   ├── (auth)/          # Login, registrasi, dan action autentikasi
│   ├── (main)/          # Layanan, wizard booking, dan booking saya
│   ├── admin/           # Dashboard dan pengelolaan operasional
│   └── api/             # Handler Auth.js dan API slot
├── components/          # Navbar dan kelas UI bersama
├── lib/                 # Slot, booking, validator, dan formatter
├── types/               # Augmentasi tipe session dan JWT
└── auth.ts              # Konfigurasi Auth.js
prisma/
├── schema.prisma        # Model data
├── migrations/          # Migrasi, termasuk constraint anti-bentrok
└── seed.ts              # Data demo; menghapus data yang sudah ada
tests/                   # Unit test dan integrasi database
```

Logika slot murni dipisahkan dari Prisma dan Next.js agar mudah diuji. Route handler serta server action menangani autentikasi dan validasi sebelum memanggil logika bisnis.

## Keamanan dan batasan

- Password di-hash dengan bcrypt cost 12; tidak disimpan dalam bentuk plaintext.
- Setiap action admin memeriksa role di server, terpisah dari guard layout.
- Query booking pelanggan dibatasi berdasarkan pemilik untuk mencegah akses ke booking pengguna lain.
- Callback setelah login dibatasi ke path internal.
- Perubahan jam kerja dan cuti tidak menghapus booking yang telah dibuat; admin harus menindaklanjuti peringatan booking terdampak.
- Walk-in tetap mengikuti jeda minimal 60 menit dan rentang tanggal yang sama; belum ada jalur khusus untuk kunjungan langsung saat itu juga.

Pengiriman email, pengingat otomatis, kedaluwarsa booking terjadwal, pembayaran online, rate limiting, dan pengujian E2E belum termasuk fitur yang diselesaikan pada implementasi ini. Fitur tersebut tidak boleh diasumsikan aktif hanya karena tercantum dalam rencana pengembangan.

## Build produksi

```sh
npm run build
npm run start
```

Sebelum deployment publik, verifikasi lint, typecheck, unit test, test konkurensi pada database test, serta alur pelanggan dan admin secara manual. Gunakan secret produksi tersendiri, pastikan migrasi anti-bentrok terpasang, dan jangan menjalankan seed demo pada database produksi.
