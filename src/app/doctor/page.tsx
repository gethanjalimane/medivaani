import { DoctorDashboard } from "@/components/DoctorDashboard";
import { getActiveAiMode } from "@/lib/ai-extractor";
import { listConsultations } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function DoctorPage() {
  const aiMode = getActiveAiMode();
  const { records, storageBackend } = await listConsultations();

  return (
    <DoctorDashboard
      initialRecords={records}
      initialAiMode={aiMode}
      initialStorageBackend={storageBackend}
    />
  );
}
