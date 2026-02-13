"use server";

import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export async function createCheckIn(data: { spaceId: string; coworkerId: string }) {
  const session = await requirePermission("checkins:write");

  const checkIn = await prisma.checkIn.create({
    data: {
      spaceId: data.spaceId,
      coworkerId: data.coworkerId,
    },
  });

  await createAuditLog({
    entity: "CheckIn",
    entityId: checkIn.id,
    action: "CHECK_IN",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/");
  return checkIn;
}

export async function doCheckOut(checkInId: string) {
  const session = await requirePermission("checkins:write");

  const checkIn = await prisma.checkIn.update({
    where: { id: checkInId },
    data: { checkOutAt: new Date() },
  });

  await createAuditLog({
    entity: "CheckIn",
    entityId: checkInId,
    action: "CHECK_OUT",
    actorId: session.user.id,
    after: { checkOutAt: checkIn.checkOutAt } as unknown as Record<string, unknown>,
  });
  revalidatePath("/");
  return checkIn;
}

export async function getActiveCheckIns() {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  return prisma.checkIn.findMany({
    where: {
      checkInAt: { gte: todayStart },
      checkOutAt: null,
    },
    include: { coworker: true, space: true },
    orderBy: { checkInAt: "desc" },
  });
}
