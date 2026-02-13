"use server";

import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";

export async function getLeads() {
  return prisma.lead.findMany({ orderBy: { createdAt: "desc" } });
}

export async function createLead(data: {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  desiredType: string;
  desiredCapacity?: number;
  notes?: string;
  status: string;
  nextFollowUpAt?: string;
}) {
  const session = await requirePermission("leads:write");
  const lead = await prisma.lead.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      desiredType: data.desiredType as "OFFICE" | "FLEX" | "SUM",
      desiredCapacity: data.desiredCapacity,
      notes: data.notes,
      status: data.status as "NUEVO" | "SEGUIMIENTO" | "ESPERA" | "GANADO" | "PERDIDO",
      nextFollowUpAt: data.nextFollowUpAt ? new Date(data.nextFollowUpAt) : null,
    },
  });
  await createAuditLog({
    entity: "Lead",
    entityId: lead.id,
    action: "CREATE",
    actorId: session.user.id,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/leads");
  revalidatePath("/");
  return lead;
}

export async function updateLead(
  id: string,
  data: {
    name: string;
    email?: string;
    phone?: string;
    company?: string;
    desiredType: string;
    desiredCapacity?: number;
    notes?: string;
    status: string;
    nextFollowUpAt?: string;
  }
) {
  const session = await requirePermission("leads:write");
  const before = await prisma.lead.findUnique({ where: { id } });
  const lead = await prisma.lead.update({
    where: { id },
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      desiredType: data.desiredType as "OFFICE" | "FLEX" | "SUM",
      desiredCapacity: data.desiredCapacity,
      notes: data.notes,
      status: data.status as "NUEVO" | "SEGUIMIENTO" | "ESPERA" | "GANADO" | "PERDIDO",
      nextFollowUpAt: data.nextFollowUpAt ? new Date(data.nextFollowUpAt) : null,
    },
  });
  await createAuditLog({
    entity: "Lead",
    entityId: id,
    action: "UPDATE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
    after: data as unknown as Record<string, unknown>,
  });
  revalidatePath("/leads");
  revalidatePath("/");
  return lead;
}

export async function updateLeadStatus(id: string, status: string) {
  const session = await requirePermission("leads:write");
  const before = await prisma.lead.findUnique({ where: { id } });
  const lead = await prisma.lead.update({
    where: { id },
    data: { status: status as "NUEVO" | "SEGUIMIENTO" | "ESPERA" | "GANADO" | "PERDIDO" },
  });
  await createAuditLog({
    entity: "Lead",
    entityId: id,
    action: "UPDATE_STATUS",
    actorId: session.user.id,
    before: { status: before?.status } as Record<string, unknown>,
    after: { status } as Record<string, unknown>,
  });
  revalidatePath("/leads");
  revalidatePath("/");
  return lead;
}

export async function deleteLead(id: string) {
  const session = await requirePermission("leads:delete");
  const before = await prisma.lead.findUnique({ where: { id } });
  await prisma.lead.delete({ where: { id } });
  await createAuditLog({
    entity: "Lead",
    entityId: id,
    action: "DELETE",
    actorId: session.user.id,
    before: before as unknown as Record<string, unknown>,
  });
  revalidatePath("/leads");
  revalidatePath("/");
}

export async function getLeadMatches() {
  const now = new Date();
  const [availableOffices, leadsInWait] = await Promise.all([
    prisma.space.findMany({
      where: {
        type: "OFFICE",
        status: "ACTIVE",
        contracts: {
          none: {
            status: "ACTIVO",
            startDate: { lte: now },
            OR: [{ endDate: null }, { endDate: { gte: now } }],
          },
        },
      },
    }),
    prisma.lead.findMany({
      where: {
        status: { in: ["ESPERA", "SEGUIMIENTO", "NUEVO"] },
        desiredType: "OFFICE",
      },
    }),
  ]);

  return leadsInWait
    .map((lead) => {
      const matches = availableOffices.filter(
        (office) => !lead.desiredCapacity || office.capacity >= lead.desiredCapacity
      );
      return { lead, matches };
    })
    .filter((m) => m.matches.length > 0);
}
