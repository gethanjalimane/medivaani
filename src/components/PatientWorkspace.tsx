"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Edit3,
  History,
  Languages,
  Loader2,
  MessageSquarePlus,
  Mic,
  Printer,
  Save,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { ExtractedInfoPanel } from "@/components/ExtractedInfoPanel";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { runDemoExtraction } from "@/lib/ai-extractor";
import { LANGUAGE_OPTIONS } from "@/lib/i18n";
import {
  AiMode,
  ConsultationRecord,
  ExtractedMedicalInfo,
  ExtractionResponse,
  FollowUpQA,
  FollowUpQuestion,
  LanguageCode,
} from "@/types/intake";

type PatientScreen = "home" | "previous" | "intake";
type IntakeStep = "consent" | "symptoms" | "followup" | "summary";

interface PatientWorkspaceProps {
  initialConsultations?: ConsultationRecord[];
  initialAiMode?: AiMode;
  initialStorageBackend?: "supabase" | "local";
}

export function PatientWorkspace({
  initialConsultations = [],
  initialAiMode = "demo",
  initialStorageBackend = "local",
}: PatientWorkspaceProps) {
  const [screen, setScreen] = useState<PatientScreen>("home");
  const [step, setStep] = useState<IntakeStep>("consent");
  const [language, setLanguage] = useState<LanguageCode>("ta");
  const [aiMode, setAiMode] = useState<AiMode>(initialAiMode);
  const [storageBackend, setStorageBackend] = useState<"supabase" | "local">(
    initialStorageBackend
  );

  // Previous consultations state
  const [consultations, setConsultations] = useState<ConsultationRecord[]>(initialConsultations);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState<ConsultationRecord | null>(
    null
  );

  // Active consultation state
  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [consentTimestamp, setConsentTimestamp] = useState<string | undefined>();

  const [originalTranscript, setOriginalTranscript] = useState("");
  const [editedTranscript, setEditedTranscript] = useState("");
  const [hasCapturedInitial, setHasCapturedInitial] = useState(false);

  const [extractedInfo, setExtractedInfo] = useState<ExtractedMedicalInfo | null>(null);
  const [nextFollowUp, setNextFollowUp] = useState<FollowUpQuestion | null>(null);
  const [followUpQA, setFollowUpQA] = useState<FollowUpQA[]>([]);
  const [followUpAnswer, setFollowUpAnswer] = useState("");
  const [followUpSource, setFollowUpSource] = useState<"voice" | "text" | "quick_reply">("text");

  const [clinicalSummary, setClinicalSummary] = useState("");
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const strings = LANGUAGE_OPTIONS[language];

  const loadHealthAndConsultations = useCallback(async () => {
    setLoadingList(true);
    try {
      const [healthRes, listRes] = await Promise.all([
        fetch("/api/health"),
        fetch("/api/consultations"),
      ]);
      if (healthRes.ok) {
        const h = (await healthRes.json()) as {
          aiMode: AiMode;
          storageBackend: "supabase" | "local";
        };
        setAiMode(h.aiMode);
        setStorageBackend(h.storageBackend);
      }
      if (listRes.ok) {
        const data = (await listRes.json()) as { records: ConsultationRecord[] };
        setConsultations(data.records || []);
      }
    } catch {
      // Keep UI functional even if offline
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (initialConsultations.length === 0) {
      void loadHealthAndConsultations();
    }
  }, [initialConsultations.length, loadHealthAndConsultations]);

  const startNewConsultation = () => {
    setScreen("intake");
    setStep("symptoms");
    setPatientName("");
    setPatientAge("");
    setConsentGiven(false);
    setConsentTimestamp(undefined);
    setOriginalTranscript("");
    setEditedTranscript("");
    setHasCapturedInitial(false);
    setExtractedInfo(null);
    setNextFollowUp(null);
    setFollowUpQA([]);
    setFollowUpAnswer("");
    setClinicalSummary("");
    setIsEditingSummary(false);
    setSavedRecordId(null);
    setErrorMsg(null);
    setSaveSuccessMsg(null);
  };

  const handleTranscriptChange = (nextText: string, source: "voice" | "text" | "demo") => {
    setEditedTranscript(nextText);
    if (!hasCapturedInitial && nextText.trim().length > 0 && source !== "text") {
      setOriginalTranscript(nextText);
      if (nextText.split(" ").length >= 10) {
        setHasCapturedInitial(true);
      }
    } else if (!originalTranscript && nextText.trim()) {
      setOriginalTranscript(nextText);
    }
  };

  const runExtraction = async (transcriptToUse: string, qaList: FollowUpQA[]) => {
    setErrorMsg(null);
    if (aiMode === "demo") {
      const data = runDemoExtraction(transcriptToUse, qaList, language);
      setExtractedInfo(data.extractedInfo);
      setNextFollowUp(data.nextFollowUp);
      setClinicalSummary(data.clinicalSummary);
      return data;
    }

    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: transcriptToUse,
          followUpQA: qaList,
          language,
        }),
      });
      const data = (await res.json()) as ExtractionResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze symptoms.");
      }

      setExtractedInfo(data.extractedInfo);
      setNextFollowUp(data.nextFollowUp);
      setClinicalSummary(data.clinicalSummary);
      setAiMode(data.aiMode);
      return data;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not extract medical details.");
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeSymptoms = async () => {
    if (!consentGiven) {
      setErrorMsg("Please tick the recording consent checkbox before analyzing your symptoms.");
      return;
    }
    const clean = editedTranscript.trim();
    if (!clean) {
      setErrorMsg("Please speak or type your symptoms before continuing.");
      return;
    }
    const preservedOriginal = originalTranscript.trim() || clean;
    setOriginalTranscript(preservedOriginal);
    setHasCapturedInitial(true);

    const data = await runExtraction(clean, followUpQA);
    if (data) {
      setStep(data.nextFollowUp ? "followup" : "summary");
    }
  };

  const submitFollowUpAnswer = async (
    answerText: string,
    via: "voice" | "text" | "quick_reply"
  ) => {
    if (!nextFollowUp || !answerText.trim()) {
      setErrorMsg("Please speak, type, or choose a quick reply to answer.");
      return;
    }
    const newEntry: FollowUpQA = {
      questionId: nextFollowUp.id,
      field: nextFollowUp.field,
      question: nextFollowUp.questionEn,
      answer: answerText.trim(),
      answeredVia: via,
      timestamp: new Date().toISOString(),
    };
    const updatedQA = [...followUpQA, newEntry];
    setFollowUpQA(updatedQA);
    setFollowUpAnswer("");

    const data = await runExtraction(editedTranscript, updatedQA);
    if (data && !data.nextFollowUp) {
      setStep("summary");
    }
  };

  const skipCurrentFollowUp = async () => {
    if (!nextFollowUp) {
      setStep("summary");
      return;
    }
    const skippedEntry: FollowUpQA = {
      questionId: nextFollowUp.id,
      field: nextFollowUp.field,
      question: nextFollowUp.questionEn,
      answer: "Skipped by patient (not provided)",
      answeredVia: "text",
      timestamp: new Date().toISOString(),
    };
    const updatedQA = [...followUpQA, skippedEntry];
    setFollowUpQA(updatedQA);
    setFollowUpAnswer("");
    const data = await runExtraction(editedTranscript, updatedQA);
    if (data && !data.nextFollowUp) {
      setStep("summary");
    }
  };

  const handleSaveConsultation = async () => {
    if (!extractedInfo) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSaveSuccessMsg(null);
    try {
      const payload = {
        id: savedRecordId || undefined,
        patientName: patientName.trim() || "Walk-in Patient",
        patientAge: patientAge.trim() || undefined,
        preferredLanguage: language,
        consentGiven,
        consentTimestamp,
        originalTranscript: originalTranscript || editedTranscript,
        editedTranscript,
        extractedInfo,
        followUpQA,
        clinicalSummary,
        aiMode,
      };
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { record?: ConsultationRecord; error?: string };
      if (!res.ok || !data.record) {
        throw new Error(data.error || "Failed to save consultation.");
      }
      setSavedRecordId(data.record.id);
      setSaveSuccessMsg(strings.savedSuccess);
      setConsultations((prev) => {
        const exists = prev.some((r) => r.id === data.record!.id);
        return exists
          ? prev.map((r) => (r.id === data.record!.id ? data.record! : r))
          : [data.record!, ...prev];
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save consultation.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLaunchHackathonQuickDemo = async () => {
    setLanguage("ta");
    setScreen("intake");
    setPatientName("Karthik (Demo)");
    setPatientAge("34");
    setConsentGiven(true);
    setConsentTimestamp(new Date().toISOString());
    const stmt = LANGUAGE_OPTIONS.ta.sampleStatement;
    setOriginalTranscript(stmt);
    setEditedTranscript(stmt);
    setHasCapturedInitial(true);
    setFollowUpQA([]);
    setSavedRecordId(null);
    setSaveSuccessMsg(null);
    setErrorMsg(null);

    if (aiMode === "demo") {
      const data = runDemoExtraction(stmt, [], "ta");
      setExtractedInfo(data.extractedInfo);
      setNextFollowUp(data.nextFollowUp);
      setClinicalSummary(data.clinicalSummary);
      setStep(data.nextFollowUp ? "followup" : "summary");
    } else {
      setStep("symptoms");
    }
  };

  return (
    <div className="min-h-screen">
      <AppHeader aiMode={aiMode} storageBackend={storageBackend} />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Persistent Clinical Safety Banner */}
        <div className="no-print mb-6 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/90 px-4 py-3 text-sm text-brand-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p className="font-medium">{strings.safetyBanner}</p>
        </div>

        {/* SCREEN 1: PATIENT HOME */}
        {screen === "home" && (
          <div className="space-y-8">
            <section className="rounded-3xl border border-brand-100 bg-white p-6 shadow-sm sm:p-8">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 ring-1 ring-teal-200">
                  <Mic className="h-3.5 w-3.5" />
                  Voice-First Patient Intake
                </span>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Speak in your own language.
                </h1>
                <p className="mt-2 text-base text-slate-600 sm:text-lg">{strings.tagline}</p>
              </div>

              {/* Language Picker */}
              <div className="mt-6">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Languages className="h-4 w-4 text-teal-600" />
                  {strings.selectLanguage}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(["ta", "en", "hi"] as LanguageCode[]).map((code) => {
                    const opt = LANGUAGE_OPTIONS[code];
                    const active = language === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLanguage(code)}
                        className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
                          active
                            ? "border-teal-500 bg-teal-50/80 shadow-sm"
                            : "border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/40"
                        }`}
                      >
                        <span className="text-lg font-bold text-slate-900">{opt.nativeName}</span>
                        <span className="mt-0.5 text-xs font-medium text-slate-500">
                          {opt.englishName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Actions */}
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={startNewConsultation}
                  className="group flex flex-col items-start justify-between rounded-2xl bg-gradient-to-br from-teal-600 to-brand-600 p-6 text-left text-white shadow-md transition hover:from-teal-700 hover:to-brand-700"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
                    <Mic className="h-6 w-6" />
                  </div>
                  <div className="mt-5">
                    <h2 className="text-xl font-bold">{strings.startNew}</h2>
                    <p className="mt-1 text-sm text-teal-50">{strings.startNewDesc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
                    Begin Intake <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedHistoryRecord(null);
                    setScreen("previous");
                  }}
                  className="group flex flex-col items-start justify-between rounded-2xl border-2 border-brand-200 bg-brand-50/60 p-6 text-left text-slate-900 transition hover:border-brand-300 hover:bg-brand-50"
                >
                  <div className="flex w-full items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-sm">
                      <History className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-200">
                      {consultations.length} Saved
                    </span>
                  </div>
                  <div className="mt-5">
                    <h2 className="text-xl font-bold">{strings.viewPrevious}</h2>
                    <p className="mt-1 text-sm text-slate-600">{strings.viewPreviousDesc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                    View Records <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </button>
              </div>
            </section>

            {/* Hackathon Demo Card */}
            <section className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
                    <Sparkles className="h-4 w-4" />
                    Hackathon Live Demo Scenario (Tamil-English Code-Switching)
                  </div>
                  <p className="mt-1.5 font-medium italic text-slate-800">
                    &ldquo;{LANGUAGE_OPTIONS.ta.sampleStatement}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLaunchHackathonQuickDemo}
                  className="shrink-0 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
                >
                  Load Demo Scenario
                </button>
              </div>
            </section>
          </div>
        )}

        {/* SCREEN 2: PREVIOUS CONSULTATIONS */}
        {screen === "previous" && (
          <div className="space-y-5">
            <div className="no-print flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setSelectedHistoryRecord(null);
                  setScreen("home");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </button>
              <button
                type="button"
                onClick={startNewConsultation}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                <Mic className="h-4 w-4" />
                New Consultation
              </button>
            </div>

            {selectedHistoryRecord ? (
              <div className="space-y-4">
                <div className="no-print flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                  <button
                    type="button"
                    onClick={() => setSelectedHistoryRecord(null)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" /> All Consultations
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    <Printer className="h-4 w-4" /> Print Summary
                  </button>
                </div>

                <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">
                        {selectedHistoryRecord.patientName}
                        {selectedHistoryRecord.patientAge
                          ? ` (${selectedHistoryRecord.patientAge} yrs)`
                          : ""}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Recorded: {new Date(selectedHistoryRecord.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        selectedHistoryRecord.reviewStatus === "reviewed"
                          ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
                          : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                      }`}
                    >
                      {selectedHistoryRecord.reviewStatus === "reviewed"
                        ? `Reviewed by ${selectedHistoryRecord.reviewedBy || "Doctor"}`
                        : "Pending Doctor Review"}
                    </span>
                  </div>

                  <div className="mt-4 rounded-xl bg-brand-50/70 p-3.5 text-sm text-slate-800">
                    <span className="font-semibold text-brand-800">Original Patient Statement: </span>
                    &ldquo;{selectedHistoryRecord.originalTranscript}&rdquo;
                  </div>

                  <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
                    {selectedHistoryRecord.clinicalSummary}
                  </div>
                </div>

                <ExtractedInfoPanel info={selectedHistoryRecord.extractedInfo} />
              </div>
            ) : (
              <div className="rounded-3xl border border-brand-100 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-slate-900">Previous Consultations</h2>
                {loadingList ? (
                  <div className="flex items-center gap-2 py-8 text-slate-500">
                    <Loader2 className="h-5 w-5 animate-spin" /> Loading records...
                  </div>
                ) : consultations.length === 0 ? (
                  <p className="py-8 text-center text-slate-500">No consultations recorded yet.</p>
                ) : (
                  <div className="mt-4 divide-y divide-slate-100">
                    {consultations.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{rec.patientName}</span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                              {LANGUAGE_OPTIONS[rec.preferredLanguage]?.nativeName || rec.preferredLanguage}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                rec.reviewStatus === "reviewed"
                                  ? "bg-teal-50 text-teal-800"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {rec.reviewStatus === "reviewed" ? "Reviewed" : "Pending Review"}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-1 text-sm text-slate-600">
                            &ldquo;{rec.editedTranscript}&rdquo;
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {new Date(rec.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedHistoryRecord(rec)}
                          className="shrink-0 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-100"
                        >
                          Open Summary
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* SCREEN 3: ACTIVE INTAKE FLOW */}
        {screen === "intake" && (
          <div className="space-y-6">
            {/* Stepper Header */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setScreen("home")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Home
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "symptoms", label: "1. Voice & Consent" },
                    { key: "followup", label: "2. Follow-Up" },
                    { key: "summary", label: "3. Summary" },
                  ] as const
                ).map((item) => {
                  const isCurrent = step === item.key;
                  return (
                    <span
                      key={item.key}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        isCurrent
                          ? "bg-teal-600 text-white"
                          : "bg-white text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      {item.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {errorMsg && (
              <div className="no-print rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
                {errorMsg}
              </div>
            )}

            {/* STEP 1: COMBINED CONSENT + VOICE SYMPTOM COLLECTION */}
            {step === "symptoms" && (
              <div className="rounded-3xl border border-brand-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{strings.micPromptTitle}</h2>
                    <p className="text-sm text-slate-500">
                      Preferred language:{" "}
                      <span className="font-semibold text-teal-700">{strings.nativeName}</span>
                    </p>
                  </div>
                  <select
                    aria-label="Switch Language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700"
                  >
                    <option value="ta">தமிழ் / Tanglish</option>
                    <option value="en">English</option>
                    <option value="hi">हिन्दी / Hinglish</option>
                  </select>
                </div>

                <div className="mb-5 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder={`${strings.patientNameLabel} (${strings.patientNamePlaceholder})`}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                  />
                  <input
                    type="text"
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    placeholder={`${strings.patientAgeLabel} (${strings.patientAgePlaceholder})`}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                  />
                </div>

                <label className="mb-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5">
                  <input
                    type="checkbox"
                    checked={consentGiven}
                    onChange={(e) => {
                      setConsentGiven(e.target.checked);
                      if (e.target.checked) setConsentTimestamp(new Date().toISOString());
                    }}
                    className="mt-0.5 h-5 w-5 rounded border-teal-400 text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-sm font-medium text-slate-800">
                    {strings.consentCheckbox}
                  </span>
                </label>

                <VoiceRecorder
                  language={language}
                  value={editedTranscript}
                  onChange={handleTranscriptChange}
                />

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setScreen("home")}
                    className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={handleAnalyzeSymptoms}
                    disabled={isAnalyzing || !editedTranscript.trim() || !consentGiven}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-brand-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:from-teal-700 hover:to-brand-700 disabled:opacity-50"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        {strings.analyzing}
                      </>
                    ) : (
                      <>
                        {strings.analyzeBtn}
                        <ArrowRight className="h-5 w-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: FOLLOW-UP QUESTIONS ONE AT A TIME */}
            {step === "followup" && extractedInfo && (
              <div className="grid gap-6 lg:grid-cols-5">
                <div className="space-y-5 lg:col-span-3">
                  <div className="rounded-3xl border border-teal-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        Question {followUpQA.length + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep("summary")}
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        Go to Clinical Summary &rarr;
                      </button>
                    </div>

                    {nextFollowUp ? (
                      <>
                        <h2 className="mt-4 text-lg font-bold text-slate-900">
                          {nextFollowUp.questionLocalized}
                        </h2>
                        {language !== "en" && (
                          <p className="mt-1 text-sm text-slate-500">
                            English: {nextFollowUp.questionEn}
                          </p>
                        )}
                        {nextFollowUp.hint && (
                          <p className="mt-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
                            Tip: {nextFollowUp.hint}
                          </p>
                        )}

                        {/* Quick-reply buttons for low digital literacy */}
                        {nextFollowUp.quickReplies.length > 0 && (
                          <div className="mt-4">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Quick Tap Answers
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {nextFollowUp.quickReplies.map((qr) => (
                                <button
                                  key={qr.label}
                                  type="button"
                                  disabled={isAnalyzing}
                                  onClick={() => void submitFollowUpAnswer(qr.value, "quick_reply")}
                                  className="rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-50"
                                >
                                  {qr.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="mt-5">
                          <VoiceRecorder
                            compact
                            language={language}
                            value={followUpAnswer}
                            placeholder={strings.answerPlaceholder}
                            onChange={(txt, src) => {
                              setFollowUpAnswer(txt);
                              setFollowUpSource(src === "voice" ? "voice" : "text");
                            }}
                          />
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={isAnalyzing}
                            onClick={() => void skipCurrentFollowUp()}
                            className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                          >
                            {strings.skipQuestion}
                          </button>
                          <button
                            type="button"
                            disabled={isAnalyzing || !followUpAnswer.trim()}
                            onClick={() =>
                              void submitFollowUpAnswer(followUpAnswer, followUpSource)
                            }
                            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
                          >
                            {isAnalyzing ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            {strings.submitAnswer}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="py-6 text-center">
                        <CheckCircle2 className="mx-auto h-10 w-10 text-teal-600" />
                        <h3 className="mt-2 text-lg font-bold text-slate-900">
                          All key intake questions completed!
                        </h3>
                        <button
                          type="button"
                          onClick={() => setStep("summary")}
                          className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white"
                        >
                          View Clinical Summary
                        </button>
                      </div>
                    )}
                  </div>

                  {followUpQA.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Answered So Far ({followUpQA.length})
                      </h3>
                      <div className="mt-2 space-y-2">
                        {followUpQA.map((item, idx) => (
                          <div key={idx} className="rounded-xl bg-slate-50 p-2.5 text-sm">
                            <p className="font-medium text-slate-600">Q: {item.question}</p>
                            <p className="font-semibold text-teal-800">A: {item.answer}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-2">
                  <ExtractedInfoPanel info={extractedInfo} title="Live Extracted Details" />
                </div>
              </div>
            )}

            {/* STEP 4: CLINICAL SUMMARY, EDIT, SAVE & PRINT */}
            {step === "summary" && extractedInfo && (
              <div className="space-y-6">
                <div className="print-card rounded-3xl border border-brand-200 bg-white p-6 shadow-sm sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                        <ClipboardList className="h-3.5 w-3.5" />
                        Doctor-Ready Intake Summary
                      </div>
                      <h2 className="mt-2 text-2xl font-bold text-slate-900">
                        {strings.summaryTitle}
                      </h2>
                      <p className="text-sm text-slate-500">
                        Patient:{" "}
                        <span className="font-semibold text-slate-800">
                          {patientName || "Walk-in Patient"}
                        </span>
                        {patientAge ? ` • Age ${patientAge}` : ""} • Language:{" "}
                        <span className="font-semibold text-slate-800">{strings.nativeName}</span>
                      </p>
                    </div>

                    <div className="no-print flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingSummary((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="h-4 w-4" />
                        {isEditingSummary ? "Done Editing" : "Edit Summary"}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-4 w-4" />
                        {strings.printSummary}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveConsultation()}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
                      >
                        {isSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {isSaving ? strings.saving : strings.saveConsultation}
                      </button>
                    </div>
                  </div>

                  {saveSuccessMsg && (
                    <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900">
                      <span className="inline-flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-teal-600" />
                        {saveSuccessMsg}
                      </span>
                      <Link
                        href="/doctor"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                      >
                        <Stethoscope className="h-4 w-4" />
                        Open Doctor Dashboard
                      </Link>
                    </div>
                  )}

                  {/* Preserved Verbatim Statement */}
                  <div className="mt-5 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-800">
                      Preserved Patient Statement (Original Meaning)
                    </p>
                    <p className="mt-1 text-base font-medium text-slate-900">
                      &ldquo;{originalTranscript || editedTranscript}&rdquo;
                    </p>
                  </div>

                  {/* Editable Clinical Summary Text */}
                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Organized Clinical Summary Document
                      </label>
                      {isEditingSummary && (
                        <span className="text-xs font-medium text-teal-700">
                          Editing enabled — make any corrections below
                        </span>
                      )}
                    </div>
                    {isEditingSummary ? (
                      <textarea
                        rows={12}
                        value={clinicalSummary}
                        onChange={(e) => setClinicalSummary(e.target.value)}
                        className="w-full rounded-2xl border border-teal-300 bg-white p-4 font-mono text-sm leading-relaxed text-slate-900 outline-none ring-2 ring-teal-100"
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800">
                        {clinicalSummary}
                      </pre>
                    )}
                  </div>

                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
                    Safety Notice: MediVaani is a non-diagnostic intake assistant. All extracted
                    information and clinical summaries require verification by a qualified
                    healthcare professional before clinical decisions.
                  </div>
                </div>

                <ExtractedInfoPanel info={extractedInfo} />

                <div className="no-print flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep("followup")}
                    className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                  >
                    &larr; Back to Follow-Up Questions
                  </button>
                  <button
                    type="button"
                    onClick={startNewConsultation}
                    className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Start Another Consultation
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
