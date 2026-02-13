import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { hash } from "bcryptjs";

const connectionString = process.env.DATABASE_URL!;
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // ─── Users ────────────────────────────────────────────
  const passwordHash = await hash("admin123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@mindset.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@mindset.com",
      passwordHash,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "recepcion@mindset.com" },
    update: {},
    create: {
      name: "Recepcion",
      email: "recepcion@mindset.com",
      passwordHash: await hash("recep123", 12),
      role: "RECEPCION",
    },
  });

  await prisma.user.upsert({
    where: { email: "contabilidad@mindset.com" },
    update: {},
    create: {
      name: "Contabilidad",
      email: "contabilidad@mindset.com",
      passwordHash: await hash("conta123", 12),
      role: "CONTABILIDAD",
    },
  });

  // ─── Spaces ───────────────────────────────────────────
  const office1 = await prisma.space.create({
    data: { name: "Oficina 101", type: "OFFICE", capacity: 1, price: 45000, status: "ACTIVE" },
  });
  const office2 = await prisma.space.create({
    data: { name: "Oficina 102", type: "OFFICE", capacity: 2, price: 75000, status: "ACTIVE" },
  });
  const office3 = await prisma.space.create({
    data: { name: "Oficina 103", type: "OFFICE", capacity: 4, price: 120000, status: "ACTIVE" },
  });
  const flex = await prisma.space.create({
    data: { name: "Flex Zone", type: "FLEX", capacity: 15, price: 8000, status: "ACTIVE" },
  });
  const sum = await prisma.space.create({
    data: { name: "Sala de Reuniones", type: "SUM", capacity: 12, price: 5000, status: "ACTIVE", notes: "Proyector + pizarra" },
  });

  // ─── Coworkers ────────────────────────────────────────
  const cw1 = await prisma.coworker.create({
    data: { name: "Maria Garcia", email: "maria@startup.com", phone: "+54 11 5555-0001", company: "TechStart", status: "ACTIVO" },
  });
  const cw2 = await prisma.coworker.create({
    data: { name: "Juan Perez", email: "juan@freelance.com", phone: "+54 11 5555-0002", company: "Freelance", status: "ACTIVO" },
  });
  const cw3 = await prisma.coworker.create({
    data: { name: "Ana Lopez", email: "ana@designco.com", phone: "+54 11 5555-0003", company: "DesignCo", status: "ACTIVO" },
  });
  const cw4 = await prisma.coworker.create({
    data: { name: "Carlos Ruiz", email: "carlos@devshop.com", phone: "+54 11 5555-0004", company: "DevShop", status: "MOROSO" },
  });
  const cw5 = await prisma.coworker.create({
    data: { name: "Laura Martinez", email: "laura@legal.com", phone: "+54 11 5555-0005", company: "LegalTech", status: "ACTIVO" },
  });

  // ─── Contracts ────────────────────────────────────────
  const now = new Date();
  const in7days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const in30days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const threeMonthsAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  await prisma.contract.create({
    data: {
      spaceId: office1.id,
      coworkerId: cw1.id,
      startDate: threeMonthsAgo,
      endDate: in7days, // About to expire!
      monthlyAmount: 45000,
      status: "ACTIVO",
    },
  });

  await prisma.contract.create({
    data: {
      spaceId: office2.id,
      coworkerId: cw3.id,
      startDate: threeMonthsAgo,
      endDate: in30days,
      monthlyAmount: 75000,
      status: "ACTIVO",
    },
  });

  // ─── Bookings (SUM) ──────────────────────────────────
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const tomorrow12 = new Date(tomorrow);
  tomorrow12.setHours(12, 0, 0, 0);

  const tomorrow14 = new Date(tomorrow);
  tomorrow14.setHours(14, 0, 0, 0);

  const tomorrow16 = new Date(tomorrow);
  tomorrow16.setHours(16, 0, 0, 0);

  await prisma.booking.create({
    data: {
      spaceId: sum.id,
      coworkerId: cw1.id,
      startDateTime: tomorrow,
      endDateTime: tomorrow12,
      status: "CONFIRMADA",
      notes: "Reunion de equipo",
    },
  });

  await prisma.booking.create({
    data: {
      spaceId: sum.id,
      coworkerId: cw2.id,
      startDateTime: tomorrow12,
      endDateTime: tomorrow14,
      status: "SENADA",
      notes: "Presentacion cliente",
    },
  });

  await prisma.booking.create({
    data: {
      spaceId: sum.id,
      coworkerId: cw5.id,
      startDateTime: tomorrow14,
      endDateTime: tomorrow16,
      status: "CONFIRMADA",
      notes: "Workshop legal",
    },
  });

  // ─── CheckIns (Flex) ─────────────────────────────────
  const todayMorning = new Date(now);
  todayMorning.setHours(9, 0, 0, 0);

  await prisma.checkIn.create({
    data: { spaceId: flex.id, coworkerId: cw2.id, checkInAt: todayMorning },
  });
  await prisma.checkIn.create({
    data: { spaceId: flex.id, coworkerId: cw4.id, checkInAt: todayMorning },
  });

  // ─── Leads ────────────────────────────────────────────
  await prisma.lead.create({
    data: {
      name: "Pedro Gonzalez",
      email: "pedro@newco.com",
      phone: "+54 11 5555-1001",
      company: "NewCo",
      desiredType: "OFFICE",
      desiredCapacity: 1,
      status: "ESPERA",
      notes: "Busca oficina individual, presupuesto hasta 50k",
      nextFollowUpAt: in7days,
    },
  });

  await prisma.lead.create({
    data: {
      name: "Sofia Torres",
      email: "sofia@creative.com",
      phone: "+54 11 5555-1002",
      company: "Creative Agency",
      desiredType: "OFFICE",
      desiredCapacity: 4,
      status: "SEGUIMIENTO",
      notes: "Equipo de 4 personas, necesitan privacidad",
      nextFollowUpAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.lead.create({
    data: {
      name: "Diego Fernandez",
      email: "diego@solo.com",
      company: "Solo Dev",
      desiredType: "FLEX",
      status: "NUEVO",
      notes: "Freelancer, busca puesto flex 3 dias/semana",
    },
  });

  await prisma.lead.create({
    data: {
      name: "Valentina Rios",
      email: "vale@events.com",
      company: "EventsPro",
      desiredType: "SUM",
      status: "GANADO",
      notes: "Necesita SUM para workshops mensuales",
    },
  });

  await prisma.lead.create({
    data: {
      name: "Martin Acosta",
      email: "martin@old.com",
      company: "OldCorp",
      desiredType: "OFFICE",
      desiredCapacity: 2,
      status: "PERDIDO",
      notes: "Eligio otro coworking por precio",
    },
  });

  // ─── Suppliers ────────────────────────────────────────
  const sup1 = await prisma.supplier.create({
    data: { name: "Papelera Central", contact: "Roberto", phone: "+54 11 4444-0001", email: "ventas@papelera.com" },
  });
  const sup2 = await prisma.supplier.create({
    data: { name: "Cafe Premium", contact: "Lucia", phone: "+54 11 4444-0002", email: "pedidos@cafepremium.com" },
  });

  // ─── Items ────────────────────────────────────────────
  const item1 = await prisma.item.create({
    data: { name: "Resma A4", unit: "resma", stockMinimo: 5, notes: "75gr" },
  });
  const item2 = await prisma.item.create({
    data: { name: "Cafe en grano", unit: "kg", stockMinimo: 3, notes: "Blend premium" },
  });
  const item3 = await prisma.item.create({
    data: { name: "Agua bidon 20L", unit: "bidon", stockMinimo: 2 },
  });
  const item4 = await prisma.item.create({
    data: { name: "Marcadores pizarra", unit: "caja", stockMinimo: 2 },
  });
  const item5 = await prisma.item.create({
    data: { name: "Papel higienico", unit: "pack", stockMinimo: 4 },
  });

  // ─── Inventory Movements ─────────────────────────────
  await prisma.inventoryMovement.create({
    data: { itemId: item1.id, type: "IN", quantity: 10, costPerUnit: 3500, supplierId: sup1.id, createdById: admin.id },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item1.id, type: "OUT", quantity: 7, createdById: admin.id, notes: "Uso mensual" },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item2.id, type: "IN", quantity: 5, costPerUnit: 8000, supplierId: sup2.id, createdById: admin.id },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item2.id, type: "OUT", quantity: 3, createdById: admin.id },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item3.id, type: "IN", quantity: 4, costPerUnit: 2500, supplierId: sup1.id, createdById: admin.id },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item3.id, type: "OUT", quantity: 3, createdById: admin.id },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item4.id, type: "IN", quantity: 3, costPerUnit: 1500, supplierId: sup1.id, createdById: admin.id },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item5.id, type: "IN", quantity: 6, costPerUnit: 2000, supplierId: sup1.id, createdById: admin.id },
  });
  await prisma.inventoryMovement.create({
    data: { itemId: item5.id, type: "OUT", quantity: 4, createdById: admin.id },
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
