import { PatientWorkspace } from "@/components/PatientWorkspace";
import { getActiveAiMode } from "@/lib/ai-extractor";
import { listConsultations } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const aiMode = getActiveAiMode();
  const { records, storageBackend } = await listConsultations();

  return (
    <PatientWorkspace
      initialConsultations={records}
      initialAiMode={aiMode}
      initialStorageBackend={storageBackend}
    />
  );
}
