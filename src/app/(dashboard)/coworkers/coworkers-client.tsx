"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DataTable } from "@/components/ui/table";
import {
  createCoworker,
  updateCoworker,
  deleteCoworker,
} from "@/lib/actions/coworkers";

type CoworkerStatus = "ACTIVO" | "INACTIVO" | "MOROSO";

type Coworker = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  notes: string | null;
  status: CoworkerStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
};

const STATUS_LABELS: Record<CoworkerStatus, string> = {
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
  MOROSO: "Moroso",
};

const STATUS_BADGE: Record<CoworkerStatus, "success" | "neutral" | "danger"> = {
  ACTIVO: "success",
  INACTIVO: "neutral",
  MOROSO: "danger",
};

interface CoworkersClientProps {
  coworkers: Coworker[];
}

export function CoworkersClient({ coworkers }: CoworkersClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") ?? ""
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingCoworker, setEditingCoworker] = useState<Coworker | null>(
    null
  );
  const [coworkerToDelete, setCoworkerToDelete] = useState<Coworker | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSearchInput(searchParams.get("search") ?? "");
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchInput.trim()) params.set("search", searchInput.trim());
    router.push(`/coworkers${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const openCreateModal = () => {
    setEditingCoworker(null);
    setModalOpen(true);
  };

  const openEditModal = (coworker: Coworker) => {
    setEditingCoworker(coworker);
    setModalOpen(true);
  };

  const openDeleteModal = (coworker: Coworker) => {
    setCoworkerToDelete(coworker);
    setDeleteModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingCoworker(null);
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setCoworkerToDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Coworkers</h1>
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="search"
              placeholder="Buscar por nombre, email o empresa..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="block w-64 rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            />
            <Button type="submit" variant="secondary" size="md">
              Buscar
            </Button>
          </form>
          <Button onClick={openCreateModal} size="md">
            <Plus className="w-4 h-4" />
            Nuevo Coworker
          </Button>
        </div>
      </div>

      <Card>
        <DataTable<Coworker>
          keyField="id"
          data={coworkers}
          emptyMessage="No hay coworkers"
          columns={[
            {
              key: "name",
              header: "Nombre",
              render: (row) => (
                <span className="font-medium text-gray-900">{row.name}</span>
              ),
            },
            {
              key: "email",
              header: "Email",
              render: (row) => (
                <span className="text-gray-700">{row.email}</span>
              ),
            },
            {
              key: "phone",
              header: "Teléfono",
              render: (row) => (
                <span className="text-gray-700">
                  {row.phone ?? "—"}
                </span>
              ),
            },
            {
              key: "company",
              header: "Empresa",
              render: (row) => (
                <span className="text-gray-700">{row.company ?? "—"}</span>
              ),
            },
            {
              key: "status",
              header: "Estado",
              render: (row) => (
                <Badge variant={STATUS_BADGE[row.status]}>
                  {STATUS_LABELS[row.status]}
                </Badge>
              ),
            },
            {
              key: "actions",
              header: "Acciones",
              render: (row) => (
                <div className="flex gap-2">
                  <Link href={`/coworkers/${row.id}`}>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Ver detalle"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </Link>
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
      </Card>

      <CoworkerModal
        open={modalOpen}
        onClose={closeModal}
        coworker={editingCoworker}
        loading={loading}
        setLoading={setLoading}
        onSuccess={closeModal}
      />

      <Modal
        open={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Confirmar eliminación"
        size="sm"
      >
        {coworkerToDelete && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas eliminar al coworker{" "}
              <strong>{coworkerToDelete.name}</strong>? Esta acción no se puede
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
                  if (!coworkerToDelete) return;
                  setLoading(true);
                  try {
                    await deleteCoworker(coworkerToDelete.id);
                    closeDeleteModal();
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

interface CoworkerModalProps {
  open: boolean;
  onClose: () => void;
  coworker: Coworker | null;
  loading: boolean;
  setLoading: (v: boolean) => void;
  onSuccess: () => void;
}

function CoworkerModal({
  open,
  onClose,
  coworker,
  loading,
  setLoading,
  onSuccess,
}: CoworkerModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<CoworkerStatus>("ACTIVO");

  const isEdit = !!coworker;

  const resetForm = () => {
    if (coworker) {
      setName(coworker.name);
      setEmail(coworker.email);
      setPhone(coworker.phone ?? "");
      setCompany(coworker.company ?? "");
      setNotes(coworker.notes ?? "");
      setStatus(coworker.status);
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setCompany("");
      setNotes("");
      setStatus("ACTIVO");
    }
  };

  useEffect(() => {
    if (open) resetForm();
  }, [open, coworker]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      company: company.trim() || undefined,
      notes: notes.trim() || undefined,
      status,
    };

    setLoading(true);
    try {
      if (isEdit) {
        await updateCoworker(coworker.id, payload);
      } else {
        await createCoworker(payload);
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
      title={isEdit ? "Editar coworker" : "Nuevo coworker"}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nombre"
          id="coworker-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Nombre completo"
        />

        <Input
          label="Email"
          id="coworker-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="email@ejemplo.com"
        />

        <Input
          label="Teléfono (opcional)"
          id="coworker-phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+56 9 1234 5678"
        />

        <Input
          label="Empresa (opcional)"
          id="coworker-company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Nombre de la empresa"
        />

        <Textarea
          label="Notas (opcional)"
          id="coworker-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notas adicionales..."
          rows={3}
        />

        <Select
          label="Estado"
          id="coworker-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as CoworkerStatus)}
          options={[
            { value: "ACTIVO", label: "Activo" },
            { value: "INACTIVO", label: "Inactivo" },
            { value: "MOROSO", label: "Moroso" },
          ]}
        />

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={loading}>
            {isEdit ? "Guardar cambios" : "Crear coworker"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
