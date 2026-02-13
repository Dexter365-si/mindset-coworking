import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { getContracts } from "@/lib/actions/contracts";
import { getSpaces } from "@/lib/actions/spaces";
import { getCoworkers } from "@/lib/actions/coworkers";
import { ContractsClient } from "./contracts-client";

export const dynamic = "force-dynamic";

export default async function ContractsPage() {
  const [session, contracts, offices, coworkers] = await Promise.all([
    auth(),
    getContracts(),
    getSpaces("OFFICE"),
    getCoworkers(),
  ]);

  const canDelete = session?.user?.role
    ? hasPermission(session.user.role, "contracts:delete")
    : false;

  return (
    <ContractsClient
      contracts={contracts}
      offices={offices}
      coworkers={coworkers}
      canDelete={canDelete}
    />
  );
}
