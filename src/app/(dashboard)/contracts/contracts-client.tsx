"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Plus, Trash2, MoreHorizontal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DataTable } from "@/components/ui/table";
import {
  createContract,
  updateContractStatus,
  deleteContract,
} from "@/lib/actions/contracts";

type ContractStatus = "ACTIVO" | "FINALIZADO" | "CANCELADO";

type Space = {
  id: string;
  name: string;
  type: string;
  capacity: number;
};

type Coworker = {
  id: string;
  name: string;
  email: string;
};

type Contract = {
  id: string;
  spaceId: string;
  coworkerId: string;
  startDate: Date | string;
  endDate: Date | string | null;
  monthlyAmount: number;
  status: ContractStatus;
  notes: string | null;
  space: Space;
  coworker: Coworker;
};

interface ContractsClientProps {
  contracts: Contract[];
  offices: Space[];
  coworkers: Coworker[];
  canDelete: boolean;
}

const STATUS_LABELS: Record<ContractStatus, string> = {
  ACTIVO: "Activo",
  FINALIZADO: "Finalizado",
  CANCELADO: "Cancelado",
};

const STATUS_VARIANT: Record<ContractStatus, "success" | "neutral" | "danger"> = {
  ACTIVO: "success",
  FINALIZADO: "neutral",
  CANCELADO: "danger",
};

function isExpiringSoon(endDate: Date | string | null, status: ContractStatus): boolean {
  if (status !== "ACTIVO" || !endDate) return false;
  const end = typeof endDate === "string" ? new Date(endDate) : endDate;
  const now = new Date();
  const diffMs = end.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 14;
}

export function ContractsClient({
  contracts,
  offices,
  coworkers,
  canDelete,
}: ContractsClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreateModal = () => {
    setError(null);
    setModalOpen(true);
  };

  const openStatusModal = (contract: Contract) => {
    setError(null);
    setSelectedContract(contract);
    setStatusModalOpen(true);
  };

  const openDeleteModal = (contract: Contract) => {
    setError(null);
    setSelectedContract(contract);
    setDeleteModalOpen(true);
  };

  const closeModals = () => {
    setModalOpen(false);
    setStatusModalOpen(false);
    setDeleteModalOpen(false);
    setSelectedContract(null);
    setError(null);
  };

  const refresh = () => router.refresh();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Contratos</h1>
        <Button onClick={openCreateModal} size="md">
          <Plus className="w-4 h-4" />
          Nuevo Contrato
        </Button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <DataTable<Contract>
          keyField="id"
          data={contracts}
          emptyMessage="No hay contratos"
          columns={[
            {
              key: "space",
              header: "Espacio",
              render: (row) => (
                <span className="font-medium text-gray-900">
                  {row.space?.name ?? "—"}
                </span>
              ),
            },
            {
              key: "coworker",
              header: "Coworker",
              render: (row) => (
                <span className="text-gray-700">{row.coworker?.name ?? "—"}</span>
              ),
            },
            {
              key: "startDate",
              header: "Inicio",
              render: (row) => (
                <span className="text-gray-700">
                  {format(
                    typeof row.startDate === "string"
                      ? new Date(row.startDate)
                      : row.startDate,
                    "dd/MM/yyyy"
                  )}
                </span>
              ),
            },
            {
              key: "endDate",
              header: "Fin",
              render: (row) => (
                <span className="text-gray-700">
                  {row.endDate
                    ? format(
                        typeof row.endDate === "string"
                          ? new Date(row.endDate)
                          : row.endDate,
                        "dd/MM/yyyy"
                      )
                    : "—"}
                </span>
              ),
            },
            {
              key: "monthlyAmount",
              header: "Monto/mes",
              render: (row) => (
                <span className="text-gray-700">
                  ${row.monthlyAmount.toLocaleString("es-CL")}
                </span>
              ),
            },
            {
              key: "status",
              header: "Estado",
              render: (row) => (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={STATUS_VARIANT[row.status]}>
                    {STATUS_LABELS[row.status]}
                  </Badge>
                  {isExpiringSoon(row.endDate, row.status) && (
                    <Badge variant="warning">Por vencer</Badge>
                  )}
                </div>
              ),
            },
            {
              key: "actions",
              header: "Acciones",
              render: (row) => (
                <div className="flex gap-2 items-center">
                  {(row.status === "ACTIVO") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openStatusModal(row)}
                      aria-label="Cambiar estado"
                      title="Cambiar estado"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openDeleteModal(row)}
                      aria-label="Eliminar"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>

      <ContractModal
        open={modalOpen}
        onClose={closeModals}
        offices={offices}
        coworkers={coworkers}
        loading={loading}
        setLoading={setLoading}
        error={error}
        setError={setError}
        onSuccess={() => {
          closeModals();
          refresh();
        }}
      />

      <Modal
        open={statusModalOpen}
        onClose={closeModals}
        title="Cambiar estado"
        size="sm"
      >
        {selectedContract && (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            <p className="text-sm text-gray-600">
              Contrato de <strong>{selectedContract.coworker?.name}</strong> en{" "}
              <strong>{selectedContract.space?.name}</strong>
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="md"
                className="flex-1"
                loading={loading}
                onClick={async () => {
                  setLoading(true);
                  setError(null);
                  try {
                    await updateContractStatus(selectedContract.id, "FINALIZADO");
                    closeModals();
                    refresh();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Error al actualizar");
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Finalizar
              </Button>
              <Button
                variant="danger"
                size="md"
                className="flex-1"
                loading={loading}
                onClick={async () => {
                  setLoading(true);
                  setError(null);
                  try {
                    await updateContractStatus(selectedContract.id, "CANCELADO");
                    closeModals();
                    refresh();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Error al actualizar");
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={closeModals}
        title="Confirmar eliminación"
        size="sm"
      >
        {selectedContract && (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas eliminar el contrato de{" "}
              <strong>{selectedContract.coworker?.name}</strong> en{" "}
              <strong>{selectedContract.space?.name}</strong>? Esta acción no se
              puede deshacer.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={closeModals}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                loading={loading}
                onClick={async () => {
                  setLoading(true);
                  setError(null);
                  try {
                    await deleteContract(selectedContract.id);
                    closeModals();
                    refresh();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Error al eliminar");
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

interface ContractModalProps {
  open: boolean;
  onClose: () => void;
  offices: Space[];
  coworkers: Coworker[];
  loading: boolean;
  setLoading: (v: boolean) => void;
  error: string | null;
  setError: (v: string | null) => void;
  onSuccess: () => void;
}

function ContractModal({
  open,
  onClose,
  offices,
  coworkers,
  loading,
  setLoading,
  error,
  setError,
  onSuccess,
}: ContractModalProps) {
  const [spaceId, setSpaceId] = useState("");
  const [coworkerId, setCoworkerId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [monthlyAmount, setMonthlyAmount] = useState("");
  const [notes, setNotes] = useState("");

  const resetForm = () => {
    setSpaceId("");
    setCoworkerId("");
    setStartDate("");
    setEndDate("");
    setMonthlyAmount("");
    setNotes("");
    setError(null);
  };

  useEffect(() => {
    if (open) resetForm();
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(monthlyAmount);
    if (isNaN(amount) || amount < 0) return;
    if (!spaceId || !coworkerId || !startDate.trim()) return;

    const payload = {
      spaceId,
      coworkerId,
      startDate: startDate.trim(),
      endDate: endDate.trim() || undefined,
      monthlyAmount: amount,
      notes: notes.trim() || undefined,
    };

    setLoading(true);
    setError(null);
    try {
      await createContract(payload);
      onSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear contrato");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title="Nuevo Contrato" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <Select
          label="Espacio"
          id="contract-space"
          value={spaceId}
          onChange={(e) => setSpaceId(e.target.value)}
          required
          options={[
            { value: "", label: "Seleccione un espacio" },
            ...offices.map((o) => ({
              value: o.id,
              label: `${o.name} (cap. ${o.capacity})`,
            })),
          ]}
        />

        <Select
          label="Coworker"
          id="contract-coworker"
          value={coworkerId}
          onChange={(e) => setCoworkerId(e.target.value)}
          required
          options={[
            { value: "", label: "Seleccione un coworker" },
            ...coworkers.map((c) => ({
              value: c.id,
              label: c.name,
            })),
          ]}
        />

        <Input
          label="Fecha inicio"
          id="contract-start"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          required
        />

        <Input
          label="Fecha fin (opcional)"
          id="contract-end"
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />

        <Input
          label="Monto/mes"
          id="contract-amount"
          type="number"
          min={0}
          step="0.01"
          value={monthlyAmount}
          onChange={(e) => setMonthlyAmount(e.target.value)}
          required
          placeholder="0"
        />

        <Textarea
          label="Notas (opcional)"
          id="contract-notes"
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
            Crear contrato
          </Button>
        </div>
      </form>
    </Modal>
  );
}
