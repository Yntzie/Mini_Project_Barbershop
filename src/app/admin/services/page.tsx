import { prisma } from "@/lib/prisma";
import AdminServicesClient from "./AdminServicesClient";

export const metadata = { title: "Kelola Layanan — Admin" };

export default async function AdminServicesPage() {
  const services = await prisma.service.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">Kelola Layanan</h1>
      <AdminServicesClient services={services} />
    </div>
  );
}

