import { NextRequest, NextResponse } from "next/server";
import { getConsultationById, saveConsultation } from "@/lib/storage";
import { ConsultationRecord } from "@/types/intake";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await getConsultationById(id);
    if (!record) {
      return NextResponse.json({ error: "Consultation not found." }, { status: 404 });
    }
    return NextResponse.json({ record });
  } catch (error) {
    console.error("Failed to fetch consultation:", error);
    return NextResponse.json({ error: "Failed to fetch consultation." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await getConsultationById(id);
    if (!existing) {
      return NextResponse.json({ error: "Consultation not found." }, { status: 404 });
    }

    const updates = (await req.json()) as Partial<ConsultationRecord>;
    const now = new Date().toISOString();

    const updated: ConsultationRecord = {
      ...existing,
      patientName: updates.patientName !== undefined ? updates.patientName : existing.patientName,
      patientAge: updates.patientAge !== undefined ? updates.patientAge : existing.patientAge,
      editedTranscript:
        updates.editedTranscript !== undefined ? updates.editedTranscript : existing.editedTranscript,
      extractedInfo:
        updates.extractedInfo !== undefined ? updates.extractedInfo : existing.extractedInfo,
      clinicalSummary:
        updates.clinicalSummary !== undefined ? updates.clinicalSummary : existing.clinicalSummary,
      doctorNotes: updates.doctorNotes !== undefined ? updates.doctorNotes : existing.doctorNotes,
      reviewStatus:
        updates.reviewStatus !== undefined ? updates.reviewStatus : existing.reviewStatus,
      reviewedBy:
        updates.reviewStatus === "reviewed"
          ? updates.reviewedBy || existing.reviewedBy || "Attending Clinician"
          : updates.reviewedBy ?? existing.reviewedBy,
      reviewedAt:
        updates.reviewStatus === "reviewed"
          ? updates.reviewedAt || now
          : updates.reviewStatus === "pending_review"
            ? undefined
            : existing.reviewedAt,
      updatedAt: now,
    };

    const saved = await saveConsultation(updated);
    return NextResponse.json({ record: saved });
  } catch (error) {
    console.error("Failed to update consultation:", error);
    return NextResponse.json({ error: "Failed to update consultation." }, { status: 500 });
  }
}
