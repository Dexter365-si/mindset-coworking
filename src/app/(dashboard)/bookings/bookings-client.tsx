"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  format,
  startOfWeek,
  addDays,
  isSameDay,
  setHours,
  setMinutes,
  differenceInMinutes,
  parseISO,
} from "date-fns";
import { es } from "date-fns/locale";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  List,
  Calendar,
  Pencil,
  XCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DataTable } from "@/components/ui/table";
import {
  createBooking,
  updateBooking,
  updateBookingStatus,
} from "@/lib/actions/bookings";

type BookingStatus = "CONFIRMADA" | "SENADA" | "CANCELADA";

type Space = {
  id: string;
  name: string;
  type: string;
};

type Coworker = {
  id: string;
  name: string;
  email: string;
};

type Booking = {
  id: string;
  spaceId: string;
  coworkerId: string;
  startDateTime: Date | string;
  endDateTime: Date | string;
  status: BookingStatus;
  notes?: string | null;
  space: Space;
  coworker: Coworker;
};

const STATUS_LABELS: Record<BookingStatus, string> = {
  CONFIRMADA: "Confirmada",
  SENADA: "Señada",
  CANCELADA: "Cancelada",
};

const HOUR_START = 8;
const HOUR_END = 20;
const MINUTES_PER_ROW = 30;
const TOTAL_ROWS = ((HOUR_END - HOUR_START) * 60) / MINUTES_PER_ROW;

function toDateTimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface BookingsClientProps {
  bookings: Booking[];
  spaces: Space[];
  coworkers: Coworker[];
}

export function BookingsClient({
  bookings: initialBookings,
  spaces,
  coworkers,
}: BookingsClientProps) {
  const router = useRouter();
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter to SUM spaces only
  const sumSpaceIds = new Set(spaces.map((s) => s.id));
  const bookings = initialBookings.filter((b) => sumSpaceIds.has(b.spaceId));

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const openCreateModal = () => {
    setEditingBooking(null);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (booking: Booking) => {
    setEditingBooking(booking);
    setError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingBooking(null);
    setError(null);
  };

  const prevWeek = () =>
    setWeekStart((d) => addDays(d, -7));
  const nextWeek = () =>
    setWeekStart((d) => addDays(d, 7));

  // Bookings for current week
  const weekEnd = addDays(weekStart, 7);
  const weekBookings = bookings.filter((b) => {
    const start = typeof b.startDateTime === "string"
      ? parseISO(b.startDateTime)
      : new Date(b.startDateTime);
    const end = typeof b.endDateTime === "string"
      ? parseISO(b.endDateTime)
      : new Date(b.endDateTime);
    return start < weekEnd && end > weekStart;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Reservas SUM</h1>
        <div className="flex gap-2">
          <Button onClick={openCreateModal} size="md">
            <Plus className="w-4 h-4" />
            Nueva Reserva
          </Button>
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => setView("calendar")}
              className={`px-4 py-2 text-sm font-medium flex items-center gap-2 transition-colors ${
                view === "calendar"
                  ? "bg-indigo-100 text-indigo-700"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Calendar className="w-4 h-4" />
              Calendario
            </button>
            <button
              onClick={() => setView("list")}
              className={`px-4 py-2 text-sm font-medium flex items-center gap-2 transition-colors ${
                view === "list"
                  ? "bg-indigo-100 text-indigo-700"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <List className="w-4 h-4" />
              Lista
            </button>
          </div>
        </div>
      </div>

      {view === "calendar" && (
        <Card>
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={prevWeek}>
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                <span className="text-lg font-semibold text-gray-900 min-w-[200px] text-center">
                  {format(weekStart, "d MMM", { locale: es })} -{" "}
                  {format(addDays(weekStart, 6), "d MMM yyyy", { locale: es })}
                </span>
                <Button variant="ghost" size="sm" onClick={nextWeek}>
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto relative">
              <div
                className="min-w-[800px]"
                style={{
                  display: "grid",
                  gridTemplateColumns: "56px repeat(7, 1fr)",
                  gridTemplateRows: `40px repeat(${TOTAL_ROWS}, 32px)`,
                }}
              >
                {/* Header: time spacer */}
                <div className="border-b border-r border-gray-200" />
                {/* Header: day columns */}
                {weekDays.map((day) => (
                  <div
                    key={day.toISOString()}
                    className="border-b border-r border-gray-200 last:border-r-0 p-2 text-center text-sm font-medium text-gray-700"
                  >
                    {format(day, "EEE d", { locale: es })}
                  </div>
                ))}

                {/* Time labels + day cells */}
                {Array.from({ length: TOTAL_ROWS }, (_, rowIndex) => {
                  const hour = HOUR_START + Math.floor(rowIndex / 2);
                  const minute = (rowIndex % 2) * MINUTES_PER_ROW;
                  const rowStart = setMinutes(
                    setHours(new Date(weekStart), hour),
                    minute
                  );
                  return (
                    <React.Fragment key={rowIndex}>
                      <div className="border-b border-r border-gray-100 text-xs text-gray-500 py-1 pl-1">
                        {minute === 0 ? format(rowStart, "HH:mm") : ""}
                      </div>
                      {weekDays.map((day) => (
                        <div
                          key={`${day.toISOString()}-${rowIndex}`}
                          className="border-b border-r border-gray-100 last:border-r-0"
                        />
                      ))}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Booking overlays - absolute positioned over day columns */}
              <div
                className="min-w-[800px] absolute top-0 left-0 right-0 bottom-0 pointer-events-none grid"
                style={{
                  gridTemplateColumns: "56px repeat(7, 1fr)",
                  gridTemplateRows: `40px repeat(${TOTAL_ROWS}, 32px)`,
                }}
              >
                {/* Spacer for time column */}
                <div style={{ gridColumn: 1, gridRow: "1 / -1" }} />
                {weekDays.map((day, dayIndex) => {
                  const dayStart = new Date(day);
                  dayStart.setHours(HOUR_START, 0, 0, 0);
                  const dayEnd = new Date(day);
                  dayEnd.setHours(HOUR_END, 0, 0, 0);
                  const totalDayMinutes =
                    (dayEnd.getTime() - dayStart.getTime()) / (60 * 1000);

                  const dayBookings = weekBookings.filter((b) => {
                    const start =
                      typeof b.startDateTime === "string"
                        ? parseISO(b.startDateTime)
                        : new Date(b.startDateTime);
                    return isSameDay(start, day);
                  });

                  return (
                    <div
                      key={day.toISOString()}
                      className="relative pointer-events-auto"
                      style={{
                        gridColumn: dayIndex + 2,
                        gridRow: "2 / -1",
                      }}
                    >
                      <div className="absolute inset-0">
                        {dayBookings.map((b) => {
                          const start =
                            typeof b.startDateTime === "string"
                              ? parseISO(b.startDateTime)
                              : new Date(b.startDateTime);
                          const end =
                            typeof b.endDateTime === "string"
                              ? parseISO(b.endDateTime)
                              : new Date(b.endDateTime);

                          const clampedStart =
                            start < dayStart ? dayStart : start;
                          const clampedEnd = end > dayEnd ? dayEnd : end;

                          const topOffset =
                            (differenceInMinutes(clampedStart, dayStart) /
                              totalDayMinutes) *
                            100;
                          const height =
                            (differenceInMinutes(clampedEnd, clampedStart) /
                              totalDayMinutes) *
                            100;

                          const isCancelada = b.status === "CANCELADA";
                          const bgColor =
                            b.status === "CONFIRMADA"
                              ? "bg-indigo-500"
                              : b.status === "SENADA"
                                ? "bg-amber-500"
                                : "bg-gray-400";

                          return (
                            <div
                              key={b.id}
                              className={`absolute left-1 right-1 rounded px-2 py-1 text-white text-xs overflow-hidden cursor-pointer hover:opacity-90 ${
                                isCancelada
                                  ? "bg-gray-400 line-through opacity-70"
                                  : bgColor
                              }`}
                              style={{
                                top: `${topOffset}%`,
                                height: `${height}%`,
                                minHeight: "24px",
                              }}
                              onClick={() =>
                                !isCancelada && openEditModal(b)
                              }
                              title={`${b.coworker.name} - ${format(start, "HH:mm")} - ${format(end, "HH:mm")}`}
                            >
                              <div className="font-medium truncate">
                                {b.coworker.name}
                              </div>
                              <div className="text-[10px] opacity-90 truncate">
                                {format(start, "HH:mm")} -{" "}
                                {format(end, "HH:mm")}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {view === "list" && (
        <Card>
          <DataTable<Booking>
            keyField="id"
            data={[...bookings].sort((a, b) => {
              const da =
                typeof a.startDateTime === "string"
                  ? parseISO(a.startDateTime)
                  : new Date(a.startDateTime);
              const db =
                typeof b.startDateTime === "string"
                  ? parseISO(b.startDateTime)
                  : new Date(b.startDateTime);
              return db.getTime() - da.getTime();
            })}
            emptyMessage="No hay reservas"
            columns={[
              {
                key: "startDateTime",
                header: "Fecha",
                render: (row) => {
                  const d =
                    typeof row.startDateTime === "string"
                      ? parseISO(row.startDateTime)
                      : new Date(row.startDateTime);
                  return format(d, "d MMM yyyy", { locale: es });
                },
              },
              {
                key: "startDateTime",
                header: "Hora inicio",
                render: (row) => {
                  const d =
                    typeof row.startDateTime === "string"
                      ? parseISO(row.startDateTime)
                      : new Date(row.startDateTime);
                  return format(d, "HH:mm", { locale: es });
                },
              },
              {
                key: "endDateTime",
                header: "Hora fin",
                render: (row) => {
                  const d =
                    typeof row.endDateTime === "string"
                      ? parseISO(row.endDateTime)
                      : new Date(row.endDateTime);
                  return format(d, "HH:mm", { locale: es });
                },
              },
              {
                key: "coworker",
                header: "Coworker",
                render: (row) => (
                  <span className="font-medium text-gray-900">
                    {row.coworker.name}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Estado",
                render: (row) => (
                  <Badge
                    variant={
                      row.status === "CONFIRMADA"
                        ? "info"
                        : row.status === "SENADA"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {STATUS_LABELS[row.status]}
                  </Badge>
                ),
              },
              {
                key: "notes",
                header: "Notas",
                render: (row) => (
                  <span className="text-gray-600 text-sm max-w-[150px] truncate block">
                    {row.notes || "—"}
                  </span>
                ),
              },
              {
                key: "actions",
                header: "Acciones",
                render: (row) => (
                  <div className="flex gap-2">
                    {row.status !== "CANCELADA" && (
                      <>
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
                          onClick={async () => {
                            try {
                              await updateBookingStatus(row.id, "CANCELADA");
                              router.refresh();
                            } catch {
                              // ignore
                            }
                          }}
                          aria-label="Cancelar"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </Card>
      )}

      <BookingModal
        open={modalOpen}
        onClose={closeModal}
        booking={editingBooking}
        spaces={spaces}
        coworkers={coworkers}
        loading={loading}
        setLoading={setLoading}
        error={error}
        setError={setError}
        onSuccess={() => {
          closeModal();
          router.refresh();
        }}
      />
    </div>
  );
}

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  booking: Booking | null;
  spaces: Space[];
  coworkers: Coworker[];
  loading: boolean;
  setLoading: (v: boolean) => void;
  error: string | null;
  setError: (v: string | null) => void;
  onSuccess: () => void;
}

function BookingModal({
  open,
  onClose,
  booking,
  spaces,
  coworkers,
  loading,
  setLoading,
  error,
  setError,
  onSuccess,
}: BookingModalProps) {
  const [spaceId, setSpaceId] = useState("");
  const [coworkerId, setCoworkerId] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [endDateTime, setEndDateTime] = useState("");
  const [status, setStatus] = useState<"CONFIRMADA" | "SENADA">("CONFIRMADA");
  const [notes, setNotes] = useState("");

  const isEdit = !!booking;

  useEffect(() => {
    if (!open) return;
    if (booking) {
      const start =
        typeof booking.startDateTime === "string"
          ? parseISO(booking.startDateTime)
          : new Date(booking.startDateTime);
      const end =
        typeof booking.endDateTime === "string"
          ? parseISO(booking.endDateTime)
          : new Date(booking.endDateTime);
      setSpaceId(booking.spaceId);
      setCoworkerId(booking.coworkerId);
      setStartDateTime(toDateTimeLocal(start));
      setEndDateTime(toDateTimeLocal(end));
      setStatus(
        booking.status === "CANCELADA" ? "CONFIRMADA" : booking.status
      );
      setNotes(booking.notes ?? "");
    } else {
      const now = new Date();
      const defaultStart = new Date(now);
      defaultStart.setMinutes(0, 0, 0);
      const defaultEnd = new Date(defaultStart);
      defaultEnd.setHours(defaultEnd.getHours() + 1, 0, 0, 0);
      setSpaceId(spaces[0]?.id ?? "");
      setCoworkerId(coworkers[0]?.id ?? "");
      setStartDateTime(toDateTimeLocal(defaultStart));
      setEndDateTime(toDateTimeLocal(defaultEnd));
      setStatus("CONFIRMADA");
      setNotes("");
    }
    setError(null);
  }, [open, booking, spaces, coworkers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isEdit && booking) {
        await updateBooking(booking.id, {
          spaceId,
          coworkerId,
          startDateTime,
          endDateTime,
          status,
          notes: notes.trim() || undefined,
        });
      } else {
        await createBooking({
          spaceId,
          coworkerId,
          startDateTime,
          endDateTime,
          status,
          notes: notes.trim() || undefined,
        });
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Editar reserva" : "Nueva reserva"}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        <Select
          label="Espacio SUM"
          id="booking-space"
          value={spaceId}
          onChange={(e) => setSpaceId(e.target.value)}
          options={spaces.map((s) => ({ value: s.id, label: s.name }))}
          required
        />

        <Select
          label="Coworker"
          id="booking-coworker"
          value={coworkerId}
          onChange={(e) => setCoworkerId(e.target.value)}
          options={coworkers.map((c) => ({ value: c.id, label: c.name }))}
          required
        />

        <Input
          label="Inicio"
          id="booking-start"
          type="datetime-local"
          value={startDateTime}
          onChange={(e) => setStartDateTime(e.target.value)}
          required
        />

        <Input
          label="Fin"
          id="booking-end"
          type="datetime-local"
          value={endDateTime}
          onChange={(e) => setEndDateTime(e.target.value)}
          required
        />

        <Select
          label="Estado"
          id="booking-status"
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as "CONFIRMADA" | "SENADA")
          }
          options={[
            { value: "CONFIRMADA", label: "Confirmada" },
            { value: "SENADA", label: "Señada" },
          ]}
        />

        <Textarea
          label="Notas (opcional)"
          id="booking-notes"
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
            {isEdit ? "Guardar cambios" : "Crear reserva"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
