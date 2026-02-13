"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DataTable } from "@/components/ui/table";
import { createSpace, updateSpace, deleteSpace } from "@/lib/actions/spaces";

type SpaceType = "OFFICE" | "FLEX" | "SUM";
type SpaceStatus = "ACTIVE" | "MAINTENANCE";

type Space = {
  id: string;
  name: string;
  type: SpaceType;
  capacity: number;
  status: SpaceStatus;
  price: number | null;
  notes: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type FilterTab = "ALL" | SpaceType;

const TYPE_LABELS: Record<SpaceType, string> = {
  OFFICE: "Oficina",
  FLEX: "Flex",
  SUM: "Sum",
};

const STATUS_LABELS: Record<SpaceStatus, string> = {
  ACTIVE: "Activo",
  MAINTENANCE: "Mantenimiento",
};

interface SpacesClientProps {
  spaces: Space[];
}

export function SpacesClient({ spaces }: SpacesClientProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<Space | null>(null);
  const [spaceToDelete, setSpaceToDelete] = useState<Space | null>(null);
  const [loading, setLoading] = useState(false);

  const filteredSpaces =
    filter === "ALL"
      ? spaces
      : spaces.filter((s) => s.type === filter);

  const openCreateModal = () => {
    setEditingSpace(null);
    setModalOpen(true);
  };

  const openEditModal = (space: Space) => {
    setEditingSpace(space);
    setModalOpen(true);
  };

  const openDeleteModal = (space: Space) => {
    setSpaceToDelete(space);
    setDeleteModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingSpace(null);
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setSpaceToDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Espacios</h1>
        <Button onClick={openCreateModal} size="md">
          <Plus className="w-4 h-4" />
          Nuevo Espacio
        </Button>
      </div>

      <Card>
        <div className="space-y-4">
          <div className="flex gap-2 border-b border-gray-100 pb-3">
            {(["ALL", "OFFICE", "FLEX", "SUM"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  filter === tab
                    ? "bg-indigo-100 text-indigo-700"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                {tab === "ALL" ? "Todos" : TYPE_LABELS[tab]}
              </button>
            ))}
          </div>

          <DataTable<Space>
            keyField="id"
            data={filteredSpaces}
            emptyMessage="No hay espacios"
            columns={[
              {
                key: "name",
                header: "Nombre",
                render: (row) => (
                  <span className="font-medium text-gray-900">{row.name}</span>
                ),
              },
              {
                key: "type",
                header: "Tipo",
                render: (row) => (
                  <Badge
                    variant={
                      row.type === "OFFICE"
                        ? "info"
                        : row.type === "FLEX"
                          ? "success"
                          : "neutral"
                    }
                  >
                    {TYPE_LABELS[row.type]}
                  </Badge>
                ),
              },
              {
                key: "capacity",
                header: "Capacidad",
                render: (row) => (
                  <span className="text-gray-700">{row.capacity}</span>
                ),
              },
              {
                key: "status",
                header: "Estado",
                render: (row) => (
                  <Badge
                    variant={
                      row.status === "ACTIVE" ? "success" : "warning"
                    }
                  >
                    {STATUS_LABELS[row.status]}
                  </Badge>
                ),
              },
              {
                key: "price",
                header: "Precio",
                render: (row) => (
                  <span className="text-gray-700">
                    {row.price != null
                      ? `$${row.price.toLocaleString("es-CL")}`
                      : "—"}
                  </span>
                ),
              },
              {
                key: "actions",
                header: "Acciones",
                render: (row) => (
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(row)}
                      aria-label="Editar"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openDeleteModal(row)}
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
        </div>
      </Card>

      <SpaceModal
        open={modalOpen}
        onClose={closeModal}
        space={editingSpace}
        loading={loading}
        setLoading={setLoading}
        onSuccess={() => {
          closeModal();
          router.refresh();
        }}
      />

      <Modal
        open={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Confirmar eliminación"
        size="sm"
      >
        {spaceToDelete && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas eliminar el espacio{" "}
              <strong>{spaceToDelete.name}</strong>? Esta acción no se puede
              deshacer.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={closeDeleteModal}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                loading={loading}
                onClick={async () => {
                  if (!spaceToDelete) return;
                  setLoading(true);
                  try {
                    await deleteSpace(spaceToDelete.id);
                    closeDeleteModal();
                    router.refresh();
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
    </div>
  );
}

interface SpaceModalProps {
  open: boolean;
  onClose: () => void;
  space: Space | null;
  loading: boolean;
  setLoading: (v: boolean) => void;
  onSuccess: () => void;
}

function SpaceModal({
  open,
  onClose,
  space,
  loading,
  setLoading,
  onSuccess,
}: SpaceModalProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<SpaceType>("OFFICE");
  const [capacity, setCapacity] = useState("1");
  const [status, setStatus] = useState<SpaceStatus>("ACTIVE");
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");

  const isEdit = !!space;

  useEffect(() => {
    if (!open) return;
    if (space) {
      setName(space.name);
      setType(space.type);
      setCapacity(String(space.capacity));
      setStatus(space.status);
      setPrice(space.price != null ? String(space.price) : "");
      setNotes(space.notes ?? "");
    } else {
      setName("");
      setType("OFFICE");
      setCapacity("1");
      setStatus("ACTIVE");
      setPrice("");
      setNotes("");
    }
  }, [open, space]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cap = parseInt(capacity, 10);
    if (isNaN(cap) || cap < 1) return;

    const payload = {
      name: name.trim(),
      type,
      capacity: cap,
      status,
      price: price.trim() ? parseFloat(price) : undefined,
      notes: notes.trim() || undefined,
    };

    setLoading(true);
    try {
      if (isEdit) {
        await updateSpace(space.id, payload);
      } else {
        await createSpace(payload);
      }
      onSuccess();
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Editar espacio" : "Nuevo espacio"}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nombre"
          id="space-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Ej: Oficina 101"
        />

        <Select
          label="Tipo"
          id="space-type"
          value={type}
          onChange={(e) => setType(e.target.value as SpaceType)}
          options={[
            { value: "OFFICE", label: "Oficina" },
            { value: "FLEX", label: "Flex" },
            { value: "SUM", label: "Sum" },
          ]}
        />

        <Input
          label="Capacidad"
          id="space-capacity"
          type="number"
          min={1}
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          required
        />

        <Select
          label="Estado"
          id="space-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as SpaceStatus)}
          options={[
            { value: "ACTIVE", label: "Activo" },
            { value: "MAINTENANCE", label: "Mantenimiento" },
          ]}
        />

        <Input
          label="Precio (opcional)"
          id="space-price"
          type="number"
          min={0}
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="0"
        />

        <Textarea
          label="Notas (opcional)"
          id="space-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notas adicionales..."
          rows={3}
        />

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={loading}>
            {isEdit ? "Guardar cambios" : "Crear espacio"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
