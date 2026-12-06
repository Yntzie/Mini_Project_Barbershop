/**
 * Layout admin — redirect non-admin.
 * CATATAN: server action admin tetap HARUS memeriksa role sendiri,
 * karena layout guard hanya melindungi rendering halaman, bukan pemanggilan action.
 */
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import Link from "next/link";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-zinc-200 bg-zinc-50 p-4">
        <h2 className="mb-4 text-lg font-bold">Admin</h2>
        <nav className="space-y-2 text-sm">
          <Link href="/admin" className="block rounded px-2 py-1 hover:bg-zinc-200">
            Ringkasan
          </Link>
          <Link href="/admin/services" className="block rounded px-2 py-1 hover:bg-zinc-200">
            Layanan
          </Link>
          <Link href="/admin/barbers" className="block rounded px-2 py-1 hover:bg-zinc-200">
            Kapster
          </Link>
          <Link href="/admin/bookings" className="block rounded px-2 py-1 hover:bg-zinc-200">
            Booking
          </Link>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}

