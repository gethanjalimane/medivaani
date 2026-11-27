"use client";

import {
  Activity,
  AlertTriangle,
  Clock,
  FileWarning,
  HeartHandshake,
  Pill,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { ExtractedMedicalInfo } from "@/types/intake";

interface ExtractedInfoPanelProps {
  info: ExtractedMedicalInfo;
  title?: string;
}

function ValueChips({
  items,
  emptyLabel = "Not reported yet",
  tone = "teal",
}: {
  items: string[];
  emptyLabel?: string;
  tone?: "teal" | "blue" | "slate" | "rose";
}) {
  if (!items || items.length === 0) {
    return <span className="text-sm italic text-slate-400">{emptyLabel}</span>;
  }

  const toneClasses = {
    teal: "bg-teal-50 text-teal-800 ring-teal-200",
    blue: "bg-brand-50 text-brand-700 ring-brand-200",
    slate: "bg-slate-100 text-slate-800 ring-slate-200",
    rose: "bg-rose-50 text-rose-800 ring-rose-200",
  }[tone];

  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, idx) => (
        <span
          key={`${item}-${idx}`}
          className={`inline-flex items-center rounded-lg px-2.5 py-1 text-sm font-medium ring-1 ${toneClasses}`}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

export function ExtractedInfoPanel({
  info,
  title = "Extracted Medical Information",
}: ExtractedInfoPanelProps) {
  return (
    <div className="print-card rounded-2xl border border-brand-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
          Non-Diagnostic
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50/80 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Activity className="h-3.5 w-3.5 text-teal-600" />
            Main Symptoms
          </div>
          <ValueChips items={info.mainSymptoms} tone="teal" />
        </div>

        <div className="rounded-xl bg-slate-50/80 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Clock className="h-3.5 w-3.5 text-brand-600" />
            Duration &amp; Severity
          </div>
          <div className="space-y-1 text-sm text-slate-800">
            <p>
              <span className="font-medium text-slate-500">Duration: </span>
              {info.duration ? (
                <span className="font-semibold text-slate-900">{info.duration}</span>
              ) : (
                <span className="italic text-slate-400">Not reported yet</span>
              )}
            </p>
            <p>
              <span className="font-medium text-slate-500">Severity: </span>
              {info.severity ? (
                <span className="font-semibold text-slate-900">{info.severity}</span>
              ) : (
                <span className="italic text-slate-400">Not specified yet</span>
              )}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50/80 p-3">
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Associated Symptoms
          </div>
          <ValueChips items={info.associatedSymptoms} emptyLabel="None reported" tone="blue" />
        </div>

        <div className="rounded-xl bg-slate-50/80 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <HeartHandshake className="h-3.5 w-3.5 text-brand-600" />
            Existing Conditions
          </div>
          <ValueChips items={info.existingConditions} tone="slate" />
        </div>

        <div className="rounded-xl bg-slate-50/80 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Pill className="h-3.5 w-3.5 text-teal-600" />
            Current Medications
          </div>
          <ValueChips items={info.currentMedications} tone="blue" />
        </div>

        <div className="rounded-xl bg-slate-50/80 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
            Known Allergies
          </div>
          <ValueChips items={info.knownAllergies} tone="rose" />
        </div>

        <div className="rounded-xl bg-slate-50/80 p-3 sm:col-span-2">
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Relevant Medical History
          </div>
          <ValueChips items={info.relevantMedicalHistory} tone="slate" />
        </div>
      </div>

      {(info.uncertainDetails.length > 0 || info.missingInformation.length > 0) && (
        <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
          {info.uncertainDetails.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                Uncertain / Needs Clarification
              </div>
              <ul className="list-disc space-y-0.5 pl-5 text-sm text-amber-900">
                {info.uncertainDetails.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {info.missingInformation.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                <FileWarning className="h-4 w-4 text-amber-600" />
                Missing Information (Not Yet Provided)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {info.missingInformation.map((item, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
