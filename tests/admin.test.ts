import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { auth, revalidatePath, db } = vi.hoisted(() => {
  const model = () => ({
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  });

  return {
    auth: vi.fn(),
    revalidatePath: vi.fn(),
    db: {
      user: model(),
      service: model(),
      barber: model(),
      workingHour: model(),
      timeOff: model(),
      booking: model(),
      $queryRaw: vi.fn(),
      $executeRaw: vi.fn(),
      $transaction: vi.fn(),
    },
  };
});

vi.mock("@/auth", () => ({ auth }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import * as actions from "@/app/admin/actions";

const actionNames = [
  "createServiceAction",
  "updateServiceAction",
  "toggleServiceAction",
  "createBarberAction",
  "updateBarberAction",
  "toggleBarberAction",
  "createWorkingHourAction",
  "updateWorkingHourAction",
  "deleteWorkingHourAction",
  "createTimeOffAction",
  "updateTimeOffAction",
  "deleteTimeOffAction",
  "updateBookingStatusAction",
  "walkInBookingAction",
] as const;

const databaseCalls = [
  db.$transaction,
  db.$queryRaw,
  db.$executeRaw,
  ...Object.values(db.user),
  ...Object.values(db.service),
  ...Object.values(db.barber),
  ...Object.values(db.workingHour),
  ...Object.values(db.timeOff),
  ...Object.values(db.booking),
];

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

function expectNoDatabaseCalls(): void {
  for (const query of databaseCalls) expect(query).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.resetAllMocks();
  auth.mockResolvedValue({ user: { id: "admin", role: "ADMIN" } });
  db.$transaction.mockImplementation(async (callback: (tx: typeof db) => Promise<unknown>) => callback(db));
  db.$queryRaw.mockResolvedValue([{ id: "barber" }]);
  db.workingHour.findFirst.mockResolvedValue(null);
  db.workingHour.findUnique.mockResolvedValue(null);
  db.workingHour.findMany.mockResolvedValue([]);
  db.booking.findMany.mockResolvedValue([]);
  db.booking.count.mockResolvedValue(0);
  db.timeOff.findMany.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe.each([
  { label: "guest", session: null },
  { label: "customer", session: { user: { id: "customer", role: "CUSTOMER" } } },
])("otorisasi admin: $label", ({ session }) => {
  it.each(actionNames)("%s menolak akses sebelum query", async (name) => {
    auth.mockResolvedValue(session);

    expect(await actions[name]({}, new FormData())).toEqual({ error: "Akses ditolak" });
    expect(auth).toHaveBeenCalled();
    expectNoDatabaseCalls();
  });

  it("checkAffectedBookings menolak akses sebelum query", async () => {
    auth.mockResolvedValue(session);

    expect(await actions.checkAffectedBookings("barber", 6)).toEqual({ error: "Akses ditolak" });
    expect(auth).toHaveBeenCalled();
    expectNoDatabaseCalls();
  });
});

describe("validasi input admin sebelum query", () => {
  it.each(actionNames)("%s menolak form kosong", async (name) => {
    const result = await actions[name]({}, new FormData());

    expect(result.error).toEqual(expect.any(String));
    expect(result.error).not.toBe("");
    expect(result.ok).not.toBe(true);
    expectNoDatabaseCalls();
  });

  it.each([
    { barberId: "", weekday: 6 },
    { barberId: " ", weekday: 6 },
    { barberId: "barber", weekday: -1 },
    { barberId: "barber", weekday: 7 },
    { barberId: "barber", weekday: 1.5 },
    { barberId: "barber", weekday: Number.NaN },
  ])("checkAffectedBookings menolak $barberId / $weekday", async ({ barberId, weekday }) => {
    const result = await actions.checkAffectedBookings(barberId, weekday);

    expect(result.error).toEqual(expect.any(String));
    expect(result.ok).not.toBe(true);
    expectNoDatabaseCalls();
  });

  it.each(["0", "-1", "1.5", "bukan-angka"])("menolak durasi layanan %s", async (durationMin) => {
    const result = await actions.createServiceAction({}, form({
      name: "Potong rambut", durationMin, price: "50000", isActive: "on",
    }));

    expect(result.error).toEqual(expect.any(String));
    expectNoDatabaseCalls();
  });

  it.each(["09:00", "08:00"])("menolak jam selesai %s yang tidak setelah mulai", async (endTime) => {
    const result = await actions.createWorkingHourAction({}, form({
      barberId: "barber", weekday: "6", startTime: "09:00", endTime,
    }));

    expect(result.error).toEqual(expect.any(String));
    expectNoDatabaseCalls();
  });

  it.each(["2026-10-10T02:00:00Z", "2026-10-10T01:00:00Z"])(
    "menolak time off dengan selesai %s yang tidak setelah mulai",
    async (endsAt) => {
      const result = await actions.createTimeOffAction({}, form({
        barberId: "barber", startsAt: "2026-10-10T02:00:00Z", endsAt, reason: "Istirahat",
      }));

      expect(result.error).toEqual(expect.any(String));
      expectNoDatabaseCalls();
    },
  );

  it.each(["startsAt", "endsAt"])("menolak tanggal time off %s yang tidak dikirim (null)", async (field) => {
    const data = form({
      barberId: "barber", startsAt: "2026-10-10T02:00:00Z",
      endsAt: "2026-10-10T03:00:00Z", reason: "Istirahat",
    });
    data.delete(field);

    expect((await actions.createTimeOffAction({}, data)).error).toEqual(expect.any(String));
    expectNoDatabaseCalls();
  });

  it("menolak walk-in tanpa tanggal mulai (null)", async () => {
    const result = await actions.walkInBookingAction({}, form({
      customerId: "customer", barberId: "barber", serviceId: "service",
    }));

    expect(result.error).toEqual(expect.any(String));
    expectNoDatabaseCalls();
  });

  it("menolak status booking yang tidak valid", async () => {
    const result = await actions.updateBookingStatusAction({}, form({ bookingId: "booking", status: "INVALID" }));

    expect(result.error).toEqual(expect.any(String));
    expectNoDatabaseCalls();
  });

  const editCases: ReadonlyArray<{ name: typeof actionNames[number]; values: Record<string, string> }> = [
    { name: "updateServiceAction", values: { name: "Potong rambut", durationMin: "30", price: "50000" } },
    { name: "updateBarberAction", values: { name: "Raka" } },
    { name: "updateWorkingHourAction", values: { barberId: "barber", weekday: "6", startTime: "09:00", endTime: "17:00" } },
    { name: "updateTimeOffAction", values: { barberId: "barber", startsAt: "2026-10-10T02:00:00Z", endsAt: "2026-10-10T03:00:00Z", reason: "Istirahat" } },
  ];

  it.each(editCases)("$name menolak ID kosong tanpa query atau write", async ({ name, values }) => {
    const result = await actions[name]({}, form({ ...values, id: " " }));

    expect(result.error).toEqual(expect.any(String));
    expectNoDatabaseCalls();
  });
});

describe("jadwal kerja admin", () => {
  it("menolak jadwal tumpang tindih di dalam transaksi tanpa membuat jadwal", async () => {
    db.workingHour.findMany.mockResolvedValue([{
      id: "existing", barberId: "barber", weekday: 6, startTime: "09:00", endTime: "11:00",
    }]);

    const result = await actions.createWorkingHourAction({}, form({
      barberId: "barber", weekday: "6", startTime: "10:00", endTime: "12:00",
    }));

    expect(result.error).toContain("tumpang tindih");
    expect(result.ok).not.toBe(true);
    expect(db.$transaction).toHaveBeenCalled();
    expect(db.$queryRaw).toHaveBeenCalled();
    expect(db.workingHour.findMany).toHaveBeenCalled();
    expect(db.workingHour.create).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("walk-in memakai validasi createBooking asli", () => {
  it("menolak slot yang sudah terisi tanpa membuat booking", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-09T01:00:00Z"));
    db.user.findUnique.mockResolvedValue({ id: "customer" });
    db.barber.findUnique.mockResolvedValue({ id: "barber" });
    db.service.findUnique.mockResolvedValue({ durationMin: 30 });
    db.workingHour.findMany.mockResolvedValue([{
      barberId: "barber", weekday: 6, startTime: "09:00", endTime: "17:00",
    }]);
    db.booking.findMany.mockResolvedValue([{
      startsAt: new Date("2026-10-10T02:00:00Z"),
      endsAt: new Date("2026-10-10T02:30:00Z"),
    }]);
    db.timeOff.findMany.mockResolvedValue([]);

    const result = await actions.walkInBookingAction({}, form({
      customerId: "customer", barberId: "barber", serviceId: "service",
      startsAt: "2026-10-10T02:00:00Z",
    }));

    expect(result.error).toBe("Slot sudah terisi");
    expect(result.ok).not.toBe(true);
    expect(db.user.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "customer", role: "CUSTOMER" },
    }));
    expect(db.barber.findUnique).toHaveBeenCalled();
    expect(db.service.findUnique).toHaveBeenCalled();
    expect(db.workingHour.findMany).toHaveBeenCalled();
    expect(db.booking.findMany).toHaveBeenCalled();
    expect(db.timeOff.findMany).toHaveBeenCalled();
    expect(db.booking.create).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
