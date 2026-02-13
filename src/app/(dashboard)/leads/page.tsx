import { getLeads, getLeadMatches } from "@/lib/actions/leads";
import { LeadsClient } from "./leads-client";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const [leads, matches] = await Promise.all([getLeads(), getLeadMatches()]);
  return <LeadsClient leads={leads} matches={matches} />;
}
