import { auth } from "@/lib/auth";

type Permission =
  | "spaces:read"
  | "spaces:write"
  | "spaces:delete"
  | "coworkers:read"
  | "coworkers:write"
  | "coworkers:delete"
  | "contracts:read"
  | "contracts:write"
  | "contracts:delete"
  | "bookings:read"
  | "bookings:write"
  | "bookings:delete"
  | "leads:read"
  | "leads:write"
  | "leads:delete"
  | "inventory:read"
  | "inventory:write"
  | "inventory:delete"
  | "checkins:read"
  | "checkins:write"
  | "audit:read";

const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  ADMIN: [
    "spaces:read", "spaces:write", "spaces:delete",
    "coworkers:read", "coworkers:write", "coworkers:delete",
    "contracts:read", "contracts:write", "contracts:delete",
    "bookings:read", "bookings:write", "bookings:delete",
    "leads:read", "leads:write", "leads:delete",
    "inventory:read", "inventory:write", "inventory:delete",
    "checkins:read", "checkins:write",
    "audit:read",
  ],
  RECEPCION: [
    "spaces:read",
    "coworkers:read", "coworkers:write",
    "contracts:read",
    "bookings:read", "bookings:write",
    "leads:read", "leads:write",
    "inventory:read",
    "checkins:read", "checkins:write",
  ],
  CONTABILIDAD: [
    "spaces:read",
    "coworkers:read",
    "contracts:read", "contracts:write",
    "bookings:read",
    "leads:read",
    "inventory:read", "inventory:write",
    "checkins:read",
    "audit:read",
  ],
};

export function hasPermission(role: string, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export async function requirePermission(permission: Permission) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("No autenticado");
  }
  if (!hasPermission(session.user.role, permission)) {
    throw new Error("Sin permisos suficientes");
  }
  return session;
}
