export type LanguageCode = "en" | "ta" | "hi";

export type ReviewStatus = "pending_review" | "reviewed";

export type AiMode = "gemini" | "openai" | "demo";

export interface ExtractedMedicalInfo {
  mainSymptoms: string[];
  duration: string | null;
  severity: string | null;
  associatedSymptoms: string[];
  existingConditions: string[];
  currentMedications: string[];
  knownAllergies: string[];
  relevantMedicalHistory: string[];
  uncertainDetails: string[];
  missingInformation: string[];
}

export interface QuickReplyOption {
  label: string;
  value: string;
}

export interface FollowUpQuestion {
  id: string;
  field: keyof ExtractedMedicalInfo | "general";
  questionEn: string;
  questionLocalized: string;
  hint?: string;
  quickReplies: QuickReplyOption[];
}

export interface FollowUpQA {
  questionId: string;
  field: string;
  question: string;
  answer: string;
  answeredVia: "voice" | "text" | "quick_reply";
  timestamp: string;
}

export interface ConsultationRecord {
  id: string;
  patientName: string;
  patientAge?: string;
  preferredLanguage: LanguageCode;
  consentGiven: boolean;
  consentTimestamp?: string;
  originalTranscript: string;
  editedTranscript: string;
  extractedInfo: ExtractedMedicalInfo;
  followUpQA: FollowUpQA[];
  clinicalSummary: string;
  doctorNotes: string;
  reviewStatus: ReviewStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  aiMode: AiMode;
  createdAt: string;
  updatedAt: string;
}

export interface ExtractionResponse {
  extractedInfo: ExtractedMedicalInfo;
  nextFollowUp: FollowUpQuestion | null;
  clinicalSummary: string;
  aiMode: AiMode;
  notice?: string;
}
