"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/input";
import {
  Building2,
  Users,
  CalendarDays,
  AlertTriangle,
  ArrowRightLeft,
  Clock,
  Package,
  UserPlus,
  LogIn,
  LogOut,
} from "lucide-react";
import { createCheckIn, doCheckOut } from "@/lib/actions/checkins";
import { format } from "date-fns";
import { es } from "date-fns/locale";

type DashboardData = Awaited<ReturnType<typeof import("@/lib/queries/dashboard").getDashboardData>>;

export function DashboardClient({ data }: { data: DashboardData }) {
  const [checkInModal, setCheckInModal] = useState(false);
  const [checkOutModal, setCheckOutModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedCoworker, setSelectedCoworker] = useState("");
  const [selectedCheckIn, setSelectedCheckIn] = useState("");

  const alertCount =
    data.sumOverlaps.length +
    data.expiringContracts.length +
    data.matchingLeads.length +
    data.stockAlerts.length;

  async function handleCheckIn() {
    if (!selectedCoworker || data.flexSpaces.length === 0) return;
    setLoading(true);
    try {
      await createCheckIn({ spaceId: data.flexSpaces[0].id, coworkerId: selectedCoworker });
      setCheckInModal(false);
      setSelectedCoworker("");
    } catch {
      // Error handled silently
    }
    setLoading(false);
  }

  async function handleCheckOut() {
    if (!selectedCheckIn) return;
    setLoading(true);
    try {
      await doCheckOut(selectedCheckIn);
      setCheckOutModal(false);
      setSelectedCheckIn("");
    } catch {
      // Error handled silently
    }
    setLoading(false);
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">
          {format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Oficinas</p>
              <p className="text-2xl font-bold text-gray-900">{data.officeOccupancy}%</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {data.occupiedOffices}/{data.totalOffices} ocupadas
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Flex</p>
              <p className="text-2xl font-bold text-gray-900">{data.activeFlexCheckIns}/{data.totalFlexCapacity}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {data.flexAvailable} disponibles
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <CalendarDays className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">SUM</p>
              <p className="text-2xl font-bold text-gray-900">{data.upcomingBookings.length}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">proximas reservas</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${alertCount > 0 ? "bg-red-100" : "bg-gray-100"}`}>
              <AlertTriangle className={`w-5 h-5 ${alertCount > 0 ? "text-red-600" : "text-gray-400"}`} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Alertas</p>
              <p className="text-2xl font-bold text-gray-900">{alertCount}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">requieren atencion</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Offices Card */}
        <Card title="Oficinas" subtitle={`${data.officeOccupancy}% ocupacion`}>
          <div className="space-y-3">
            {data.offices.map((office) => (
              <div key={office.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="font-medium text-gray-900">{office.name}</p>
                  <p className="text-xs text-gray-400">Cap: {office.capacity} | ${office.price?.toLocaleString()}/mes</p>
                </div>
                <div className="flex items-center gap-2">
                  {office.status === "MAINTENANCE" ? (
                    <Badge variant="neutral">Mantenimiento</Badge>
                  ) : office.occupied ? (
                    <>
                      <Badge variant="danger">Ocupada</Badge>
                      {office.expiringSoon && <Badge variant="warning">Por vencer</Badge>}
                    </>
                  ) : (
                    <Badge variant="success">Disponible</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Flex Card */}
        <Card
          title="Flex Zone"
          subtitle={`${data.activeFlexCheckIns} activos / ${data.totalFlexCapacity} puestos`}
          action={
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setCheckInModal(true)}>
                <LogIn className="w-4 h-4" /> Check-in
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setCheckOutModal(true)}>
                <LogOut className="w-4 h-4" /> Check-out
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            {data.todayCheckIns.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Sin check-ins activos hoy</p>
            ) : (
              data.todayCheckIns.map((ci) => (
                <div key={ci.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900">{ci.coworker.name}</p>
                    <p className="text-xs text-gray-400">
                      Ingreso: {format(new Date(ci.checkInAt), "HH:mm")}
                    </p>
                  </div>
                  <Badge variant="info">Activo</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* SUM Card */}
        <Card
          title="Sala de Reuniones (SUM)"
          subtitle="Proximas reservas"
          action={
            <a href="/bookings" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
              Ver calendario
            </a>
          }
        >
          <div className="space-y-3">
            {data.upcomingBookings.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Sin reservas proximas</p>
            ) : (
              data.upcomingBookings.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900">{b.coworker.name}</p>
                    <p className="text-xs text-gray-400">
                      {format(new Date(b.startDateTime), "dd/MM HH:mm")} - {format(new Date(b.endDateTime), "HH:mm")}
                    </p>
                    {b.notes && <p className="text-xs text-gray-400">{b.notes}</p>}
                  </div>
                  <Badge variant={b.status === "CONFIRMADA" ? "success" : b.status === "SENADA" ? "warning" : "neutral"}>
                    {b.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Alerts Card */}
        <Card title="Alertas" subtitle={`${alertCount} alertas activas`}>
          <div className="space-y-3">
            {data.sumOverlaps.map((overlap, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-50">
                <ArrowRightLeft className="w-4 h-4 text-red-500 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-700">Choque SUM detectado</p>
                  <p className="text-xs text-gray-400">Reservas {overlap.a.slice(0, 8)} y {overlap.b.slice(0, 8)}</p>
                </div>
              </div>
            ))}

            {data.expiringContracts.map((c) => (
              <div key={c.id} className="flex items-center gap-3 py-2 border-b border-gray-50">
                <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-amber-700">Contrato por vencer</p>
                  <p className="text-xs text-gray-400">
                    {c.coworker.name} - {c.space.name} (vence {c.endDate ? format(new Date(c.endDate), "dd/MM/yyyy") : "N/A"})
                  </p>
                </div>
              </div>
            ))}

            {data.matchingLeads.length > 0 && (
              <div className="flex items-center gap-3 py-2 border-b border-gray-50">
                <UserPlus className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-blue-700">
                    {data.matchingLeads.length} lead(s) compatibles
                  </p>
                  <p className="text-xs text-gray-400">Hay oficinas disponibles que matchean con leads en espera</p>
                </div>
              </div>
            )}

            {data.stockAlerts.map((item) => (
              <div key={item.id} className="flex items-center gap-3 py-2 border-b border-gray-50">
                <Package className="w-4 h-4 text-orange-500 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-orange-700">Stock bajo: {item.name}</p>
                  <p className="text-xs text-gray-400">
                    Actual: {item.currentStock} {item.unit} (min: {item.stockMinimo})
                  </p>
                </div>
              </div>
            ))}

            {alertCount === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Sin alertas activas</p>
            )}
          </div>
        </Card>
      </div>

      {/* Check-in Modal */}
      <Modal open={checkInModal} onClose={() => setCheckInModal(false)} title="Nuevo Check-in Flex">
        <div className="space-y-4">
          <Select
            label="Coworker"
            id="checkin-coworker"
            value={selectedCoworker}
            onChange={(e) => setSelectedCoworker(e.target.value)}
            options={[
              { value: "", label: "Seleccionar coworker..." },
              ...data.todayCheckIns
                .map((ci) => ({ value: ci.coworker.id, label: ci.coworker.name }))
                .concat([]) // placeholder - in real app, load all active coworkers
            ]}
          />
          <p className="text-xs text-gray-400">
            Disponibles: {data.flexAvailable} de {data.totalFlexCapacity} puestos
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCheckInModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCheckIn} loading={loading} disabled={!selectedCoworker}>
              Registrar Check-in
            </Button>
          </div>
        </div>
      </Modal>

      {/* Check-out Modal */}
      <Modal open={checkOutModal} onClose={() => setCheckOutModal(false)} title="Check-out Flex">
        <div className="space-y-4">
          <Select
            label="Check-in activo"
            id="checkout-checkin"
            value={selectedCheckIn}
            onChange={(e) => setSelectedCheckIn(e.target.value)}
            options={[
              { value: "", label: "Seleccionar..." },
              ...data.todayCheckIns.map((ci) => ({
                value: ci.id,
                label: `${ci.coworker.name} (${format(new Date(ci.checkInAt), "HH:mm")})`,
              })),
            ]}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCheckOutModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCheckOut} loading={loading} disabled={!selectedCheckIn}>
              Registrar Check-out
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
