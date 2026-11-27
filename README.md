# MediVaani — Multilingual Voice-First Patient Intake Assistant

MediVaani helps patients communicate health concerns naturally in **Tamil (including Tamil-English code-switching / Tanglish)**, **English**, or **Hindi**, converting voice or text into structured, non-diagnostic clinical intake summaries for healthcare professionals.

## Key Features
- **Patient Home & Language Selection**: Start new consultations or view previous records in Tamil/Tanglish, English, or Hindi.
- **Voice-First Symptom Collection**: Browser Web Speech API + optional server transcription (`/api/transcribe` via OpenAI Whisper or Gemini Audio), editable transcript, manual entry, and a one-click **Hackathon Demo Voice** simulator.
- **AI Medical Extraction (`/api/extract`)**: Extracts main symptoms, duration, severity/patterns, associated symptoms, existing conditions, current medications, known allergies, and medical history—without inventing information—and highlights missing/uncertain details.
- **Intelligent One-at-a-Time Follow-Up Questions**: Asks one targeted question at a time in the patient's preferred language (via voice, text, or quick-tap replies) and updates extracted fields live.
- **Editable Clinical Summary & Print**: Preserves verbatim patient statements, allows editing, saving, and printing (`@media print` layout).
- **Doctor Review Dashboard (`/doctor`)**: Displays patient queue, extracted symptoms, missing information alerts, editable summary/clinician notes, and **Mark Summary as Reviewed** sign-off.
- **Clinical Safety Guardrails**: Explicit pre-recording consent, non-diagnostic framing, preservation of original meaning, and mandatory clinician review.

## Environment Setup (Optional Live APIs)
Copy `.env.example` to `.env.local` and configure any of:
- `GEMINI_API_KEY` — Enables Gemini 2.5 Flash for extraction and multimodal audio transcription.
- `OPENAI_API_KEY` — Enables OpenAI (`gpt-4o-mini` + `whisper-1`) for extraction and speech transcription.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Enables Supabase persistence (run `supabase/schema.sql`).

Without external API keys, MediVaani runs automatically in **Demo Mode (Local AI)** with local JSON persistence in `data/consultations.json`.

## Running Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000` for the Patient Interface and `http://localhost:3000/doctor` for the Doctor Dashboard.
