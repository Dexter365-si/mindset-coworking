"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowDownCircle,
  ArrowUpCircle,
  Package,
  Truck,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DataTable } from "@/components/ui/table";
import {
  getItems,
  createItem,
  updateItem,
  deleteItem,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getMovements,
  createMovement,
} from "@/lib/actions/inventory";

type Item = {
  id: string;
  name: string;
  unit: string;
  stockMinimo: number;
  notes?: string | null;
  currentStock: number;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type Supplier = {
  id: string;
  name: string;
  contact?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
};

type Movement = {
  id: string;
  itemId: string;
  type: "IN" | "OUT";
  quantity: number;
  costPerUnit?: number | null;
  supplierId?: string | null;
  notes?: string | null;
  createdAt: Date | string;
  item: { id: string; name: string };
  supplier?: { id: string; name: string } | null;
};

type TabType = "items" | "movimientos" | "proveedores";

interface InventoryClientProps {
  items: Item[];
  suppliers: Supplier[];
  movements: Movement[];
}

export function InventoryClient({
  items: initialItems,
  suppliers: initialSuppliers,
  movements: initialMovements,
}: InventoryClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabType>("items");
  const [items, setItems] = useState<Item[]>(initialItems);
  const [suppliers, setSuppliers] = useState<Supplier[]>(initialSuppliers);
  const [movements, setMovements] = useState<Movement[]>(initialMovements);

  // Filter state for movements
  const [filterItemId, setFilterItemId] = useState("");
  const [filterSupplierId, setFilterSupplierId] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const filteredMovements = movements.filter((m) => {
    if (filterItemId && m.itemId !== filterItemId) return false;
    if (filterSupplierId && m.supplierId !== filterSupplierId) return false;
    const createdAt = typeof m.createdAt === "string" ? new Date(m.createdAt) : m.createdAt;
    if (filterFrom && createdAt < new Date(filterFrom)) return false;
    if (filterTo) {
      const toDate = new Date(filterTo);
      toDate.setHours(23, 59, 59, 999);
      if (createdAt > toDate) return false;
    }
    return true;
  });

  const refreshData = async () => {
    const [newItems, newSuppliers, newMovements] = await Promise.all([
      getItems(),
      getSuppliers(),
      getMovements(),
    ]);
    setItems(newItems);
    setSuppliers(newSuppliers);
    setMovements(newMovements);
    router.refresh();
  };

  useEffect(() => {
    setItems(initialItems);
    setSuppliers(initialSuppliers);
    setMovements(initialMovements);
  }, [initialItems, initialSuppliers, initialMovements]);

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: "items", label: "Items", icon: <Package className="w-4 h-4" /> },
    { id: "movimientos", label: "Movimientos", icon: <ArrowUpCircle className="w-4 h-4" /> },
    { id: "proveedores", label: "Proveedores", icon: <Truck className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
      </div>

      <Card>
        <div className="space-y-4">
          <div className="flex gap-2 border-b border-gray-100 pb-3">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  tab === t.id
                    ? "bg-indigo-100 text-indigo-700"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {tab === "items" && (
            <ItemsTab
              items={items}
              suppliers={suppliers}
              onRefresh={refreshData}
            />
          )}
          {tab === "movimientos" && (
            <MovimientosTab
              movements={filteredMovements}
              items={items}
              suppliers={suppliers}
              filterItemId={filterItemId}
              filterSupplierId={filterSupplierId}
              filterFrom={filterFrom}
              filterTo={filterTo}
              onFilterItemIdChange={setFilterItemId}
              onFilterSupplierIdChange={setFilterSupplierId}
              onFilterFromChange={setFilterFrom}
              onFilterToChange={setFilterTo}
              onRefresh={refreshData}
            />
          )}
          {tab === "proveedores" && (
            <ProveedoresTab
              suppliers={suppliers}
              onRefresh={refreshData}
            />
          )}
        </div>
      </Card>
    </div>
  );
}

// ─── Items Tab ─────────────────────────────────────────────

function ItemsTab({ items, suppliers, onRefresh }: { items: Item[]; suppliers: Supplier[]; onRefresh: () => void }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [movementItemId, setMovementItemId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const openCreateModal = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEditModal = (item: Item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const openDeleteModal = (item: Item) => {
    setItemToDelete(item);
    setDeleteModalOpen(true);
  };

  const openMovementModal = (itemId: string) => {
    setMovementItemId(itemId);
    setMovementModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setItemToDelete(null);
  };

  const closeMovementModal = () => {
    setMovementModalOpen(false);
    setMovementItemId(null);
  };

  const handleSuccess = () => {
    closeModal();
    onRefresh();
  };

  const handleMovementSuccess = () => {
    closeMovementModal();
    onRefresh();
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreateModal} size="md">
          <Plus className="w-4 h-4" />
          Nuevo Item
        </Button>
      </div>
      <DataTable<Item>
        keyField="id"
        data={items}
        emptyMessage="No hay items"
        columns={[
          { key: "name", header: "Nombre", render: (r) => <span className="font-medium text-gray-900">{r.name}</span> },
          { key: "unit", header: "Unidad", render: (r) => r.unit },
          { key: "stockMinimo", header: "Stock Mínimo", render: (r) => r.stockMinimo },
          {
            key: "currentStock",
            header: "Stock Actual",
            render: (r) => (
              <span className="font-medium">{r.currentStock}</span>
            ),
          },
          {
            key: "estado",
            header: "Estado",
            render: (r) =>
              r.currentStock <= r.stockMinimo ? (
                <Badge variant="danger">Stock bajo</Badge>
              ) : (
                <Badge variant="success">OK</Badge>
              ),
          },
          {
            key: "actions",
            header: "Acciones",
            render: (r) => (
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openMovementModal(r.id)}
                  title="Nuevo Movimiento"
                >
                  <ArrowDownCircle className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEditModal(r)}
                  aria-label="Editar"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openDeleteModal(r)}
                  aria-label="Eliminar"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <ItemModal open={modalOpen} onClose={closeModal} item={editingItem} loading={loading} setLoading={setLoading} onSuccess={handleSuccess} />

      <MovementModal
        open={movementModalOpen}
        onClose={closeMovementModal}
        itemId={movementItemId}
        items={items}
        suppliers={suppliers}
        loading={loading}
        setLoading={setLoading}
        onSuccess={handleMovementSuccess}
      />

      <Modal open={deleteModalOpen} onClose={closeDeleteModal} title="Confirmar eliminación" size="sm">
        {itemToDelete && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas eliminar el item <strong>{itemToDelete.name}</strong>? Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={closeDeleteModal}>Cancelar</Button>
              <Button
                variant="danger"
                loading={loading}
                onClick={async () => {
                  if (!itemToDelete) return;
                  setLoading(true);
                  try {
                    await deleteItem(itemToDelete.id);
                    closeDeleteModal();
                    onRefresh();
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Eliminar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

// ─── Movimientos Tab ──────────────────────────────────────

function MovimientosTab({
  movements,
  items,
  suppliers,
  filterItemId,
  filterSupplierId,
  filterFrom,
  filterTo,
  onFilterItemIdChange,
  onFilterSupplierIdChange,
  onFilterFromChange,
  onFilterToChange,
  onRefresh,
}: {
  movements: Movement[];
  items: Item[];
  suppliers: Supplier[];
  filterItemId: string;
  filterSupplierId: string;
  filterFrom: string;
  filterTo: string;
  onFilterItemIdChange: (v: string) => void;
  onFilterSupplierIdChange: (v: string) => void;
  onFilterFromChange: (v: string) => void;
  onFilterToChange: (v: string) => void;
  onRefresh: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-4 mb-4 flex-wrap">
        <Select
          label="Item"
          options={[{ value: "", label: "Todos" }, ...items.map((i) => ({ value: i.id, label: i.name }))]}
          value={filterItemId}
          onChange={(e) => onFilterItemIdChange(e.target.value)}
        />
        <Select
          label="Proveedor"
          options={[{ value: "", label: "Todos" }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))]}
          value={filterSupplierId}
          onChange={(e) => onFilterSupplierIdChange(e.target.value)}
        />
        <Input
          label="Desde"
          type="date"
          value={filterFrom}
          onChange={(e) => onFilterFromChange(e.target.value)}
        />
        <Input
          label="Hasta"
          type="date"
          value={filterTo}
          onChange={(e) => onFilterToChange(e.target.value)}
        />
        <div className="flex items-end">
          <Button onClick={openCreateModal} size="md">
            <Plus className="w-4 h-4" />
            Nuevo Movimiento
          </Button>
        </div>
      </div>

      <MovimientosTabContent
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        movements={movements}
        items={items}
        suppliers={suppliers}
        loading={loading}
        setLoading={setLoading}
        onRefresh={onRefresh}
      />
    </>
  );

  function openCreateModal() {
    setModalOpen(true);
  }
}

function MovimientosTabContent({
  modalOpen,
  setModalOpen,
  movements,
  items,
  suppliers,
  loading,
  setLoading,
  onRefresh,
}: {
  modalOpen: boolean;
  setModalOpen: (v: boolean) => void;
  movements: Movement[];
  items: Item[];
  suppliers: Supplier[];
  loading: boolean;
  setLoading: (v: boolean) => void;
  onRefresh: () => void;
}) {
  return (
    <>
      <DataTable<Movement>
        keyField="id"
        data={movements}
        emptyMessage="No hay movimientos"
        columns={[
          {
            key: "createdAt",
            header: "Fecha",
            render: (r) =>
              format(typeof r.createdAt === "string" ? new Date(r.createdAt) : r.createdAt, "dd MMM yyyy, HH:mm", { locale: es }),
          },
          { key: "item", header: "Item", render: (r) => r.item.name },
          {
            key: "type",
            header: "Tipo",
            render: (r) =>
              r.type === "IN" ? (
                <Badge variant="success">
                  <ArrowDownCircle className="w-3 h-3 inline mr-1" />
                  IN
                </Badge>
              ) : (
                <Badge variant="danger">
                  <ArrowUpCircle className="w-3 h-3 inline mr-1" />
                  OUT
                </Badge>
              ),
          },
          { key: "quantity", header: "Cantidad", render: (r) => r.quantity },
          {
            key: "costPerUnit",
            header: "Costo Unit.",
            render: (r) => (r.costPerUnit != null ? r.costPerUnit.toLocaleString("es-CL") : "—"),
          },
          {
            key: "supplier",
            header: "Proveedor",
            render: (r) => (r.supplier ? r.supplier.name : "—"),
          },
          { key: "notes", header: "Notas", render: (r) => (r.notes ?? "—") },
        ]}
      />

      <MovementModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        itemId={null}
        items={items}
        suppliers={suppliers}
        loading={loading}
        setLoading={setLoading}
        onSuccess={() => {
          setModalOpen(false);
          onRefresh();
        }}
      />
    </>
  );
}

// ─── Proveedores Tab ───────────────────────────────────────

function ProveedoresTab({ suppliers, onRefresh }: { suppliers: Supplier[]; onRefresh: () => void }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  const [loading, setLoading] = useState(false);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setModalOpen(true);
  };

  const openEditModal = (s: Supplier) => {
    setEditingSupplier(s);
    setModalOpen(true);
  };

  const openDeleteModal = (s: Supplier) => {
    setSupplierToDelete(s);
    setDeleteModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingSupplier(null);
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setSupplierToDelete(null);
  };

  const handleSuccess = () => {
    closeModal();
    onRefresh();
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreateModal} size="md">
          <Plus className="w-4 h-4" />
          Nuevo Proveedor
        </Button>
      </div>
      <DataTable<Supplier>
        keyField="id"
        data={suppliers}
        emptyMessage="No hay proveedores"
        columns={[
          { key: "name", header: "Nombre", render: (r) => <span className="font-medium text-gray-900">{r.name}</span> },
          { key: "contact", header: "Contacto", render: (r) => (r.contact ?? "—") },
          { key: "phone", header: "Teléfono", render: (r) => (r.phone ?? "—") },
          { key: "email", header: "Email", render: (r) => (r.email ?? "—") },
          {
            key: "actions",
            header: "Acciones",
            render: (r) => (
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => openEditModal(r)} aria-label="Editar">
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openDeleteModal(r)}
                  aria-label="Eliminar"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <SupplierModal
        open={modalOpen}
        onClose={closeModal}
        supplier={editingSupplier}
        loading={loading}
        setLoading={setLoading}
        onSuccess={handleSuccess}
      />

      <Modal open={deleteModalOpen} onClose={closeDeleteModal} title="Confirmar eliminación" size="sm">
        {supplierToDelete && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas eliminar al proveedor <strong>{supplierToDelete.name}</strong>? Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={closeDeleteModal}>Cancelar</Button>
              <Button
                variant="danger"
                loading={loading}
                onClick={async () => {
                  if (!supplierToDelete) return;
                  setLoading(true);
                  try {
                    await deleteSupplier(supplierToDelete.id);
                    closeDeleteModal();
                    onRefresh();
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Eliminar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

// ─── Modals ────────────────────────────────────────────────

function ItemModal({
  open,
  onClose,
  item,
  loading,
  setLoading,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  item: Item | null;
  loading: boolean;
  setLoading: (v: boolean) => void;
  onSuccess: () => void;
}) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [stockMinimo, setStockMinimo] = useState("");
  const [notes, setNotes] = useState("");
  const isEdit = !!item;

  useEffect(() => {
    if (open) {
      if (item) {
        setName(item.name);
        setUnit(item.unit);
        setStockMinimo(String(item.stockMinimo));
        setNotes(item.notes ?? "");
      } else {
        setName("");
        setUnit("unidad");
        setStockMinimo("0");
        setNotes("");
      }
    }
  }, [open, item]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name: name.trim(), unit: unit.trim(), stockMinimo: parseInt(stockMinimo, 10) || 0, notes: notes.trim() || undefined };
    setLoading(true);
    try {
      if (isEdit) await updateItem(item.id, payload);
      else await createItem(payload);
      onSuccess();
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Editar item" : "Nuevo item"} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Unidad" value={unit} onChange={(e) => setUnit(e.target.value)} required />
        <Input label="Stock mínimo" type="number" min={0} value={stockMinimo} onChange={(e) => setStockMinimo(e.target.value)} required />
        <Textarea label="Notas (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={loading}>{isEdit ? "Guardar cambios" : "Crear item"}</Button>
        </div>
      </form>
    </Modal>
  );
}

function MovementModal({
  open,
  onClose,
  itemId,
  items,
  suppliers,
  loading,
  setLoading,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  itemId: string | null;
  items: Item[];
  suppliers: Supplier[];
  loading: boolean;
  setLoading: (v: boolean) => void;
  onSuccess: () => void;
}) {
  const [selectedItemId, setSelectedItemId] = useState("");
  const [type, setType] = useState<"IN" | "OUT">("IN");
  const [quantity, setQuantity] = useState("");
  const [costPerUnit, setCostPerUnit] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      setSelectedItemId(itemId ?? (items[0]?.id ?? ""));
      setType("IN");
      setQuantity("");
      setCostPerUnit("");
      setSupplierId("");
      setNotes("");
    }
  }, [open, itemId, items]);

  useEffect(() => {
    if (itemId) setSelectedItemId(itemId);
  }, [itemId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(quantity, 10);
    if (!selectedItemId || isNaN(qty) || qty <= 0) return;
    const payload = {
      itemId: selectedItemId,
      type,
      quantity: qty,
      costPerUnit: costPerUnit ? parseFloat(costPerUnit) : undefined,
      supplierId: supplierId || undefined,
      notes: notes.trim() || undefined,
    };
    setLoading(true);
    try {
      await createMovement(payload);
      onSuccess();
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title="Nuevo movimiento" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Item"
          options={items.map((i) => ({ value: i.id, label: i.name }))}
          value={selectedItemId}
          onChange={(e) => setSelectedItemId(e.target.value)}
          required
        />
        <Select
          label="Tipo"
          options={[
            { value: "IN", label: "ENTRADA (IN)" },
            { value: "OUT", label: "SALIDA (OUT)" },
          ]}
          value={type}
          onChange={(e) => setType(e.target.value as "IN" | "OUT")}
        />
        <Input label="Cantidad" type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
        <Input label="Costo unitario (opcional)" type="number" min={0} step="0.01" value={costPerUnit} onChange={(e) => setCostPerUnit(e.target.value)} />
        {suppliers.length > 0 && (
          <Select
            label="Proveedor (opcional)"
            options={[{ value: "", label: "Ninguno" }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))]}
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
          />
        )}
        <Textarea label="Notas (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={loading}>Crear movimiento</Button>
        </div>
      </form>
    </Modal>
  );
}

function SupplierModal({
  open,
  onClose,
  supplier,
  loading,
  setLoading,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  supplier: Supplier | null;
  loading: boolean;
  setLoading: (v: boolean) => void;
  onSuccess: () => void;
}) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const isEdit = !!supplier;

  useEffect(() => {
    if (open) {
      if (supplier) {
        setName(supplier.name);
        setContact(supplier.contact ?? "");
        setPhone(supplier.phone ?? "");
        setEmail(supplier.email ?? "");
        setNotes(supplier.notes ?? "");
      } else {
        setName("");
        setContact("");
        setPhone("");
        setEmail("");
        setNotes("");
      }
    }
  }, [open, supplier]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      contact: contact.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      notes: notes.trim() || undefined,
    };
    setLoading(true);
    try {
      if (isEdit) await updateSupplier(supplier.id, payload);
      else await createSupplier(payload);
      onSuccess();
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Editar proveedor" : "Nuevo proveedor"} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Contacto (opcional)" value={contact} onChange={(e) => setContact(e.target.value)} />
        <Input label="Teléfono (opcional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Input label="Email (opcional)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Textarea label="Notas (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={loading}>{isEdit ? "Guardar cambios" : "Crear proveedor"}</Button>
        </div>
      </form>
    </Modal>
  );
}
