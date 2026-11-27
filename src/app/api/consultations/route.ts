import { NextRequest, NextResponse } from "next/server";
import { listConsultations, saveConsultation } from "@/lib/storage";
import { ConsultationRecord } from "@/types/intake";

export async function GET() {
  try {
    const result = await listConsultations();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to list consultations:", error);
    return NextResponse.json({ error: "Failed to load consultations." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as Partial<ConsultationRecord>;
    if (!payload.originalTranscript?.trim()) {
      return NextResponse.json(
        { error: "Transcript is required to save a consultation." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const record: ConsultationRecord = {
      id: payload.id || `cons-${Date.now()}`,
      patientName: payload.patientName?.trim() || "Walk-in Patient",
      patientAge: payload.patientAge?.trim() || undefined,
      preferredLanguage: payload.preferredLanguage ?? "en",
      consentGiven: Boolean(payload.consentGiven),
      consentTimestamp: payload.consentTimestamp || now,
      originalTranscript: payload.originalTranscript.trim(),
      editedTranscript: (payload.editedTranscript ?? payload.originalTranscript).trim(),
      extractedInfo: payload.extractedInfo ?? {
        mainSymptoms: [],
        duration: null,
        severity: null,
        associatedSymptoms: [],
        existingConditions: [],
        currentMedications: [],
        knownAllergies: [],
        relevantMedicalHistory: [],
        uncertainDetails: [],
        missingInformation: [],
      },
      followUpQA: payload.followUpQA ?? [],
      clinicalSummary: payload.clinicalSummary ?? "",
      doctorNotes: payload.doctorNotes ?? "",
      reviewStatus: payload.reviewStatus ?? "pending_review",
      reviewedBy: payload.reviewedBy,
      reviewedAt: payload.reviewedAt,
      aiMode: payload.aiMode ?? "demo",
      createdAt: payload.createdAt || now,
      updatedAt: now,
    };

    const saved = await saveConsultation(record);
    return NextResponse.json({ record: saved }, { status: 201 });
  } catch (error) {
    console.error("Failed to save consultation:", error);
    return NextResponse.json({ error: "Failed to save consultation." }, { status: 500 });
  }
}
