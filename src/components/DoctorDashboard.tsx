"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  Printer,
  RefreshCw,
  Save,
  Search,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { ExtractedInfoPanel } from "@/components/ExtractedInfoPanel";
import { LANGUAGE_OPTIONS } from "@/lib/i18n";
import { AiMode, ConsultationRecord } from "@/types/intake";

interface DoctorDashboardProps {
  initialRecords?: ConsultationRecord[];
  initialAiMode?: AiMode;
  initialStorageBackend?: "supabase" | "local";
}

export function DoctorDashboard({
  initialRecords = [],
  initialAiMode = "demo",
  initialStorageBackend = "local",
}: DoctorDashboardProps) {
  const [records, setRecords] = useState<ConsultationRecord[]>(initialRecords);
  const [selectedId, setSelectedId] = useState<string | null>(initialRecords[0]?.id ?? null);
  const [filterStatus, setFilterStatus] = useState<"all" | "pending_review" | "reviewed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [aiMode, setAiMode] = useState<AiMode>(initialAiMode);
  const [storageBackend, setStorageBackend] = useState<"supabase" | "local">(
    initialStorageBackend
  );

  const [isLoading, setIsLoading] = useState(initialRecords.length === 0);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Editable doctor review state for the currently selected consultation
  const [editableSummary, setEditableSummary] = useState(
    initialRecords[0]?.clinicalSummary ?? ""
  );
  const [doctorNotes, setDoctorNotes] = useState(initialRecords[0]?.doctorNotes ?? "");
  const [reviewerName, setReviewerName] = useState("Dr. Ananya Krishnan");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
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
      if (!listRes.ok) throw new Error("Failed to load patient records.");
      const data = (await listRes.json()) as { records: ConsultationRecord[] };
      const fetched = data.records || [];
      setRecords(fetched);
      setSelectedId((prev) => {
        if (prev && fetched.some((r) => r.id === prev)) return prev;
        const first = fetched[0];
        if (first) {
          setEditableSummary(first.clinicalSummary);
          setDoctorNotes(first.doctorNotes || "");
          return first.id;
        }
        return null;
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not load records.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRecords.length === 0) {
      void loadData();
    }
  }, [initialRecords.length, loadData]);

  const selectedRecord = records.find((r) => r.id === selectedId) || null;

  const handleSelectRecord = (rec: ConsultationRecord) => {
    setSelectedId(rec.id);
    setEditableSummary(rec.clinicalSummary);
    setDoctorNotes(rec.doctorNotes || "");
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleUpdateRecord = async (markReviewed?: boolean) => {
    if (!selectedRecord) return;
    setErrorMessage(null);

    const nextStatus =
      markReviewed === true
        ? "reviewed"
        : markReviewed === false
          ? "pending_review"
          : selectedRecord.reviewStatus;
    const reviewer =
      nextStatus === "reviewed" ? reviewerName.trim() || "Attending Clinician" : undefined;
    const nowIso = new Date().toISOString();

    // Optimistic update for instant UI feedback
    const optimisticRecord: ConsultationRecord = {
      ...selectedRecord,
      clinicalSummary: editableSummary,
      doctorNotes,
      reviewStatus: nextStatus,
      reviewedBy: nextStatus === "reviewed" ? reviewer : undefined,
      reviewedAt: nextStatus === "reviewed" ? nowIso : undefined,
      updatedAt: nowIso,
    };
    setRecords((prev) => prev.map((r) => (r.id === selectedRecord.id ? optimisticRecord : r)));
    setStatusMessage(
      markReviewed
        ? `Marked as reviewed by ${reviewer}.`
        : "Summary edits and clinical notes saved."
    );
    setIsSaving(true);

    try {
      const res = await fetch(`/api/consultations/${encodeURIComponent(selectedRecord.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicalSummary: editableSummary,
          doctorNotes,
          reviewStatus: nextStatus,
          reviewedBy: reviewer,
        }),
      });
      const data = (await res.json()) as { record?: ConsultationRecord; error?: string };
      if (!res.ok || !data.record) {
        throw new Error(data.error || "Failed to update summary.");
      }

      setRecords((prev) => prev.map((r) => (r.id === data.record!.id ? data.record! : r)));
    } catch (err) {
      // Revert on failure
      setRecords((prev) => prev.map((r) => (r.id === selectedRecord.id ? selectedRecord : r)));
      setStatusMessage(null);
      setErrorMessage(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredRecords = records.filter((rec) => {
    if (filterStatus !== "all" && rec.reviewStatus !== filterStatus) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      rec.patientName.toLowerCase().includes(q) ||
      rec.editedTranscript.toLowerCase().includes(q) ||
      rec.extractedInfo.mainSymptoms.some((s) => s.toLowerCase().includes(q))
    );
  });

  const pendingCount = records.filter((r) => r.reviewStatus === "pending_review").length;
  const reviewedCount = records.filter((r) => r.reviewStatus === "reviewed").length;

  return (
    <div className="min-h-screen">
      <AppHeader aiMode={aiMode} storageBackend={storageBackend} />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Top Metrics Bar */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-white p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-brand-600" />
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Doctor Review Dashboard
              </h1>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              Review multilingual patient intake summaries, verify missing details, and sign off.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-center ring-1 ring-amber-200">
              <p className="text-xs font-semibold text-amber-800">Pending Review</p>
              <p className="text-lg font-bold text-amber-900">{pendingCount}</p>
            </div>
            <div className="rounded-xl bg-teal-50 px-3.5 py-2 text-center ring-1 ring-teal-200">
              <p className="text-xs font-semibold text-teal-800">Reviewed</p>
              <p className="text-lg font-bold text-teal-900">{reviewedCount}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT PANE: PATIENT QUEUE */}
          <aside className="no-print space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search patient or symptom..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>

              <div className="mt-3 flex gap-1.5">
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "pending_review", label: "Pending" },
                    { key: "reviewed", label: "Reviewed" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterStatus(tab.key)}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      filterStatus === tab.key
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 max-h-[600px] space-y-2 overflow-y-auto pr-1">
                {isLoading ? (
                  <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading patient queue...
                  </div>
                ) : filteredRecords.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No matching consultations found.
                  </p>
                ) : (
                  filteredRecords.map((rec) => {
                    const active = rec.id === selectedId;
                    const missingCount = rec.extractedInfo.missingInformation.length;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => handleSelectRecord(rec)}
                        className={`w-full rounded-xl border p-3.5 text-left transition ${
                          active
                            ? "border-teal-500 bg-teal-50/70 shadow-sm"
                            : "border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/30"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-slate-900">{rec.patientName}</span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              rec.reviewStatus === "reviewed"
                                ? "bg-teal-100 text-teal-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {rec.reviewStatus === "reviewed" ? "Reviewed" : "Pending"}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-600">
                          {rec.extractedInfo.mainSymptoms.join(", ") || "Unspecified symptoms"}
                          {rec.extractedInfo.duration ? ` • ${rec.extractedInfo.duration}` : ""}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                          <span>
                            {LANGUAGE_OPTIONS[rec.preferredLanguage]?.nativeName ||
                              rec.preferredLanguage}
                          </span>
                          {missingCount > 0 && (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <AlertTriangle className="h-3 w-3" />
                              {missingCount} missing
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </aside>

          {/* RIGHT PANE: SELECTED CONSULTATION DETAIL */}
          <section className="space-y-5 lg:col-span-8">
            {!selectedRecord ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
                Select a patient consultation from the queue to review.
              </div>
            ) : (
              <>
                {errorMessage && (
                  <div className="no-print rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
                    {errorMessage}
                  </div>
                )}
                {statusMessage && (
                  <div className="no-print rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900">
                    <CheckCircle2 className="mr-1.5 inline h-4 w-4 text-teal-600" />
                    {statusMessage}
                  </div>
                )}

                <div className="print-card rounded-2xl border border-brand-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-2xl font-bold text-slate-900">
                          {selectedRecord.patientName}
                        </h2>
                        {selectedRecord.patientAge && (
                          <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            Age {selectedRecord.patientAge}
                          </span>
                        )}
                        <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                          {LANGUAGE_OPTIONS[selectedRecord.preferredLanguage]?.nativeName}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        Intake recorded: {new Date(selectedRecord.createdAt).toLocaleString()}
                        {selectedRecord.consentGiven && " • Patient Consent Verified"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedRecord.reviewStatus === "reviewed" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
                          <UserCheck className="h-4 w-4" />
                          Reviewed by {selectedRecord.reviewedBy || "Clinician"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                          <AlertTriangle className="h-4 w-4" />
                          Pending Clinician Review
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print
                      </button>
                    </div>
                  </div>

                  {/* Original Statement */}
                  <div className="mt-4 rounded-xl bg-brand-50/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-800">
                      Original Patient Transcript
                    </p>
                    <p className="mt-1 text-base font-medium text-slate-900">
                      &ldquo;{selectedRecord.originalTranscript}&rdquo;
                    </p>
                    {selectedRecord.editedTranscript !== selectedRecord.originalTranscript && (
                      <p className="mt-2 text-xs text-slate-600">
                        <span className="font-semibold">Patient-edited transcript: </span>
                        &ldquo;{selectedRecord.editedTranscript}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Follow-up Answers */}
                  {selectedRecord.followUpQA.length > 0 && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Follow-Up Questions &amp; Patient Responses
                      </p>
                      <div className="mt-2 space-y-2">
                        {selectedRecord.followUpQA.map((qa, idx) => (
                          <div key={idx} className="text-sm">
                            <span className="font-medium text-slate-600">Q: {qa.question}</span>
                            <br />
                            <span className="font-semibold text-teal-800">
                              A: {qa.answer} ({qa.answeredVia})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Structured Medical Info + Missing Info */}
                <ExtractedInfoPanel info={selectedRecord.extractedInfo} />

                {/* Editable Clinical Summary & Clinician Sign-off */}
                <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <Edit3 className="h-4 w-4 text-brand-600" />
                    <h3 className="text-base font-bold text-slate-900">
                      Editable Clinical Summary &amp; Doctor Review Notes
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Clinical Summary Text
                      </label>
                      <textarea
                        rows={9}
                        value={editableSummary}
                        onChange={(e) => setEditableSummary(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Clinician Notes
                        </label>
                        <textarea
                          rows={3}
                          value={doctorNotes}
                          onChange={(e) => setDoctorNotes(e.target.value)}
                          placeholder="Add verification notes or next steps for consultation..."
                          className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Reviewing Clinician Name
                        </label>
                        <input
                          type="text"
                          value={reviewerName}
                          onChange={(e) => setReviewerName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                        />
                      </div>
                    </div>

                    <div className="no-print flex flex-wrap items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleUpdateRecord()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {isSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Save Edits
                      </button>

                      {selectedRecord.reviewStatus === "reviewed" ? (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleUpdateRecord(false)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          Reopen as Pending Review
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleUpdateRecord(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Summary as Reviewed
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
