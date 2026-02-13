import { getSpaces } from "@/lib/actions/spaces";
import { SpacesClient } from "./spaces-client";

export const dynamic = "force-dynamic";

export default async function SpacesPage() {
  const spaces = await getSpaces();

  return <SpacesClient spaces={spaces} />;
}
