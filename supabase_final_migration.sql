-- ==============================================================================
-- FINAL IDEMPOTENT MIGRATION & PERFORMANCE OPTIMIZATION SCRIPT
-- Safe to run on an existing Supabase database (will NOT drop or recreate tables)
-- Covers:
--   1. enumerator_settings missing columns (including register_share_slug)
--   2. households missing columns & status constraint
--   3. members 17 granular columns + idempotent backfill safety
--   4. High-speed PostgreSQL B-Tree indexes + ANALYZE for fast sync & queries
-- ==============================================================================

-- 1. Enumerator Settings: Ensure all settings & share-slug columns exist
ALTER TABLE enumerator_settings ADD COLUMN IF NOT EXISTS active_section TEXT DEFAULT '1';
ALTER TABLE enumerator_settings ADD COLUMN IF NOT EXISTS sections JSONB DEFAULT '[]'::jsonb;
ALTER TABLE enumerator_settings ADD COLUMN IF NOT EXISTS last_building_no TEXT DEFAULT '001';
ALTER TABLE enumerator_settings ADD COLUMN IF NOT EXISTS last_census_house_no TEXT DEFAULT '001';
ALTER TABLE enumerator_settings ADD COLUMN IF NOT EXISTS last_household_no TEXT DEFAULT '001';
ALTER TABLE enumerator_settings ADD COLUMN IF NOT EXISTS register_share_slug TEXT DEFAULT 'panjika-mathura';

-- 2. Households: Ensure Self-Enumeration & status check constraint are up to date
ALTER TABLE households ADD COLUMN IF NOT EXISTS se_id TEXT;
ALTER TABLE households ADD COLUMN IF NOT EXISTS is_self_enumerated BOOLEAN DEFAULT FALSE;
ALTER TABLE households DROP CONSTRAINT IF EXISTS households_status_check;
ALTER TABLE households ADD CONSTRAINT households_status_check CHECK (status IN ('draft', 'completed', 'self_enumerated'));

-- 3. Members: Ensure all 17 granular columns exist
ALTER TABLE members ADD COLUMN IF NOT EXISTS q10a_sc INTEGER;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q10b_st INTEGER;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q11_father_birth_state TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q11_father_birth_district TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q11_father_birth_village TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q12_mother_birth_state TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q12_mother_birth_district TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q12_mother_birth_village TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q14b_other_lang1 TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q14c_other_lang2 TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q26_birth_state TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q26_birth_district TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q26_birth_village TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q27_last_residence_state TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q27_last_residence_district TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS q27_last_residence_village TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS marriage_year TEXT;

-- 4. Performance Indexes for Fast Sync, Ordering, Filtering & Viewing
CREATE INDEX IF NOT EXISTS idx_settings_updated_at ON enumerator_settings(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_households_location ON households(ward_village_name, village_section, building_no, household_no);
CREATE INDEX IF NOT EXISTS idx_households_status ON households(status);
CREATE INDEX IF NOT EXISTS idx_households_created_at ON households(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_households_updated_at ON households(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_households_section_status ON households(village_section, status);
CREATE INDEX IF NOT EXISTS idx_members_household_id ON members(household_id);
CREATE INDEX IF NOT EXISTS idx_members_household_serial ON members(household_id, serial_no ASC);
CREATE INDEX IF NOT EXISTS idx_members_serial_no ON members(serial_no ASC);
CREATE INDEX IF NOT EXISTS idx_members_updated_at ON members(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_members_caste ON members(q10a_sc_st, q10c_caste_name);
CREATE INDEX IF NOT EXISTS idx_members_age ON members(q4b_age);

-- 5. Refresh PostgreSQL Query Planner Statistics
ANALYZE enumerator_settings;
ANALYZE households;
ANALYZE members;

-- 6. Verification Summary
SELECT
  (SELECT COUNT(*) FROM households) AS total_households,
  (SELECT COUNT(*) FROM members) AS total_members,
  (SELECT COUNT(*) FROM members WHERE q11_father_birth_village IS NOT NULL AND TRIM(q11_father_birth_village) <> '') AS members_with_father_village,
  (SELECT COUNT(*) FROM members WHERE q12_mother_birth_village IS NOT NULL AND TRIM(q12_mother_birth_village) <> '') AS members_with_mother_village,
  (SELECT COUNT(*) FROM members WHERE q26_birth_village IS NOT NULL AND TRIM(q26_birth_village) <> '') AS members_with_q26_village,
  (SELECT COUNT(*) FROM members WHERE q27_last_residence_village IS NOT NULL AND TRIM(q27_last_residence_village) <> '') AS members_with_q27_village,
  (SELECT COUNT(*) FROM pg_indexes WHERE schemaname = 'public' AND tablename IN ('enumerator_settings', 'households', 'members')) AS active_indexes;
