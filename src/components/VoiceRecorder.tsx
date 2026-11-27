"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Play, Sparkles, Volume2 } from "lucide-react";
import { LANGUAGE_OPTIONS } from "@/lib/i18n";
import { LanguageCode } from "@/types/intake";

interface VoiceRecorderProps {
  language: LanguageCode;
  value: string;
  onChange: (nextText: string, source: "voice" | "text" | "demo") => void;
  compact?: boolean;
  placeholder?: string;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResultItem {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultItem;
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

export function VoiceRecorder({
  language,
  value,
  onChange,
  compact = false,
  placeholder,
}: VoiceRecorderProps) {
  const strings = LANGUAGE_OPTIONS[language];
  const [isListening, setIsListening] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (simTimerRef.current) clearInterval(simTimerRef.current);
    };
  }, []);

  const stopRecording = () => {
    recognitionRef.current?.stop();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
    setInterimText("");
  };

  const startRecording = async () => {
    setVoiceError(null);

    const SpeechRec =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.continuous = true;
        recognition.interimResults = true;
        // en-IN recognizes Tamil-English / Hindi-English code-switching most reliably in Chrome;
        // pure ta-IN or hi-IN can also be selected when needed.
        recognition.lang = strings.speechLang;

        let accumulatedFinal = value ? `${value.trim()} ` : "";

        recognition.onresult = (event) => {
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const piece = res[0]?.transcript ?? "";
            if (res.isFinal) {
              accumulatedFinal += `${piece} `;
              onChange(accumulatedFinal.trim(), "voice");
            } else {
              interim += piece;
            }
          }
          setInterimText(interim);
        };

        recognition.onerror = (event) => {
          setVoiceError(
            event.error === "not-allowed"
              ? "Microphone permission was blocked. Please allow mic access or use Demo Voice / manual typing below."
              : `Voice recognition unavailable (${event.error}). You can type below or run Demo Voice.`
          );
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
          setInterimText("");
        };

        recognitionRef.current = recognition;
        recognition.start();
        setIsListening(true);
        return;
      } catch {
        // Fall through to MediaRecorder / server transcription
      }
    }

    // Fallback: record audio and send to /api/transcribe if browser SpeechRecognition is unsupported
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: "audio/webm" });
          const fd = new FormData();
          fd.append("audio", blob, "recording.webm");
          fd.append("language", language);
          try {
            const res = await fetch("/api/transcribe", { method: "POST", body: fd });
            const data = (await res.json()) as {
              transcript?: string;
              fallbackRequired?: boolean;
              message?: string;
            };
            if (data.transcript) {
              const combined = value ? `${value.trim()} ${data.transcript}` : data.transcript;
              onChange(combined, "voice");
            } else if (data.fallbackRequired) {
              setVoiceError(
                data.message || "Speech API key not configured. Please use Demo Voice or type manually."
              );
            }
          } catch {
            setVoiceError("Could not transcribe audio. Please type manually or try Demo Voice.");
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsListening(true);
        return;
      } catch {
        setVoiceError(
          "Microphone is unavailable in this browser/device. Use Demo Voice or type your symptoms below."
        );
      }
    } else {
      setVoiceError(
        "Live browser microphone is unavailable here. Use the Demo Voice button or type manually below."
      );
    }
  };

  const runDemoVoiceSimulation = (statement: string) => {
    if (isSimulating) return;
    setVoiceError(null);
    setIsSimulating(true);

    // Optional gentle speech playback if browser supports SpeechSynthesis
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(statement);
        utterance.lang = strings.speechLang;
        utterance.rate = 0.95;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS errors in headless environments
      }
    }

    const words = statement.split(" ");
    let idx = 0;
    onChange("", "demo");

    simTimerRef.current = setInterval(() => {
      idx += 4;
      onChange(words.slice(0, idx).join(" "), "demo");
      if (idx >= words.length) {
        if (simTimerRef.current) clearInterval(simTimerRef.current);
        setIsSimulating(false);
      }
    }, 20);
  };

  const hackathonSample = LANGUAGE_OPTIONS.ta.sampleStatement;

  return (
    <div className="space-y-4">
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition ${
          isListening || isSimulating
            ? "border-teal-400 bg-teal-50/70"
            : "border-brand-200 bg-brand-50/50"
        } ${compact ? "p-4" : "p-6 sm:p-8"}`}
      >
        <div className="relative flex items-center justify-center">
          {(isListening || isSimulating) && (
            <span className="absolute h-24 w-24 animate-ping rounded-full bg-teal-300/60" />
          )}
          <button
            type="button"
            onClick={isListening ? stopRecording : startRecording}
            disabled={isSimulating}
            className={`relative z-10 flex items-center justify-center rounded-full font-semibold text-white shadow-lg transition active:scale-95 ${
              compact ? "h-16 w-16" : "h-20 w-20 sm:h-24 sm:w-24"
            } ${
              isListening
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-gradient-to-br from-teal-500 to-brand-600 hover:from-teal-600 hover:to-brand-700"
            }`}
            aria-label={isListening ? strings.stopListening : strings.tapToSpeak}
          >
            {isListening ? (
              <MicOff className={compact ? "h-7 w-7" : "h-9 w-9"} />
            ) : (
              <Mic className={compact ? "h-7 w-7" : "h-9 w-9"} />
            )}
          </button>
        </div>

        <p className="mt-4 text-center text-base font-semibold text-slate-800">
          {isListening
            ? strings.listening
            : isSimulating
              ? "Demo Voice Streaming (Tamil-English Code-Switching)..."
              : strings.tapToSpeak}
        </p>

        {!compact && (
          <p className="mt-1 max-w-md text-center text-sm text-slate-600">
            {strings.micPromptSubtitle}
          </p>
        )}

        {interimText && (
          <div className="mt-3 rounded-xl bg-white px-4 py-2 text-sm italic text-teal-800 shadow-sm ring-1 ring-teal-200">
            <Volume2 className="mr-1.5 inline h-4 w-4 text-teal-600" />
            {interimText}
          </div>
        )}

        {!compact && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => runDemoVoiceSimulation(hackathonSample)}
              disabled={isListening || isSimulating}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-teal-700 shadow-sm ring-1 ring-teal-200 transition hover:bg-teal-50 disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-teal-600 text-teal-600" />
              {strings.demoVoiceBtn}
            </button>

            {language !== "ta" && (
              <button
                type="button"
                onClick={() => runDemoVoiceSimulation(strings.sampleStatement)}
                disabled={isListening || isSimulating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-sm font-medium text-brand-700 shadow-sm ring-1 ring-brand-200 transition hover:bg-brand-50 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {strings.sampleLabel}
              </button>
            )}
          </div>
        )}
      </div>

      {voiceError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {voiceError}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
          {compact ? "Your Answer (Voice or Text)" : strings.manualEntryLabel}
        </label>
        <textarea
          rows={compact ? 2 : 4}
          value={value}
          onChange={(e) => onChange(e.target.value, "text")}
          placeholder={placeholder || strings.manualEntryPlaceholder}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
        />
        {!compact && <p className="mt-1 text-xs text-slate-500">{strings.editTranscriptHint}</p>}
      </div>
    </div>
  );
}
