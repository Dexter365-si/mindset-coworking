/**
 * Business Rules Tests
 * 
 * These tests validate core business logic:
 * 1. SUM booking overlap detection
 * 2. Office occupation calculation
 * 3. Flex availability calculation
 * 4. Stock level calculation
 * 
 * Run with: npx tsx src/lib/__tests__/business-rules.test.ts
 */

// ─── SUM Overlap Detection ─────────────────────────────

interface Booking {
  id: string;
  spaceId: string;
  startDateTime: Date;
  endDateTime: Date;
  status: string;
}

function detectOverlaps(bookings: Booking[]): { a: string; b: string }[] {
  const overlaps: { a: string; b: string }[] = [];
  const nonCancelled = bookings.filter((b) => b.status !== "CANCELADA");

  for (let i = 0; i < nonCancelled.length; i++) {
    for (let j = i + 1; j < nonCancelled.length; j++) {
      const a = nonCancelled[i];
      const b = nonCancelled[j];
      if (a.spaceId === b.spaceId) {
        if (a.startDateTime < b.endDateTime && b.startDateTime < a.endDateTime) {
          overlaps.push({ a: a.id, b: b.id });
        }
      }
    }
  }
  return overlaps;
}

function hasOverlap(
  existing: Booking[],
  newStart: Date,
  newEnd: Date,
  spaceId: string,
  excludeId?: string
): boolean {
  return existing.some(
    (b) =>
      b.spaceId === spaceId &&
      b.status !== "CANCELADA" &&
      b.id !== excludeId &&
      b.startDateTime < newEnd &&
      newStart < b.endDateTime
  );
}

// ─── Office Occupation ──────────────────────────────────

interface Contract {
  spaceId: string;
  startDate: Date;
  endDate: Date | null;
  status: string;
}

function isOfficeOccupied(contracts: Contract[], spaceId: string, today: Date): boolean {
  return contracts.some(
    (c) =>
      c.spaceId === spaceId &&
      c.status === "ACTIVO" &&
      c.startDate <= today &&
      (c.endDate === null || c.endDate >= today)
  );
}

function isContractExpiringSoon(contract: Contract, today: Date, daysThreshold: number): boolean {
  if (!contract.endDate || contract.status !== "ACTIVO") return false;
  const threshold = new Date(today.getTime() + daysThreshold * 24 * 60 * 60 * 1000);
  return contract.endDate >= today && contract.endDate <= threshold;
}

// ─── Flex Availability ──────────────────────────────────

function calculateFlexAvailability(capacity: number, activeCheckIns: number): number {
  return Math.max(0, capacity - activeCheckIns);
}

// ─── Stock Calculation ──────────────────────────────────

interface Movement {
  type: "IN" | "OUT";
  quantity: number;
}

function calculateStock(movements: Movement[]): number {
  return movements.reduce((stock, m) => {
    return m.type === "IN" ? stock + m.quantity : stock - m.quantity;
  }, 0);
}

function isStockLow(currentStock: number, minStock: number): boolean {
  return currentStock <= minStock;
}

// ─── Test Runner ────────────────────────────────────────

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

console.log("\n=== SUM Overlap Detection Tests ===\n");

// Test 1: No overlap - sequential bookings
{
  const bookings: Booking[] = [
    { id: "1", spaceId: "sum1", startDateTime: new Date("2026-02-14T10:00"), endDateTime: new Date("2026-02-14T12:00"), status: "CONFIRMADA" },
    { id: "2", spaceId: "sum1", startDateTime: new Date("2026-02-14T12:00"), endDateTime: new Date("2026-02-14T14:00"), status: "CONFIRMADA" },
  ];
  const overlaps = detectOverlaps(bookings);
  assert(overlaps.length === 0, "Sequential bookings should not overlap");
}

// Test 2: Overlap detected
{
  const bookings: Booking[] = [
    { id: "1", spaceId: "sum1", startDateTime: new Date("2026-02-14T10:00"), endDateTime: new Date("2026-02-14T12:00"), status: "CONFIRMADA" },
    { id: "2", spaceId: "sum1", startDateTime: new Date("2026-02-14T11:00"), endDateTime: new Date("2026-02-14T13:00"), status: "SENADA" },
  ];
  const overlaps = detectOverlaps(bookings);
  assert(overlaps.length === 1, "Overlapping bookings should be detected");
  assert(overlaps[0].a === "1" && overlaps[0].b === "2", "Correct booking IDs in overlap");
}

// Test 3: Cancelled booking should not cause overlap
{
  const bookings: Booking[] = [
    { id: "1", spaceId: "sum1", startDateTime: new Date("2026-02-14T10:00"), endDateTime: new Date("2026-02-14T12:00"), status: "CONFIRMADA" },
    { id: "2", spaceId: "sum1", startDateTime: new Date("2026-02-14T11:00"), endDateTime: new Date("2026-02-14T13:00"), status: "CANCELADA" },
  ];
  const overlaps = detectOverlaps(bookings);
  assert(overlaps.length === 0, "Cancelled bookings should not cause overlaps");
}

// Test 4: Different spaces should not overlap
{
  const bookings: Booking[] = [
    { id: "1", spaceId: "sum1", startDateTime: new Date("2026-02-14T10:00"), endDateTime: new Date("2026-02-14T12:00"), status: "CONFIRMADA" },
    { id: "2", spaceId: "sum2", startDateTime: new Date("2026-02-14T10:00"), endDateTime: new Date("2026-02-14T12:00"), status: "CONFIRMADA" },
  ];
  const overlaps = detectOverlaps(bookings);
  assert(overlaps.length === 0, "Different spaces should not overlap");
}

// Test 5: hasOverlap function for new booking validation
{
  const existing: Booking[] = [
    { id: "1", spaceId: "sum1", startDateTime: new Date("2026-02-14T10:00"), endDateTime: new Date("2026-02-14T12:00"), status: "CONFIRMADA" },
  ];
  assert(
    hasOverlap(existing, new Date("2026-02-14T11:00"), new Date("2026-02-14T13:00"), "sum1"),
    "New booking overlapping existing should be detected"
  );
  assert(
    !hasOverlap(existing, new Date("2026-02-14T12:00"), new Date("2026-02-14T14:00"), "sum1"),
    "New booking starting at end of existing should not overlap"
  );
  assert(
    !hasOverlap(existing, new Date("2026-02-14T11:00"), new Date("2026-02-14T13:00"), "sum1", "1"),
    "Excluding own ID should not detect overlap"
  );
}

console.log("\n=== Office Occupation Tests ===\n");

// Test 6: Office with active contract is occupied
{
  const today = new Date("2026-02-13");
  const contracts: Contract[] = [
    { spaceId: "off1", startDate: new Date("2026-01-01"), endDate: new Date("2026-03-31"), status: "ACTIVO" },
  ];
  assert(isOfficeOccupied(contracts, "off1", today), "Office with active contract should be occupied");
}

// Test 7: Office with expired contract is not occupied
{
  const today = new Date("2026-02-13");
  const contracts: Contract[] = [
    { spaceId: "off1", startDate: new Date("2025-01-01"), endDate: new Date("2025-12-31"), status: "ACTIVO" },
  ];
  assert(!isOfficeOccupied(contracts, "off1", today), "Office with expired contract should not be occupied");
}

// Test 8: Office with cancelled contract is not occupied
{
  const today = new Date("2026-02-13");
  const contracts: Contract[] = [
    { spaceId: "off1", startDate: new Date("2026-01-01"), endDate: new Date("2026-12-31"), status: "CANCELADO" },
  ];
  assert(!isOfficeOccupied(contracts, "off1", today), "Office with cancelled contract should not be occupied");
}

// Test 9: Office with null endDate (indefinite) is occupied
{
  const today = new Date("2026-02-13");
  const contracts: Contract[] = [
    { spaceId: "off1", startDate: new Date("2026-01-01"), endDate: null, status: "ACTIVO" },
  ];
  assert(isOfficeOccupied(contracts, "off1", today), "Office with indefinite contract should be occupied");
}

// Test 10: Contract expiring soon detection
{
  const today = new Date("2026-02-13");
  const contract: Contract = {
    spaceId: "off1",
    startDate: new Date("2025-12-01"),
    endDate: new Date("2026-02-20"),
    status: "ACTIVO",
  };
  assert(isContractExpiringSoon(contract, today, 14), "Contract ending in 7 days should be flagged as expiring soon");

  const farContract: Contract = {
    spaceId: "off1",
    startDate: new Date("2025-12-01"),
    endDate: new Date("2026-06-30"),
    status: "ACTIVO",
  };
  assert(!isContractExpiringSoon(farContract, today, 14), "Contract ending in 4+ months should not be flagged");
}

console.log("\n=== Flex Availability Tests ===\n");

// Test 11: Flex availability calculation
{
  assert(calculateFlexAvailability(15, 5) === 10, "15 capacity - 5 checkins = 10 available");
  assert(calculateFlexAvailability(15, 15) === 0, "Full capacity should show 0 available");
  assert(calculateFlexAvailability(15, 20) === 0, "Over capacity should still show 0 (not negative)");
  assert(calculateFlexAvailability(15, 0) === 15, "No checkins should show full capacity");
}

console.log("\n=== Stock Calculation Tests ===\n");

// Test 12: Stock calculation
{
  const movements: Movement[] = [
    { type: "IN", quantity: 10 },
    { type: "OUT", quantity: 3 },
    { type: "IN", quantity: 5 },
    { type: "OUT", quantity: 7 },
  ];
  assert(calculateStock(movements) === 5, "10 - 3 + 5 - 7 = 5 stock");
}

// Test 13: Stock low alert
{
  assert(isStockLow(3, 5), "Stock 3 with min 5 should be low");
  assert(isStockLow(5, 5), "Stock equal to min should be low");
  assert(!isStockLow(6, 5), "Stock 6 with min 5 should not be low");
}

// ─── Results ────────────────────────────────────────────

console.log(`\n${"=".repeat(40)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log(`${"=".repeat(40)}\n`);

if (failed > 0) {
  process.exit(1);
}
