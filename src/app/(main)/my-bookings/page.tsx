import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import MyBookingsList from "./MyBookingsList";
import { CANCEL_CUTOFF_MIN } from "@/lib/booking";

export const metadata = { title: "Booking Saya — BarberShop" };

export default async function MyBookingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/my-bookings");

  const bookings = await prisma.booking.findMany({
    where: { userId: session.user.id },
    include: {
      barber: { select: { name: true } },
      service: { select: { name: true, price: true, durationMin: true } },
    },
    orderBy: { startsAt: "desc" },
  });

  const now = new Date();

  const upcoming = bookings.filter(
    (b) =>
      (b.status === "PENDING" || b.status === "CONFIRMED") &&
      b.startsAt > now,
  );

  const history = bookings.filter(
    (b) =>
      b.status === "COMPLETED" ||
      b.status === "CANCELLED" ||
      b.status === "NO_SHOW" ||
      b.startsAt <= now,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">Booking Saya</h1>
      <MyBookingsList upcoming={upcoming} history={history} nowMs={now.getTime()} cancelCutoffMin={CANCEL_CUTOFF_MIN} />
    </div>
  );
}

