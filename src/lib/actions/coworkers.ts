"use server";

import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export async function getCoworkers(search?: string) {
  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
          { company: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};
  return prisma.coworker.findMany({ where, orderBy: { name: "asc" } });
}

export async function getCoworkerDetail(id: string) {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  return prisma.coworker.findUnique({
    where: { id },
    include: {
      contracts: { include: { space: true }, orderBy: { startDate: "desc" } },
      bookings: { include: { space: true }, orderBy: { startDateTime: "desc" }, take: 20 },
      checkIns: { include: { space: true }, orderBy: { checkInAt: "desc" }, take: 20 },
    },
  });
}

export async function createCoworker(data: {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  notes?: string;
  status: string;
}) {
  const session = await requirePermission("coworkers:write");
  const coworker = await prisma.coworker.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      notes: data.notes,
      status: data.status as "ACTIVO" | "INACTIVO" | "MOROSO",
    },
  });
  await createAuditLog({
    entity: "Coworker",
    entityId: coworker.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/coworkers");
  return coworker;
}

export async function updateCoworker(
  id: string,
  data: {
    name: string;
    email: string;
    phone?: string;
    company?: string;
    notes?: string;
    status: string;
  }
) {
  const session = await requirePermission("coworkers:write");
  const before = await prisma.coworker.findUnique({ where: { id } });
  const coworker = await prisma.coworker.update({
    where: { id },
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      notes: data.notes,
      status: data.status as "ACTIVO" | "INACTIVO" | "MOROSO",
    },
  });
  await createAuditLog({
    entity: "Coworker",
    entityId: id,
    action: "UPDATE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/coworkers");
  return coworker;
}

export async function deleteCoworker(id: string) {
  const session = await requirePermission("coworkers:delete");
  const before = await prisma.coworker.findUnique({ where: { id } });
  await prisma.coworker.delete({ where: { id } });
  await createAuditLog({
    entity: "Coworker",
    entityId: id,
    action: "DELETE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
  });
  revalidatePath("/coworkers");
}
