import { prisma } from "@/lib/prisma";

export async function getDashboardData() {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);
  const in14days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const [
    offices,
    flexSpaces,
    sumSpaces,
    activeContracts,
    expiringContracts,
    todayCheckIns,
    upcomingBookings,
    allNonCancelledBookings,
    leadsInWait,
    itemsWithMovements,
  ] = await Promise.all([
    // All offices
    prisma.space.findMany({
      where: { type: "OFFICE" },
      include: {
        contracts: {
          where: {
            status: "ACTIVO",
            startDate: { lte: now },
            OR: [{ endDate: null }, { endDate: { gte: now } }],
          },
          include: { coworker: true },
        },
      },
    }),
    // Flex spaces
    prisma.space.findMany({ where: { type: "FLEX" } }),
    // SUM spaces
    prisma.space.findMany({ where: { type: "SUM" } }),
    // Active contracts count
    prisma.contract.count({
      where: {
        status: "ACTIVO",
        startDate: { lte: now },
        OR: [{ endDate: null }, { endDate: { gte: now } }],
      },
    }),
    // Expiring contracts (within 14 days)
    prisma.contract.findMany({
      where: {
        status: "ACTIVO",
        endDate: { gte: now, lte: in14days },
      },
      include: { space: true, coworker: true },
    }),
    // Today's active check-ins (no checkout)
    prisma.checkIn.findMany({
      where: {
        checkInAt: { gte: todayStart, lte: todayEnd },
        checkOutAt: null,
      },
      include: { coworker: true, space: true },
    }),
    // Upcoming bookings (next 3)
    prisma.booking.findMany({
      where: {
        startDateTime: { gte: now },
        status: { not: "CANCELADA" },
      },
      orderBy: { startDateTime: "asc" },
      take: 3,
      include: { coworker: true, space: true },
    }),
    // All non-cancelled bookings for overlap check
    prisma.booking.findMany({
      where: {
        status: { not: "CANCELADA" },
        endDateTime: { gte: now },
      },
      orderBy: { startDateTime: "asc" },
    }),
    // Leads in ESPERA
    prisma.lead.findMany({
      where: { status: "ESPERA" },
    }),
    // Items with movements for stock calculation
    prisma.item.findMany({
      include: {
        movements: {
          select: { type: true, quantity: true },
        },
      },
    }),
  ]);

  // Calculate office occupancy
  const officeData = offices.map((office) => {
    const hasActiveContract = office.contracts.length > 0;
    const expiringContract = office.contracts.find(
      (c) => c.endDate && c.endDate <= in14days
    );
    return {
      ...office,
      occupied: hasActiveContract,
      expiringSoon: !!expiringContract,
      currentCoworker: hasActiveContract ? office.contracts[0].coworker : null,
    };
  });

  const totalOffices = officeData.length;
  const occupiedOffices = officeData.filter((o) => o.occupied).length;
  const officeOccupancy = totalOffices > 0 ? Math.round((occupiedOffices / totalOffices) * 100) : 0;

  // Calculate flex occupancy
  const totalFlexCapacity = flexSpaces.reduce((sum, s) => sum + s.capacity, 0);
  const activeFlexCheckIns = todayCheckIns.filter((ci) =>
    flexSpaces.some((f) => f.id === ci.spaceId)
  ).length;
  const flexAvailable = Math.max(0, totalFlexCapacity - activeFlexCheckIns);

  // Detect SUM overlaps
  const sumOverlaps: { a: string; b: string }[] = [];
  for (let i = 0; i < allNonCancelledBookings.length; i++) {
    for (let j = i + 1; j < allNonCancelledBookings.length; j++) {
      const a = allNonCancelledBookings[i];
      const b = allNonCancelledBookings[j];
      if (a.spaceId === b.spaceId) {
        if (a.startDateTime < b.endDateTime && b.startDateTime < a.endDateTime) {
          sumOverlaps.push({ a: a.id, b: b.id });
        }
      }
    }
  }

  // Lead matching: find leads waiting for offices that are now available
  const availableOffices = officeData.filter((o) => !o.occupied && o.status === "ACTIVE");
  const matchingLeads = leadsInWait.filter((lead) => {
    if (lead.desiredType !== "OFFICE") return false;
    return availableOffices.some(
      (office) =>
        !lead.desiredCapacity || office.capacity >= lead.desiredCapacity
    );
  });

  // Calculate stock levels
  const stockAlerts = itemsWithMovements
    .map((item) => {
      const stockIn = item.movements
        .filter((m) => m.type === "IN")
        .reduce((sum, m) => sum + m.quantity, 0);
      const stockOut = item.movements
        .filter((m) => m.type === "OUT")
        .reduce((sum, m) => sum + m.quantity, 0);
      const currentStock = stockIn - stockOut;
      return {
        id: item.id,
        name: item.name,
        unit: item.unit,
        currentStock,
        stockMinimo: item.stockMinimo,
        isLow: currentStock <= item.stockMinimo,
      };
    })
    .filter((item) => item.isLow);

  return {
    offices: officeData,
    officeOccupancy,
    totalOffices,
    occupiedOffices,
    flexSpaces,
    totalFlexCapacity,
    activeFlexCheckIns,
    flexAvailable,
    todayCheckIns,
    sumSpaces,
    upcomingBookings,
    sumOverlaps,
    expiringContracts,
    matchingLeads,
    stockAlerts,
  };
}
