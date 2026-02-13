"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, ArrowRight, UserCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea } from "@/components/ui/input";
import {
  createLead,
  updateLead,
  updateLeadStatus,
  deleteLead,
} from "@/lib/actions/leads";

export type Lead = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  desiredType: string;
  desiredCapacity?: number | null;
  notes?: string | null;
  status: string;
  nextFollowUpAt?: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type Space = {
  id: string;
  name: string;
  type: string;
  capacity: number;
};

export type LeadMatch = {
  lead: Lead;
  matches: Space[];
};

const STATUSES = [
  { value: "NUEVO", label: "NUEVO", color: "bg-blue-500" },
  { value: "SEGUIMIENTO", label: "SEGUIMIENTO", color: "bg-yellow-500" },
  { value: "ESPERA", label: "ESPERA", color: "bg-orange-500" },
  { value: "GANADO", label: "GANADO", color: "bg-green-500" },
  { value: "PERDIDO", label: "PERDIDO", color: "bg-red-500" },
] as const;

const DESIRED_TYPES = [
  { value: "OFFICE", label: "Oficina" },
  { value: "FLEX", label: "Flex" },
  { value: "SUM", label: "Sala de Usos Múltiples" },
];

type View = "kanban" | "matches";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  company: "",
  desiredType: "OFFICE",
  desiredCapacity: undefined as number | undefined,
  notes: "",
  status: "NUEVO",
  nextFollowUpAt: "",
};

interface LeadsClientProps {
  leads: Lead[];
  matches: LeadMatch[];
}

export function LeadsClient({ leads: initialLeads, matches }: LeadsClientProps) {
  const [leads, setLeads] = useState(initialLeads);
  const [view, setView] = useState<View>("kanban");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  const openCreate = () => {
    setEditingLead(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      name: lead.name,
      email: lead.email ?? "",
      phone: lead.phone ?? "",
      company: lead.company ?? "",
      desiredType: lead.desiredType,
      desiredCapacity: lead.desiredCapacity ?? undefined,
      notes: lead.notes ?? "",
      status: lead.status,
      nextFollowUpAt: lead.nextFollowUpAt
        ? (typeof lead.nextFollowUpAt === 'string' ? lead.nextFollowUpAt : new Date(lead.nextFollowUpAt).toISOString()).slice(0, 16)
        : "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingLead) {
        const updated = await updateLead(editingLead.id, {
          ...form,
          desiredCapacity: form.desiredCapacity,
          nextFollowUpAt: form.nextFollowUpAt || undefined,
        });
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      } else {
        const created = await createLead({
          ...form,
          desiredCapacity: form.desiredCapacity,
          nextFollowUpAt: form.nextFollowUpAt || undefined,
        });
        setLeads((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (leadId: string, status: string) => {
    try {
      const updated = await updateLeadStatus(leadId, status);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleConvertToGanado = async (leadId: string) => {
    await handleStatusChange(leadId, "GANADO");
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setLoading(true);
    try {
      await deleteLead(deleteTarget.id);
      setLeads((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDesired = (lead: Lead) => {
    const typeLabel = DESIRED_TYPES.find((t) => t.value === lead.desiredType)?.label ?? lead.desiredType;
    if (lead.desiredType === "OFFICE" && lead.desiredCapacity != null) {
      return `${typeLabel} (${lead.desiredCapacity} personas)`;
    }
    return typeLabel;
  };

  const formatDate = (dateStr: string | Date | null | undefined) => {
    if (!dateStr) return null;
    return new Date(dateStr).toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Pipeline de Leads</h1>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                view === "kanban" ? "bg-indigo-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setView("matches")}
              className={`px-4 py-2 text-sm font-medium transition-colors border-l border-gray-200 ${
                view === "matches" ? "bg-indigo-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              Matches
            </button>
          </div>
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4" />
            Nuevo Lead
          </Button>
        </div>
      </div>

      {view === "kanban" && (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-max">
            {STATUSES.map(({ value, label, color }) => (
              <div
                key={value}
                className="w-64 flex-shrink-0 flex flex-col bg-gray-50 rounded-xl border border-gray-200 overflow-hidden"
              >
                <div className={`${color} px-4 py-3 text-white font-semibold text-sm`}>{label}</div>
                <div className="flex-1 overflow-y-auto max-h-[calc(100vh-280px)] p-3 space-y-3">
                  {leads
                    .filter((l) => l.status === value)
                    .map((lead) => (
                      <Card key={lead.id} className="p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{lead.name}</p>
                            {lead.company && (
                              <p className="text-sm text-gray-500 truncate">{lead.company}</p>
                            )}
                            <Badge variant="neutral" className="mt-1 text-xs">
                              {formatDesired(lead)}
                            </Badge>
                            {lead.nextFollowUpAt && (
                              <p className="text-xs text-amber-600 mt-1">
                                Siguiente: {formatDate(lead.nextFollowUpAt)}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <select
                              value={lead.status}
                              onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                              className="text-xs rounded border border-gray-200 px-2 py-1 bg-white"
                            >
                              {STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => openEdit(lead)}
                              className="p-1 text-gray-400 hover:text-indigo-600"
                              aria-label="Editar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(lead)}
                              className="p-1 text-gray-400 hover:text-red-600"
                              aria-label="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </Card>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === "matches" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches.length === 0 ? (
            <Card className="col-span-full py-12 text-center text-gray-500">
              No hay leads con oficinas disponibles que coincidan.
            </Card>
          ) : (
            matches.map(({ lead, matches: offices }) => (
              <Card key={lead.id} className="overflow-hidden">
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900">{lead.name}</p>
                      {lead.company && <p className="text-sm text-gray-500">{lead.company}</p>}
                      <p className="text-xs text-gray-600 mt-1">{formatDesired(lead)}</p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(lead)}
                        className="p-1.5 text-gray-400 hover:text-indigo-600"
                        aria-label="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(lead)}
                        className="p-1.5 text-gray-400 hover:text-red-600"
                        aria-label="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-600 mb-2">Oficinas disponibles:</p>
                    <ul className="space-y-1">
                      {offices.map((s) => (
                        <li key={s.id} className="flex items-center gap-2 text-sm">
                          <ArrowRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                          <span>
                            {s.name} - {s.capacity} personas
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleConvertToGanado(lead.id)}
                    className="w-full"
                  >
                    <UserCheck className="w-4 h-4" />
                    Marcar como GANADO
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLead ? "Editar Lead" : "Nuevo Lead"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nombre"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            <Input
              label="Teléfono"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>
          <Input
            label="Empresa"
            value={form.company}
            onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
          />
          <Select
            label="Tipo deseado"
            options={DESIRED_TYPES}
            value={form.desiredType}
            onChange={(e) => setForm((f) => ({ ...f, desiredType: e.target.value }))}
          />
          {form.desiredType === "OFFICE" && (
            <Input
              label="Capacidad deseada (personas)"
              type="number"
              min={1}
              value={form.desiredCapacity ?? ""}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  desiredCapacity: e.target.value ? parseInt(e.target.value, 10) : undefined,
                }))
              }
            />
          )}
          <Select
            label="Estado"
            options={STATUSES.map((s) => ({ value: s.value, label: s.label }))}
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
          />
          <Input
            label="Próximo seguimiento"
            type="datetime-local"
            value={form.nextFollowUpAt}
            onChange={(e) => setForm((f) => ({ ...f, nextFollowUpAt: e.target.value }))}
          />
          <Textarea
            label="Notas"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            rows={3}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading}>
              {editingLead ? "Guardar" : "Crear"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Confirmar eliminación"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-gray-600">
              ¿Eliminar el lead <strong>{deleteTarget.name}</strong>? Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancelar
              </Button>
              <Button variant="danger" onClick={handleDelete} loading={loading}>
                Eliminar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
