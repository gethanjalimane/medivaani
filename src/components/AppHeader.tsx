"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartPulse, Stethoscope, UserRound, ShieldCheck } from "lucide-react";
import { AiMode } from "@/types/intake";

interface AppHeaderProps {
  aiMode?: AiMode;
  storageBackend?: "supabase" | "local";
}

export function AppHeader({ aiMode = "demo", storageBackend = "local" }: AppHeaderProps) {
  const pathname = usePathname();
  const isDoctor = pathname?.startsWith("/doctor");

  const modeLabel =
    aiMode === "gemini"
      ? "Live AI: Gemini"
      : aiMode === "openai"
        ? "Live AI: OpenAI"
        : "Demo Mode (Local AI)";

  return (
    <header className="no-print sticky top-0 z-30 border-b border-brand-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-brand-600 text-white shadow-sm">
            <HeartPulse className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-slate-900">MediVaani</span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-teal-200">
                Intake Assistant
              </span>
            </div>
            <p className="text-xs text-slate-500">Multilingual Voice-First Patient Intake</p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span
            title={`Storage: ${storageBackend === "supabase" ? "Supabase Cloud" : "Local Persistence"}`}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              aiMode === "demo"
                ? "bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                : "bg-teal-50 text-teal-700 ring-1 ring-teal-200"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {modeLabel}
          </span>

          <nav className="flex items-center rounded-xl bg-slate-100 p-1">
            <Link
              href="/"
              prefetch
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                !isDoctor
                  ? "bg-white text-teal-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserRound className="h-4 w-4" />
              Patient
            </Link>
            <Link
              href="/doctor"
              prefetch
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                isDoctor
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Stethoscope className="h-4 w-4" />
              Doctor Dashboard
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
