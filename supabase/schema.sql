-- MediVaani Supabase Schema
-- Run this SQL in your Supabase SQL Editor to enable cloud consultation persistence.

create table if not exists public.consultations (
  id text primary key,
  patient_name text not null,
  patient_age text,
  preferred_language text not null check (preferred_language in ('en', 'ta', 'hi')),
  consent_given boolean not null default false,
  consent_timestamp timestamptz,
  original_transcript text not null,
  edited_transcript text not null,
  extracted_info jsonb not null,
  follow_up_qa jsonb not null default '[]'::jsonb,
  clinical_summary text not null,
  doctor_notes text not null default '',
  review_status text not null default 'pending_review' check (review_status in ('pending_review', 'reviewed')),
  reviewed_by text,
  reviewed_at timestamptz,
  ai_mode text not null default 'demo' check (ai_mode in ('gemini', 'openai', 'demo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_consultations_created_at on public.consultations (created_at desc);
create index if not exists idx_consultations_review_status on public.consultations (review_status);
