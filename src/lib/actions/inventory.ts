"use server";

import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export async function getItems() {
  const items = await prisma.item.findMany({
    include: {
      movements: { select: { type: true, quantity: true } },
    },
    orderBy: { name: "asc" },
  });

  return items.map((item) => {
    const stockIn = item.movements.filter((m) => m.type === "IN").reduce((s, m) => s + m.quantity, 0);
    const stockOut = item.movements.filter((m) => m.type === "OUT").reduce((s, m) => s + m.quantity, 0);
    return {
      ...item,
      currentStock: stockIn - stockOut,
      movements: undefined,
    };
  });
}

export async function createItem(data: {
  name: string;
  unit: string;
  stockMinimo: number;
  notes?: string;
}) {
  const session = await requirePermission("inventory:write");
  const item = await prisma.item.create({ data });
  await createAuditLog({
    entity: "Item",
    entityId: item.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/inventory");
  revalidatePath("/");
  return item;
}

export async function updateItem(
  id: string,
  data: { name: string; unit: string; stockMinimo: number; notes?: string }
) {
  const session = await requirePermission("inventory:write");
  const before = await prisma.item.findUnique({ where: { id } });
  const item = await prisma.item.update({ where: { id }, data });
  await createAuditLog({
    entity: "Item",
    entityId: id,
    action: "UPDATE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/inventory");
  revalidatePath("/");
  return item;
}

export async function deleteItem(id: string) {
  const session = await requirePermission("inventory:delete");
  const before = await prisma.item.findUnique({ where: { id } });
  await prisma.item.delete({ where: { id } });
  await createAuditLog({
    entity: "Item",
    entityId: id,
    action: "DELETE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
  });
  revalidatePath("/inventory");
  revalidatePath("/");
}

export async function getSuppliers() {
  return prisma.supplier.findMany({ orderBy: { name: "asc" } });
}

export async function createSupplier(data: {
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  notes?: string;
}) {
  const session = await requirePermission("inventory:write");
  const supplier = await prisma.supplier.create({ data });
  await createAuditLog({
    entity: "Supplier",
    entityId: supplier.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/inventory");
  return supplier;
}

export async function updateSupplier(
  id: string,
  data: { name: string; contact?: string; phone?: string; email?: string; notes?: string }
) {
  const session = await requirePermission("inventory:write");
  const before = await prisma.supplier.findUnique({ where: { id } });
  const supplier = await prisma.supplier.update({ where: { id }, data });
  await createAuditLog({
    entity: "Supplier",
    entityId: id,
    action: "UPDATE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/inventory");
  return supplier;
}

export async function deleteSupplier(id: string) {
  const session = await requirePermission("inventory:delete");
  const before = await prisma.supplier.findUnique({ where: { id } });
  await prisma.supplier.delete({ where: { id } });
  await createAuditLog({
    entity: "Supplier",
    entityId: id,
    action: "DELETE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
  });
  revalidatePath("/inventory");
}

export async function getMovements(filters?: { itemId?: string; supplierId?: string; from?: string; to?: string }) {
  const where: Record<string, unknown> = {};
  if (filters?.itemId) where.itemId = filters.itemId;
  if (filters?.supplierId) where.supplierId = filters.supplierId;
  if (filters?.from || filters?.to) {
    where.createdAt = {};
    if (filters.from) (where.createdAt as Record<string, unknown>).gte = new Date(filters.from);
    if (filters.to) (where.createdAt as Record<string, unknown>).lte = new Date(filters.to);
  }

  return prisma.inventoryMovement.findMany({
    where,
    include: { item: true, supplier: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createMovement(data: {
  itemId: string;
  type: string;
  quantity: number;
  costPerUnit?: number;
  supplierId?: string;
  notes?: string;
}) {
  const session = await requirePermission("inventory:write");
  const movement = await prisma.inventoryMovement.create({
    data: {
      itemId: data.itemId,
      type: data.type as "IN" | "OUT",
      quantity: data.quantity,
      costPerUnit: data.costPerUnit,
      supplierId: data.supplierId || null,
      notes: data.notes,
      createdById: session.user.id,
    },
  });
  await createAuditLog({
    entity: "InventoryMovement",
    entityId: movement.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/inventory");
  revalidatePath("/");
  return movement;
}
