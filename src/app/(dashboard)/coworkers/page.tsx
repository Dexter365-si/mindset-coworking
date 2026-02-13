import { Suspense } from "react";
import { getCoworkers } from "@/lib/actions/coworkers";
import { CoworkersClient } from "./coworkers-client";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ search?: string }>;
}

export default async function CoworkersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const coworkers = await getCoworkers(search);

  return (
    <Suspense fallback={<div className="p-6">Cargando...</div>}>
      <CoworkersClient coworkers={coworkers} />
    </Suspense>
  );
}
