/**
 * GET /api/slots — mengembalikan slot tersedia.
 * Query params: barberId, serviceId, date (YYYY-MM-DD).
 */
import { NextRequest, NextResponse } from "next/server";
import { slotsQuerySchema } from "@/lib/validators";
import { getSlotsFor } from "@/lib/booking";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const raw = {
    barberId: searchParams.get("barberId") ?? "",
    serviceId: searchParams.get("serviceId") ?? "",
    date: searchParams.get("date") ?? "",
  };

  const parsed = slotsQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 },
    );
  }

  const { barberId, serviceId, date } = parsed.data;
  const slots = await getSlotsFor(barberId, serviceId, date);

  if (slots === null) {
    return NextResponse.json(
      { error: "Kapster atau layanan tidak ditemukan" },
      { status: 404 },
    );
  }

  return NextResponse.json({ slots: slots.map((s) => s.toISOString()) });
}

