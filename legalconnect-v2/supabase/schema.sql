-- LegalConnect v2.0 — Supabase PostgreSQL Schema
-- Run this in Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Client', 'Lawyer', 'Police_IO', 'Admin')),
  phone TEXT DEFAULT '',
  city TEXT DEFAULT 'Bengaluru',
  preferred_language TEXT DEFAULT 'en' CHECK (preferred_language IN ('en', 'kn', 'hi', 'te')),
  station_name TEXT DEFAULT '',
  badge_number TEXT DEFAULT '',
  session_version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Lawyer Profiles (BCI Rule 36 Neutral)
CREATE TABLE IF NOT EXISTS lawyer_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bar_enrolment_number TEXT UNIQUE NOT NULL,
  bar_enrolment_year INTEGER NOT NULL,
  state_bar_council TEXT NOT NULL DEFAULT 'Karnataka State Bar Council',
  practice_categories JSONB NOT NULL DEFAULT '[]',
  city TEXT NOT NULL,
  courts_practicing JSONB DEFAULT '[]',
  languages JSONB NOT NULL DEFAULT '[]',
  availability_status TEXT DEFAULT 'AVAILABLE' CHECK (availability_status IN ('AVAILABLE', 'LIMITED', 'UNAVAILABLE')),
  is_verified_advocate BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Cases (with immutable raw_narrative)
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  system_case_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  client_id TEXT NOT NULL REFERENCES users(id),
  active_lawyer_id TEXT REFERENCES users(id),
  assigned_io_id TEXT REFERENCES users(id),
  fir_number TEXT DEFAULT '',
  cnr_number TEXT DEFAULT '',
  police_station TEXT DEFAULT '',
  incident_date DATE NOT NULL,
  applicable_regime TEXT NOT NULL CHECK (applicable_regime IN ('NEW_CRIMINAL_LAWS_2023', 'LEGACY_IPC_CRPC_IEA')),
  raw_narrative TEXT NOT NULL,
  raw_narrative_language TEXT DEFAULT 'en',
  structured_facts JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'PENDING_LAWYER_ACCEPTANCE',
  sla_deadline TIMESTAMPTZ,
  sla_breached BOOLEAN DEFAULT FALSE,
  next_hearing_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cases_system_id ON cases(system_case_id);
CREATE INDEX IF NOT EXISTS idx_cases_fir ON cases(fir_number);
CREATE INDEX IF NOT EXISTS idx_cases_cnr ON cases(cnr_number);

-- Enforce immutability of raw_narrative at database level
CREATE OR REPLACE FUNCTION prevent_raw_narrative_update()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.raw_narrative IS DISTINCT FROM OLD.raw_narrative THEN
    RAISE EXCEPTION 'raw_narrative is immutable and cannot be modified';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_immutable_raw_narrative ON cases;
CREATE TRIGGER trg_immutable_raw_narrative
BEFORE UPDATE ON cases
FOR EACH ROW EXECUTE FUNCTION prevent_raw_narrative_update();

-- 4. Case Assignments
CREATE TABLE IF NOT EXISTS case_assignments (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  lawyer_id TEXT NOT NULL REFERENCES users(id),
  assigned_by_client_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'PENDING',
  conflict_check_confirmed BOOLEAN DEFAULT FALSE,
  accepted_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  end_reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Transfers (NOC + Court-Order Override)
CREATE TABLE IF NOT EXISTS transfers (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES users(id),
  outgoing_lawyer_id TEXT NOT NULL REFERENCES users(id),
  incoming_lawyer_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NOC_REQUESTED',
  outgoing_lawyer_remarks TEXT DEFAULT '',
  court_order_override JSONB DEFAULT '{}',
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Police Records & Evidence
CREATE TABLE IF NOT EXISTS police_records (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  uploaded_by_user_id TEXT NOT NULL REFERENCES users(id),
  uploaded_by_role TEXT NOT NULL,
  record_type TEXT NOT NULL,
  title TEXT NOT NULL,
  record_source TEXT NOT NULL DEFAULT 'UNVERIFIED_COPY',
  disclosure_class TEXT NOT NULL DEFAULT 'CLIENT_AND_LAWYER',
  version INTEGER DEFAULT 1,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  storage_key TEXT NOT NULL,
  sha256_hash TEXT NOT NULL,
  ocr_text TEXT DEFAULT '',
  ocr_verified BOOLEAN DEFAULT FALSE,
  fir_number TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Court Reports
CREATE TABLE IF NOT EXISTS court_reports (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  lawyer_id TEXT NOT NULL REFERENCES users(id),
  court_name TEXT NOT NULL,
  hearing_date TIMESTAMPTZ NOT NULL,
  next_hearing_date TIMESTAMPTZ,
  order_summary TEXT NOT NULL,
  stage TEXT DEFAULT 'Hearing',
  visible_to_client BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Private Lawyer Notes (Strictly Isolated to owner_lawyer_id)
CREATE TABLE IF NOT EXISTS lawyer_notes (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  owner_lawyer_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Recorded Sections
CREATE TABLE IF NOT EXISTS recorded_sections (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  lawyer_id TEXT NOT NULL REFERENCES users(id),
  act TEXT NOT NULL,
  short_code TEXT NOT NULL,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  source TEXT DEFAULT 'AI_PINNED',
  advocate_notes TEXT DEFAULT '',
  precedents JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. AI Analyses
CREATE TABLE IF NOT EXISTS ai_analyses (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  applicable_regime TEXT NOT NULL,
  transition_rule_applied TEXT NOT NULL,
  summary_facts JSONB DEFAULT '[]',
  suggestions JSONB DEFAULT '[]',
  disclaimer TEXT NOT NULL,
  model_used TEXT DEFAULT 'gemini-2.5-flash',
  verification_status TEXT DEFAULT 'PENDING_LAWYER_REVIEW',
  reviewed_by_lawyer_id TEXT REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Append-Only Hash-Chained Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  case_id TEXT REFERENCES cases(id),
  actor_user_id TEXT REFERENCES users(id),
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  resource_type TEXT DEFAULT 'Case',
  resource_id TEXT DEFAULT '',
  details JSONB DEFAULT '{}',
  prev_hash TEXT NOT NULL,
  entry_hash TEXT UNIQUE NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_append_only_audit ON audit_logs;
CREATE TRIGGER trg_append_only_audit
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

-- 12. Complaints / Escalations
CREATE TABLE IF NOT EXISTS complaints (
  id TEXT PRIMARY KEY,
  case_id TEXT REFERENCES cases(id),
  raised_by_user_id TEXT NOT NULL REFERENCES users(id),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT DEFAULT 'OPEN',
  resolution_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Grant backend service_role full access while keeping RLS enabled against anon/public access
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
