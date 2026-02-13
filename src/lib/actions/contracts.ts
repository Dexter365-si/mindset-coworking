"use server";

import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export async function getContracts() {
  return prisma.contract.findMany({
    include: { space: true, coworker: true },
    orderBy: { startDate: "desc" },
  });
}

export async function createContract(data: {
  spaceId: string;
  coworkerId: string;
  startDate: string;
  endDate?: string;
  monthlyAmount: number;
  notes?: string;
}) {
  const session = await requirePermission("contracts:write");

  // Validate: no active contract on same office overlapping
  const startDate = new Date(data.startDate);
  const endDate = data.endDate ? new Date(data.endDate) : null;

  const overlapping = await prisma.contract.findFirst({
    where: {
      spaceId: data.spaceId,
      status: "ACTIVO",
      startDate: { lte: endDate ?? new Date("2099-12-31") },
      OR: [{ endDate: null }, { endDate: { gte: startDate } }],
    },
  });

  if (overlapping) {
    throw new Error("Ya existe un contrato activo en este espacio para el periodo indicado");
  }

  const contract = await prisma.contract.create({
    data: {
      spaceId: data.spaceId,
      coworkerId: data.coworkerId,
      startDate,
      endDate,
      monthlyAmount: data.monthlyAmount,
      notes: data.notes,
      status: "ACTIVO",
    },
  });

  await createAuditLog({
    entity: "Contract",
    entityId: contract.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/contracts");
  revalidatePath("/");
  return contract;
}

export async function updateContractStatus(id: string, status: string) {
  const session = await requirePermission("contracts:write");
  const before = await prisma.contract.findUnique({ where: { id } });
  const contract = await prisma.contract.update({
    where: { id },
    data: { status: status as "ACTIVO" | "FINALIZADO" | "CANCELADO" },
  });
  await createAuditLog({
    entity: "Contract",
    entityId: id,
    action: "UPDATE_STATUS",
    actorId: session.user.id,
    before: { status: before?.status } as Record<string, unknown>,
    after: { status } as Record<string, unknown>,
  });
  revalidatePath("/contracts");
  revalidatePath("/");
  return contract;
}

export async function deleteContract(id: string) {
  const session = await requirePermission("contracts:delete");
  const before = await prisma.contract.findUnique({ where: { id } });
  await prisma.contract.delete({ where: { id } });
  await createAuditLog({
    entity: "Contract",
    entityId: id,
    action: "DELETE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
  });
  revalidatePath("/contracts");
  revalidatePath("/");
}
