"use server";

import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export async function getBookings(weekStart?: Date) {
  const start = weekStart ?? new Date();
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

  return prisma.booking.findMany({
    where: {
      startDateTime: { gte: start },
      endDateTime: { lte: end },
    },
    include: { coworker: true, space: true },
    orderBy: { startDateTime: "asc" },
  });
}

export async function getAllBookings() {
  return prisma.booking.findMany({
    include: { coworker: true, space: true },
    orderBy: { startDateTime: "desc" },
  });
}

export async function createBooking(data: {
  spaceId: string;
  coworkerId: string;
  startDateTime: string;
  endDateTime: string;
  status: string;
  notes?: string;
}) {
  const session = await requirePermission("bookings:write");

  const startDateTime = new Date(data.startDateTime);
  const endDateTime = new Date(data.endDateTime);

  if (startDateTime >= endDateTime) {
    throw new Error("La hora de fin debe ser posterior a la hora de inicio");
  }

  // Check for overlapping bookings
  const overlapping = await prisma.booking.findFirst({
    where: {
      spaceId: data.spaceId,
      status: { not: "CANCELADA" },
      startDateTime: { lt: endDateTime },
      endDateTime: { gt: startDateTime },
    },
  });

  if (overlapping) {
    throw new Error("Existe una reserva que se solapa con el horario seleccionado");
  }

  const booking = await prisma.booking.create({
    data: {
      spaceId: data.spaceId,
      coworkerId: data.coworkerId,
      startDateTime,
      endDateTime,
      status: data.status as "CONFIRMADA" | "SENADA" | "CANCELADA",
      notes: data.notes,
    },
  });

  await createAuditLog({
    entity: "Booking",
    entityId: booking.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/bookings");
  revalidatePath("/");
  return booking;
}

export async function updateBooking(
  id: string,
  data: {
    spaceId: string;
    coworkerId: string;
    startDateTime: string;
    endDateTime: string;
    status: string;
    notes?: string;
  }
) {
  const session = await requirePermission("bookings:write");

  const startDateTime = new Date(data.startDateTime);
  const endDateTime = new Date(data.endDateTime);

  if (startDateTime >= endDateTime) {
    throw new Error("La hora de fin debe ser posterior a la hora de inicio");
  }

  // Check for overlapping bookings (exclude current)
  const overlapping = await prisma.booking.findFirst({
    where: {
      spaceId: data.spaceId,
      id: { not: id },
      status: { not: "CANCELADA" },
      startDateTime: { lt: endDateTime },
      endDateTime: { gt: startDateTime },
    },
  });

  if (overlapping) {
    throw new Error("Existe una reserva que se solapa con el horario seleccionado");
  }

  const before = await prisma.booking.findUnique({ where: { id } });
  const booking = await prisma.booking.update({
    where: { id },
    data: {
      spaceId: data.spaceId,
      coworkerId: data.coworkerId,
      startDateTime,
      endDateTime,
      status: data.status as "CONFIRMADA" | "SENADA" | "CANCELADA",
      notes: data.notes,
    },
  });

  await createAuditLog({
    entity: "Booking",
    entityId: id,
    action: "UPDATE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/bookings");
  revalidatePath("/");
  return booking;
}

export async function updateBookingStatus(id: string, status: string) {
  const session = await requirePermission("bookings:write");
  const before = await prisma.booking.findUnique({ where: { id } });
  const booking = await prisma.booking.update({
    where: { id },
    data: { status: status as "CONFIRMADA" | "SENADA" | "CANCELADA" },
  });
  await createAuditLog({
    entity: "Booking",
    entityId: id,
    action: "UPDATE_STATUS",
    actorId: session.user.id,
    before: { status: before?.status } as Record<string, unknown>,
    after: { status } as Record<string, unknown>,
  });
  revalidatePath("/bookings");
  revalidatePath("/");
  return booking;
}

export async function deleteBooking(id: string) {
  const session = await requirePermission("bookings:delete");
  const before = await prisma.booking.findUnique({ where: { id } });
  await prisma.booking.delete({ where: { id } });
  await createAuditLog({
    entity: "Booking",
    entityId: id,
    action: "DELETE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
  });
  revalidatePath("/bookings");
  revalidatePath("/");
}
