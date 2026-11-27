import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import { ConsultationRecord } from "@/types/intake";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "consultations.json");

let localCache: ConsultationRecord[] | null = null;

const SEED_CONSULTATIONS: ConsultationRecord[] = [
  {
    id: "cons-demo-ta-001",
    patientName: "Karthik Subramanian",
    patientAge: "34",
    preferredLanguage: "ta",
    consentGiven: true,
    consentTimestamp: "2026-11-27T05:30:00.000Z",
    originalTranscript:
      "Doctor, enakku three days ah fever irukku. Night time la romba adhigama irukku. Body pain um irukku.",
    editedTranscript:
      "Doctor, enakku three days ah fever irukku. Night time la romba adhigama irukku. Body pain um irukku.",
    extractedInfo: {
      mainSymptoms: ["Fever"],
      duration: "3 days",
      severity: "Worsens at night (patient reported higher intensity during night time)",
      associatedSymptoms: ["Body pain"],
      existingConditions: ["No existing medical conditions"],
      currentMedications: ["Took Paracetamol / Dolo 650 for fever"],
      knownAllergies: [],
      relevantMedicalHistory: [],
      uncertainDetails: ["Exact fever temperature reading (°F/°C) not yet measured or reported"],
      missingInformation: [
        "Known drug or food allergies",
        "Relevant past medical history / recent travel or sick contacts",
      ],
    },
    followUpQA: [
      {
        questionId: "fq-currentMedications",
        field: "currentMedications",
        question: "Are you currently taking any medicines (like fever tablets or daily prescriptions)?",
        answer: "Took Paracetamol / Dolo 650 for fever",
        answeredVia: "quick_reply",
        timestamp: "2026-11-27T05:31:00.000Z",
      },
      {
        questionId: "fq-existingConditions",
        field: "existingConditions",
        question: "Do you have any existing health conditions like diabetes, high blood pressure, or asthma?",
        answer: "No existing medical conditions",
        answeredVia: "quick_reply",
        timestamp: "2026-11-27T05:31:30.000Z",
      },
    ],
    clinicalSummary:
      'MEDIVAANI PATIENT INTAKE SUMMARY (NON-DIAGNOSTIC — REQUIRES CLINICIAN REVIEW)\n\nPatient Statement (Original): "Doctor, enakku three days ah fever irukku. Night time la romba adhigama irukku. Body pain um irukku."\n\nMain Symptoms: Fever\nDuration: 3 days\nSeverity / Pattern: Worsens at night (patient reported higher intensity during night time)\nAssociated Symptoms: Body pain\nExisting Medical Conditions: No existing medical conditions\nCurrent Medications: Took Paracetamol / Dolo 650 for fever\nKnown Allergies: Not reported\nRelevant Medical History: Not reported\n\nUncertain / Needs Clarification: Exact fever temperature reading (°F/°C) not yet measured or reported\nMissing Information: Known drug or food allergies; Relevant past medical history / recent travel or sick contacts',
    doctorNotes: "",
    reviewStatus: "pending_review",
    aiMode: "demo",
    createdAt: "2026-11-27T05:30:00.000Z",
    updatedAt: "2026-11-27T05:32:00.000Z",
  },
  {
    id: "cons-demo-hi-002",
    patientName: "Sunita Verma",
    patientAge: "46",
    preferredLanguage: "hi",
    consentGiven: true,
    consentTimestamp: "2026-11-26T14:15:00.000Z",
    originalTranscript:
      "Mujhe 4 din se sukhi khansi aur gala dard hai. Subah thoda kam rehta hai par raat ko badh jata hai.",
    editedTranscript:
      "Mujhe 4 din se sukhi khansi aur gala dard hai. Subah thoda kam rehta hai par raat ko badh jata hai.",
    extractedInfo: {
      mainSymptoms: ["Cough", "Sore throat"],
      duration: "4 days",
      severity: "Worsens at night",
      associatedSymptoms: [],
      existingConditions: ["Existing condition: Hypertension"],
      currentMedications: ["Daily BP tablet (Amlodipine 5mg)"],
      knownAllergies: ["No known allergies reported by patient"],
      relevantMedicalHistory: ["No relevant past medical history or sick contacts"],
      uncertainDetails: [],
      missingInformation: [],
    },
    followUpQA: [
      {
        questionId: "fq-knownAllergies",
        field: "knownAllergies",
        question: "Do you have any known allergies to medicines, food, or anything else?",
        answer: "No known allergies",
        answeredVia: "quick_reply",
        timestamp: "2026-11-26T14:16:00.000Z",
      },
    ],
    clinicalSummary:
      'MEDIVAANI PATIENT INTAKE SUMMARY (NON-DIAGNOSTIC — REQUIRES CLINICIAN REVIEW)\n\nPatient Statement (Original): "Mujhe 4 din se sukhi khansi aur gala dard hai. Subah thoda kam rehta hai par raat ko badh jata hai."\n\nMain Symptoms: Cough, Sore throat\nDuration: 4 days\nSeverity / Pattern: Worsens at night\nAssociated Symptoms: None reported\nExisting Medical Conditions: Existing condition: Hypertension\nCurrent Medications: Daily BP tablet (Amlodipine 5mg)\nKnown Allergies: No known allergies reported by patient\nRelevant Medical History: No relevant past medical history or sick contacts',
    doctorNotes: "Reviewed intake summary. Ready for throat examination during OPD visit.",
    reviewStatus: "reviewed",
    reviewedBy: "Dr. Meera Nair",
    reviewedAt: "2026-11-26T15:05:00.000Z",
    aiMode: "demo",
    createdAt: "2026-11-26T14:15:00.000Z",
    updatedAt: "2026-11-26T15:05:00.000Z",
  },
];

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

async function ensureLocalFile(): Promise<ConsultationRecord[]> {
  if (localCache) {
    return localCache;
  }
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const content = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(content) as ConsultationRecord[];
    localCache = Array.isArray(parsed) ? parsed : [...SEED_CONSULTATIONS];
    return localCache;
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    localCache = [...SEED_CONSULTATIONS];
    await fs.writeFile(DATA_FILE, JSON.stringify(localCache, null, 2), "utf8");
    return localCache;
  }
}

function mapSupabaseRow(row: Record<string, unknown>): ConsultationRecord {
  return {
    id: String(row.id),
    patientName: String(row.patient_name ?? "Anonymous Patient"),
    patientAge: row.patient_age ? String(row.patient_age) : undefined,
    preferredLanguage: (row.preferred_language as ConsultationRecord["preferredLanguage"]) ?? "en",
    consentGiven: Boolean(row.consent_given),
    consentTimestamp: row.consent_timestamp ? String(row.consent_timestamp) : undefined,
    originalTranscript: String(row.original_transcript ?? ""),
    editedTranscript: String(row.edited_transcript ?? ""),
    extractedInfo: row.extracted_info as ConsultationRecord["extractedInfo"],
    followUpQA: (row.follow_up_qa as ConsultationRecord["followUpQA"]) ?? [],
    clinicalSummary: String(row.clinical_summary ?? ""),
    doctorNotes: String(row.doctor_notes ?? ""),
    reviewStatus: (row.review_status as ConsultationRecord["reviewStatus"]) ?? "pending_review",
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : undefined,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : undefined,
    aiMode: (row.ai_mode as ConsultationRecord["aiMode"]) ?? "demo",
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listConsultations(): Promise<{
  records: ConsultationRecord[];
  storageBackend: "supabase" | "local";
}> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("consultations")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return {
          records: data.map((r) => mapSupabaseRow(r as Record<string, unknown>)),
          storageBackend: "supabase",
        };
      }
    } catch (err) {
      console.warn("Supabase list failed, using local JSON store:", err);
    }
  }

  const local = await ensureLocalFile();
  return {
    records: [...local].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    storageBackend: "local",
  };
}

export async function getConsultationById(id: string): Promise<ConsultationRecord | null> {
  const { records } = await listConsultations();
  return records.find((r) => r.id === id) ?? null;
}

export async function saveConsultation(record: ConsultationRecord): Promise<ConsultationRecord> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.from("consultations").upsert({
        id: record.id,
        patient_name: record.patientName,
        patient_age: record.patientAge ?? null,
        preferred_language: record.preferredLanguage,
        consent_given: record.consentGiven,
        consent_timestamp: record.consentTimestamp ?? null,
        original_transcript: record.originalTranscript,
        edited_transcript: record.editedTranscript,
        extracted_info: record.extractedInfo,
        follow_up_qa: record.followUpQA,
        clinical_summary: record.clinicalSummary,
        doctor_notes: record.doctorNotes,
        review_status: record.reviewStatus,
        reviewed_by: record.reviewedBy ?? null,
        reviewed_at: record.reviewedAt ?? null,
        ai_mode: record.aiMode,
        created_at: record.createdAt,
        updated_at: record.updatedAt,
      });
      if (!error) return record;
    } catch (err) {
      console.warn("Supabase save failed, falling back to local JSON store:", err);
    }
  }

  const local = await ensureLocalFile();
  const nextLocal = [...local];
  const idx = nextLocal.findIndex((item) => item.id === record.id);
  if (idx >= 0) {
    nextLocal[idx] = record;
  } else {
    nextLocal.unshift(record);
  }
  localCache = nextLocal;
  await fs.writeFile(DATA_FILE, JSON.stringify(nextLocal, null, 2), "utf8");
  return record;
}
