-- ============================================================================
-- STANDALONE MIGRATION + DATA RECOVERY SCRIPT (Safe to run on existing Supabase DB)
-- 1. Adds missing granular columns to `members` table without recreating tables.
-- 2. Backfills q11_father_birth_village, q12_mother_birth_village, Q26, Q27,
--    SC/ST, and Q14 language fields from existing saved columns.
-- ============================================================================

-- STEP 1: Add all missing granular columns safely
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

-- STEP 2: Recover Father & Mother Birth State / District / Village from combined birthplace strings
WITH parsed_parents AS (
  SELECT
    id,
    CASE WHEN NULLIF(TRIM(q11_father_birthplace), '') IS NOT NULL
         THEN regexp_split_to_array(TRIM(q11_father_birthplace), '\s*,\s*')
         ELSE NULL END AS f_arr,
    CASE WHEN NULLIF(TRIM(q12_mother_birthplace), '') IS NOT NULL
         THEN regexp_split_to_array(TRIM(q12_mother_birthplace), '\s*,\s*')
         ELSE NULL END AS m_arr,
    CASE WHEN NULLIF(TRIM(q26_birth_place_details), '') IS NOT NULL
         THEN regexp_split_to_array(TRIM(q26_birth_place_details), '\s*,\s*')
         ELSE NULL END AS b26_arr,
    CASE WHEN NULLIF(TRIM(q27_last_residence_details), '') IS NOT NULL
         THEN regexp_split_to_array(TRIM(q27_last_residence_details), '\s*,\s*')
         ELSE NULL END AS r27_arr
  FROM members
)
UPDATE members AS mem
SET
  -- Q.11 Father Birth State / District / Village
  q11_father_birth_state = COALESCE(
    NULLIF(TRIM(mem.q11_father_birth_state), ''),
    CASE
      WHEN p.f_arr IS NULL THEN NULL
      WHEN array_length(p.f_arr, 1) >= 2 THEN p.f_arr[array_length(p.f_arr, 1)]
      WHEN array_length(p.f_arr, 1) = 1 AND p.f_arr[1] ~ '\([^)]+\)$' THEN p.f_arr[1]
      ELSE NULL
    END
  ),
  q11_father_birth_district = COALESCE(
    NULLIF(TRIM(mem.q11_father_birth_district), ''),
    CASE
      WHEN p.f_arr IS NULL THEN NULL
      WHEN array_length(p.f_arr, 1) >= 3 THEN p.f_arr[array_length(p.f_arr, 1) - 1]
      WHEN array_length(p.f_arr, 1) = 2 AND p.f_arr[1] ~ '\([^)]+\)$' THEN p.f_arr[1]
      ELSE NULL
    END
  ),
  q11_father_birth_village = COALESCE(
    NULLIF(TRIM(mem.q11_father_birth_village), ''),
    CASE
      WHEN p.f_arr IS NULL THEN NULL
      WHEN array_length(p.f_arr, 1) >= 3 THEN array_to_string(p.f_arr[1 : array_length(p.f_arr, 1) - 2], ', ')
      WHEN array_length(p.f_arr, 1) = 2 AND p.f_arr[1] !~ '\([^)]+\)$' THEN p.f_arr[1]
      WHEN array_length(p.f_arr, 1) = 1 AND p.f_arr[1] !~ '\([^)]+\)$' THEN p.f_arr[1]
      ELSE NULL
    END
  ),

  -- Q.12 Mother Birth State / District / Village
  q12_mother_birth_state = COALESCE(
    NULLIF(TRIM(mem.q12_mother_birth_state), ''),
    CASE
      WHEN p.m_arr IS NULL THEN NULL
      WHEN array_length(p.m_arr, 1) >= 2 THEN p.m_arr[array_length(p.m_arr, 1)]
      WHEN array_length(p.m_arr, 1) = 1 AND p.m_arr[1] ~ '\([^)]+\)$' THEN p.m_arr[1]
      ELSE NULL
    END
  ),
  q12_mother_birth_district = COALESCE(
    NULLIF(TRIM(mem.q12_mother_birth_district), ''),
    CASE
      WHEN p.m_arr IS NULL THEN NULL
      WHEN array_length(p.m_arr, 1) >= 3 THEN p.m_arr[array_length(p.m_arr, 1) - 1]
      WHEN array_length(p.m_arr, 1) = 2 AND p.m_arr[1] ~ '\([^)]+\)$' THEN p.m_arr[1]
      ELSE NULL
    END
  ),
  q12_mother_birth_village = COALESCE(
    NULLIF(TRIM(mem.q12_mother_birth_village), ''),
    CASE
      WHEN p.m_arr IS NULL THEN NULL
      WHEN array_length(p.m_arr, 1) >= 3 THEN array_to_string(p.m_arr[1 : array_length(p.m_arr, 1) - 2], ', ')
      WHEN array_length(p.m_arr, 1) = 2 AND p.m_arr[1] !~ '\([^)]+\)$' THEN p.m_arr[1]
      WHEN array_length(p.m_arr, 1) = 1 AND p.m_arr[1] !~ '\([^)]+\)$' THEN p.m_arr[1]
      ELSE NULL
    END
  ),

  -- Q.26 Member Birth State / District / Village (when born in India outside village)
  q26_birth_state = COALESCE(
    NULLIF(TRIM(mem.q26_birth_state), ''),
    CASE
      WHEN p.b26_arr IS NULL OR mem.q26_birth_place_type = 'outside' THEN NULL
      WHEN array_length(p.b26_arr, 1) >= 2 THEN p.b26_arr[array_length(p.b26_arr, 1)]
      WHEN array_length(p.b26_arr, 1) = 1 AND p.b26_arr[1] ~ '\([^)]+\)$' THEN p.b26_arr[1]
      ELSE NULL
    END
  ),
  q26_birth_district = COALESCE(
    NULLIF(TRIM(mem.q26_birth_district), ''),
    CASE
      WHEN p.b26_arr IS NULL OR mem.q26_birth_place_type = 'outside' THEN NULL
      WHEN array_length(p.b26_arr, 1) >= 3 THEN p.b26_arr[array_length(p.b26_arr, 1) - 1]
      WHEN array_length(p.b26_arr, 1) = 2 AND p.b26_arr[1] ~ '\([^)]+\)$' THEN p.b26_arr[1]
      ELSE NULL
    END
  ),
  q26_birth_village = COALESCE(
    NULLIF(TRIM(mem.q26_birth_village), ''),
    CASE
      WHEN p.b26_arr IS NULL OR mem.q26_birth_place_type = 'outside' THEN NULL
      WHEN array_length(p.b26_arr, 1) >= 3 THEN array_to_string(p.b26_arr[1 : array_length(p.b26_arr, 1) - 2], ', ')
      WHEN array_length(p.b26_arr, 1) = 2 AND p.b26_arr[1] !~ '\([^)]+\)$' THEN p.b26_arr[1]
      WHEN array_length(p.b26_arr, 1) = 1 AND p.b26_arr[1] !~ '\([^)]+\)$' THEN p.b26_arr[1]
      ELSE NULL
    END
  ),

  -- Q.27 Last Residence State / District / Village (when in India outside village)
  q27_last_residence_state = COALESCE(
    NULLIF(TRIM(mem.q27_last_residence_state), ''),
    CASE
      WHEN p.r27_arr IS NULL OR mem.q27_last_residence_type = 'outside' THEN NULL
      WHEN array_length(p.r27_arr, 1) >= 2 THEN p.r27_arr[array_length(p.r27_arr, 1)]
      WHEN array_length(p.r27_arr, 1) = 1 AND p.r27_arr[1] ~ '\([^)]+\)$' THEN p.r27_arr[1]
      ELSE NULL
    END
  ),
  q27_last_residence_district = COALESCE(
    NULLIF(TRIM(mem.q27_last_residence_district), ''),
    CASE
      WHEN p.r27_arr IS NULL OR mem.q27_last_residence_type = 'outside' THEN NULL
      WHEN array_length(p.r27_arr, 1) >= 3 THEN p.r27_arr[array_length(p.r27_arr, 1) - 1]
      WHEN array_length(p.r27_arr, 1) = 2 AND p.r27_arr[1] ~ '\([^)]+\)$' THEN p.r27_arr[1]
      ELSE NULL
    END
  ),
  q27_last_residence_village = COALESCE(
    NULLIF(TRIM(mem.q27_last_residence_village), ''),
    CASE
      WHEN p.r27_arr IS NULL OR mem.q27_last_residence_type = 'outside' THEN NULL
      WHEN array_length(p.r27_arr, 1) >= 3 THEN array_to_string(p.r27_arr[1 : array_length(p.r27_arr, 1) - 2], ', ')
      WHEN array_length(p.r27_arr, 1) = 2 AND p.r27_arr[1] !~ '\([^)]+\)$' THEN p.r27_arr[1]
      WHEN array_length(p.r27_arr, 1) = 1 AND p.r27_arr[1] !~ '\([^)]+\)$' THEN p.r27_arr[1]
      ELSE NULL
    END
  ),

  -- Q.10 SC/ST flags & Q.14 other languages
  q10a_sc = COALESCE(mem.q10a_sc, CASE WHEN mem.q10a_sc_st = 1 THEN 1 ELSE 2 END),
  q10b_st = COALESCE(mem.q10b_st, CASE WHEN mem.q10a_sc_st = 2 THEN 1 ELSE 2 END),
  q14b_other_lang1 = COALESCE(NULLIF(TRIM(mem.q14b_other_lang1), ''), mem.q14b_other_languages[1]),
  q14c_other_lang2 = COALESCE(NULLIF(TRIM(mem.q14c_other_lang2), ''), mem.q14b_other_languages[2])
FROM parsed_parents p
WHERE mem.id = p.id;

-- STEP 3: Quick verification summary
SELECT
  COUNT(*) AS total_members,
  COUNT(q11_father_birthplace) AS father_birthplace_present,
  COUNT(q11_father_birth_village) AS father_village_recovered,
  COUNT(q12_mother_birthplace) AS mother_birthplace_present,
  COUNT(q12_mother_birth_village) AS mother_village_recovered
FROM members;
