"use server";

import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export async function getSpaces(type?: string) {
  const where = type ? { type: type as "OFFICE" | "FLEX" | "SUM" } : {};
  return prisma.space.findMany({ where, orderBy: { name: "asc" } });
}

export async function createSpace(data: {
  name: string;
  type: string;
  capacity: number;
  status: string;
  price?: number;
  notes?: string;
}) {
  const session = await requirePermission("spaces:write");
  const space = await prisma.space.create({
    data: {
      name: data.name,
      type: data.type as "OFFICE" | "FLEX" | "SUM",
      capacity: data.capacity,
      status: data.status as "ACTIVE" | "MAINTENANCE",
      price: data.price,
      notes: data.notes,
    },
  });
  await createAuditLog({
    entity: "Space",
    entityId: space.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/spaces");
  revalidatePath("/");
  return space;
}

export async function updateSpace(
  id: string,
  data: {
    name: string;
    type: string;
    capacity: number;
    status: string;
    price?: number;
    notes?: string;
  }
) {
  const session = await requirePermission("spaces:write");
  const before = await prisma.space.findUnique({ where: { id } });
  const space = await prisma.space.update({
    where: { id },
    data: {
      name: data.name,
      type: data.type as "OFFICE" | "FLEX" | "SUM",
      capacity: data.capacity,
      status: data.status as "ACTIVE" | "MAINTENANCE",
      price: data.price,
      notes: data.notes,
    },
  });
  await createAuditLog({
    entity: "Space",
    entityId: id,
    action: "UPDATE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/spaces");
  revalidatePath("/");
  return space;
}

export async function deleteSpace(id: string) {
  const session = await requirePermission("spaces:delete");
  const before = await prisma.space.findUnique({ where: { id } });
  await prisma.space.delete({ where: { id } });
  await createAuditLog({
    entity: "Space",
    entityId: id,
    action: "DELETE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
  });
  revalidatePath("/spaces");
  revalidatePath("/");
}
