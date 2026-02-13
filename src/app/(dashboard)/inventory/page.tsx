import { getItems, getSuppliers, getMovements } from "@/lib/actions/inventory";
import { InventoryClient } from "./inventory-client";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const [items, suppliers, movements] = await Promise.all([
    getItems(),
    getSuppliers(),
    getMovements(),
  ]);

  return (
    <InventoryClient
      items={items}
      suppliers={suppliers}
      movements={movements}
    />
  );
}
