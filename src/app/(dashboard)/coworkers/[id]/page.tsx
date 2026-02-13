import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeft } from "lucide-react";
import { getCoworkerDetail } from "@/lib/actions/coworkers";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
  MOROSO: "Moroso",
};

const CONTRACT_STATUS: Record<string, "success" | "neutral" | "danger"> = {
  ACTIVO: "success",
  FINALIZADO: "neutral",
  CANCELADO: "danger",
};

const BOOKING_STATUS: Record<string, "success" | "warning" | "danger"> = {
  CONFIRMADA: "success",
  SENADA: "warning",
  CANCELADA: "danger",
};

export default async function CoworkerDetailPage({ params }: PageProps) {
  const { id } = await params;
  const coworker = await getCoworkerDetail(id);

  if (!coworker) {
    return (
      <div className="space-y-6">
        <Link href="/coworkers">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver a Coworkers
          </Button>
        </Link>
        <Card>
          <p className="text-gray-500">Coworker no encontrado.</p>
        </Card>
      </div>
    );
  }

  const bookingsSUM = coworker.bookings.filter(
    (b) => b.space.type === "SUM"
  );
  const checkInsFlex = coworker.checkIns.filter(
    (c) => c.space.type === "FLEX"
  );

  const statusVariant =
    coworker.status === "ACTIVO"
      ? "success"
      : coworker.status === "INACTIVO"
        ? "neutral"
        : "danger";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/coworkers">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver a Coworkers
          </Button>
        </Link>
      </div>

      <Card title={coworker.name} subtitle={coworker.email}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Email
            </p>
            <p className="text-sm text-gray-900">{coworker.email}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Teléfono
            </p>
            <p className="text-sm text-gray-900">
              {coworker.phone ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Empresa
            </p>
            <p className="text-sm text-gray-900">
              {coworker.company ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Estado
            </p>
            <Badge variant={statusVariant}>
              {STATUS_LABELS[coworker.status]}
            </Badge>
          </div>
        </div>
        {coworker.notes && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs font-medium text-gray-500 uppercase">
              Notas
            </p>
            <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
              {coworker.notes}
            </p>
          </div>
        )}
      </Card>

      <Card title="Contratos">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Espacio
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Fecha inicio
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Fecha fin
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Monto mensual
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {coworker.contracts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm text-gray-400"
                  >
                    No hay contratos
                  </td>
                </tr>
              ) : (
                coworker.contracts.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {c.space.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {format(new Date(c.startDate), "dd MMM yyyy", {
                        locale: es,
                      })}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {c.endDate
                        ? format(new Date(c.endDate), "dd MMM yyyy", {
                            locale: es,
                          })
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      ${c.monthlyAmount.toLocaleString("es-CL")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={CONTRACT_STATUS[c.status]}>
                        {c.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Reservas SUM">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Espacio
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Fecha y hora
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookingsSUM.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-sm text-gray-400"
                  >
                    No hay reservas SUM
                  </td>
                </tr>
              ) : (
                bookingsSUM.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {b.space.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {format(new Date(b.startDateTime), "dd MMM yyyy HH:mm", {
                        locale: es,
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={BOOKING_STATUS[b.status]}>
                        {b.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Check-ins Flex">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Espacio
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Check-in
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Check-out
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {checkInsFlex.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-sm text-gray-400"
                  >
                    No hay check-ins Flex
                  </td>
                </tr>
              ) : (
                checkInsFlex.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {c.space.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {format(new Date(c.checkInAt), "dd MMM yyyy HH:mm", {
                        locale: es,
                      })}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {c.checkOutAt
                        ? format(new Date(c.checkOutAt), "dd MMM yyyy HH:mm", {
                            locale: es,
                          })
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
