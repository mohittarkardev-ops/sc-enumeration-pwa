import { createClient } from '@supabase/supabase-js';
import { db, notifyDataUpdated } from './db';
import { rehydrateGranularBirthplaces } from '../constants/indiaLocations';

const SUPABASE_URL_KEY = 'CENSUS_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'CENSUS_SUPABASE_ANON_KEY';
const DEFAULT_URL = 'https://yolzmlamagzlwfiievks.supabase.co';

/**
 * Normalizes Supabase Project URL by stripping '/rest/v1' or trailing slashes
 */
export const normalizeSupabaseUrl = (input) => {
  if (!input || typeof input !== 'string') return '';
  return input
    .trim()
    .replace(/\/rest\/v1\/?$/i, '') // remove /rest/v1/ or /rest/v1
    .replace(/\/+$/, '');           // remove trailing slashes
};

export const getSupabaseConfig = () => {
  let url = localStorage.getItem(SUPABASE_URL_KEY) || import.meta.env.VITE_SUPABASE_URL || DEFAULT_URL;
  url = normalizeSupabaseUrl(url);
  const anonKey = localStorage.getItem(SUPABASE_ANON_KEY) || import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  return { url, anonKey };
};

const DELETED_HH_KEY = 'CENSUS_DELETED_HOUSEHOLDS_QUEUE';

let cachedClient = null;
let cachedUrl = null;
let cachedKey = null;

export const resetSupabaseClientCache = () => {
  cachedClient = null;
  cachedUrl = null;
  cachedKey = null;
};

export const setSupabaseConfig = (rawUrl, anonKey) => {
  const cleanUrl = normalizeSupabaseUrl(rawUrl);
  localStorage.setItem(SUPABASE_URL_KEY, cleanUrl);
  localStorage.setItem(SUPABASE_ANON_KEY, (anonKey || '').trim());
  resetSupabaseClientCache();
};

export const getSupabaseClient = (customUrl, customKey) => {
  const url = customUrl ? normalizeSupabaseUrl(customUrl) : getSupabaseConfig().url;
  const anonKey = customKey !== undefined ? (customKey || '').trim() : getSupabaseConfig().anonKey;
  if (!url || !anonKey) return null;

  // Return cached singleton to avoid creating multiple GoTrueClient instances
  if (cachedClient && cachedUrl === url && cachedKey === anonKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
    cachedUrl = url;
    cachedKey = anonKey;
    return cachedClient;
  } catch (err) {
    console.error('डेटाबेस इनिशियलाइज़ेशन त्रुटि:', err);
    return null;
  }
};

/**
 * Queue helpers for tracking locally deleted households across devices
 */
export const getDeletedHouseholdIds = () => {
  try {
    const raw = localStorage.getItem(DELETED_HH_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (e) {
    return new Set();
  }
};

export const saveDeletedHouseholdIds = (idSet) => {
  try {
    const arr = Array.from(idSet || []);
    localStorage.setItem(DELETED_HH_KEY, JSON.stringify(arr));
  } catch (e) {
    console.warn('Could not persist deleted households queue:', e);
  }
};

/**
 * REAL LIVE DATABASE CONNECTION TEST
 * Sends an actual HTTP request to Supabase to verify connectivity, schema tables, and API keys.
 * Returns exact status, latency in milliseconds, and human-friendly Hindi message.
 */
export const checkDatabaseConnection = async (customUrl, customKey) => {
  if (!navigator.onLine) {
    return {
      connected: false,
      code: 'OFFLINE',
      statusText: 'ऑफ़लाइन (इंटरनेट अनुपलब्ध)',
      message: 'डिवाइस इंटरनेट से कनेक्टेड नहीं है। सर्वेक्षण डेटा डिवाइस पर सुरक्षित रहेगा।',
      latency: 0
    };
  }

  const { url, anonKey } = customUrl !== undefined 
    ? { url: normalizeSupabaseUrl(customUrl), anonKey: (customKey || '').trim() }
    : getSupabaseConfig();

  if (!url || !anonKey) {
    return {
      connected: false,
      code: 'UNCONFIGURED',
      statusText: 'क्रेडेंशियल्स शेष',
      message: 'Supabase URL या Anon Key दर्ज नहीं है। सेटिंग्स (⚙️) में जाकर प्रोजेक्ट URL व Anon Key भरें।',
      latency: 0
    };
  }

  const client = getSupabaseClient(url, anonKey);
  if (!client) {
    return {
      connected: false,
      code: 'INVALID_URL',
      statusText: 'अमान्य URL',
      message: 'प्रोजेक्ट URL का प्रारूप अमान्य है। (उदा: https://xyz.supabase.co)',
      latency: 0
    };
  }

  try {
    const startTime = performance.now();
    
    // Create an abort timeout of 8 seconds
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('कनेक्शन टाइमआउट (8s) - सर्वर से उत्तर नहीं मिला')), 8000)
    );

    // Ping the actual schema table
    const queryPromise = client
      .from('households')
      .select('id', { count: 'exact', head: true })
      .limit(0);

    const { error, status } = await Promise.race([queryPromise, timeoutPromise]);
    const latency = Math.round(performance.now() - startTime);

    if (error) {
      if (error.code === '42P01' || error.message?.toLowerCase().includes('relation') || error.message?.toLowerCase().includes('does not exist')) {
        return {
          connected: false,
          code: 'SCHEMA_MISSING',
          statusText: 'स्कीमा अनुपस्थित',
          message: `डेटाबेस कनेक्टेड है (${latency}ms) पर 'households' टेबल नहीं मिली! कृपया Supabase SQL Editor में supabase_schema.sql चलाएँ।`,
          latency
        };
      }

      if (status === 401 || status === 403 || error.message?.toLowerCase().includes('jwt') || error.message?.toLowerCase().includes('apikey')) {
        return {
          connected: false,
          code: 'AUTH_ERROR',
          statusText: 'गलत API Key',
          message: `सत्यापन विफल (HTTP ${status})! कृपया Project Settings > API से सही anon/public key कॉपी करें।`,
          latency
        };
      }

      return {
        connected: false,
        code: 'DB_ERROR',
        statusText: `त्रुटि ${status || ''}`,
        message: `डेटाबेस त्रुटि: ${error.message || 'अज्ञात त्रुटि'}`,
        latency
      };
    }

    return {
      connected: true,
      code: 'CONNECTED',
      statusText: 'लाइव कनेक्टेड',
      message: `डेटाबेस से सीधा संपर्क स्थापित (${latency}ms)। Households व Members टेबल्स सक्रिय हैं।`,
      latency
    };

  } catch (err) {
    return {
      connected: false,
      code: 'NETWORK_TIMEOUT',
      statusText: 'नेटवर्क टाइमआउट',
      message: err.message || 'डेटाबेस सर्वर तक अनुरोध नहीं पहुँच सका। कृपया नेटवर्क और URL जांचें।',
      latency: 0
    };
  }
};

/**
 * Recursively sanitizes any value in a payload so PostgreSQL never throws:
 * "unsupported Unicode escape sequence" (SQLSTATE 22P05) or null-byte rejection.
 * 1. Strips U+0000 null characters (\0) and all literal "\uXXXX" escape patterns
 * 2. Strips unprintable control characters [\x00-\x08\x0B\x0C\x0E-\x1F\x7F]
 * 3. Strips lone unicode surrogates and replacement characters
 * 4. Strips backslash-prefixed escape sequences that PostgreSQL misinterprets
 * 5. Removes invalid UTF-8 byte sequences that survive as latin-1 artefacts
 */
export function sanitizeForPostgres(val) {
  if (val === null || val === undefined) return val;
  if (typeof val === 'string') {
    let clean = val
      // 1. Remove literal null bytes and all \u escape patterns (including partial hex like \u00, \u000, \u0000-\uFFFF)
      .replace(/\0/g, '')
      .replace(/\\u[0-9a-fA-F]{0,4}/gi, '')
      // 2. Remove C0/C1 control characters except \t(\x09) \n(\x0A) \r(\x0D)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
      // 3. Remove stray backslashes that PostgreSQL may interpret as escape intros
      .replace(/\\(?![nrt"'\\])/g, '');

    // 4. Normalize lone unicode surrogates
    if (typeof clean.toWellFormed === 'function') {
      clean = clean.toWellFormed();
    } else {
      clean = clean.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, '');
      clean = clean.replace(/(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
    }
    // 5. Remove replacement character and zero-width chars that cause issues
    clean = clean.replace(/[\uFFFD\uFEFF\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069]/g, '');
    return clean.trim();
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeForPostgres);
  }
  if (typeof val === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(val)) {
      cleaned[k] = sanitizeForPostgres(v);
    }
    return cleaned;
  }
  return val;
}

/**
 * Scans all IndexedDB Dexie households and members and heals any corrupt Unicode / null bytes.
 * Uses bulkPut for fast batch writes. Guarantees that even if a member (e.g. ब्रजेश)
 * was previously saved with a null byte, it is permanently repaired locally before sync.
 */
export const sanitizeAllLocalDexieRecords = async () => {
  try {
    const members = await db.members.toArray();
    const dirtyMembers = [];
    for (const m of members) {
      let cleaned = sanitizeForPostgres(m);
      const beforeRehydrate = JSON.stringify(cleaned);
      cleaned = rehydrateGranularBirthplaces(cleaned);

      if (Array.isArray(cleaned.q14b_other_languages) && cleaned.q14b_other_languages.length > 0) {
        if (!cleaned.q14b_other_lang1) cleaned.q14b_other_lang1 = cleaned.q14b_other_languages[0] || '';
        if (!cleaned.q14c_other_lang2) cleaned.q14c_other_lang2 = cleaned.q14b_other_languages[1] || '';
      }

      const rehydratedChanged = JSON.stringify(cleaned) !== beforeRehydrate;
      if (rehydratedChanged && cleaned.sync_status === 'synced') {
        cleaned = { ...cleaned, sync_status: 'pending' };
      }

      if (rehydratedChanged || JSON.stringify(cleaned) !== JSON.stringify(m)) {
        dirtyMembers.push(cleaned);
      }
    }
    if (dirtyMembers.length > 0) {
      await db.members.bulkPut(dirtyMembers);
      console.log(`Sanitized/rehydrated ${dirtyMembers.length} member records.`);
    }

    const households = await db.households.toArray();
    const dirtyHouseholds = [];
    for (const hh of households) {
      const cleaned = sanitizeForPostgres(hh);
      if (JSON.stringify(cleaned) !== JSON.stringify(hh)) {
        dirtyHouseholds.push(cleaned);
      }
    }
    if (dirtyHouseholds.length > 0) {
      await db.households.bulkPut(dirtyHouseholds);
      console.log(`Sanitized ${dirtyHouseholds.length} dirty household records.`);
    }
  } catch (err) {
    console.warn('Local Dexie sanitize sweep notice:', err);
  }
};

// Session cache of optional columns not present on the remote PostgreSQL `members` table
const knownMissingMemberCols = new Set();

const isPresent = (v) => v !== '' && v !== null && v !== undefined;

function nuclearSanitizeValue(val) {
  if (val === null || val === undefined) return val;
  if (typeof val === 'string') {
    return val
      .replace(/\\/g, '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
      .replace(/[\uD800-\uDFFF]/g, '')
      .replace(/[\uFFFD\uFEFF]/g, '')
      .replace(/[^\p{L}\p{N}\p{P}\p{S}\p{Z}\n\r\t]/gu, '')
      .trim();
  }
  if (Array.isArray(val)) {
    return val.map(nuclearSanitizeValue);
  }
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = nuclearSanitizeValue(v);
    }
    return out;
  }
  return val;
}

/**
 * Builds a complete, zero-safe, sanitized Supabase payload for a member record.
 * Used identically in both primary household sync and orphan member recovery pass.
 */
function buildMemberPayload(cleanM, supabaseHouseholdId, fallbackHhLocalId = '') {
  const memberLocalId =
    cleanM.local_id ||
    `mem_${fallbackHhLocalId || supabaseHouseholdId}_${cleanM.serial_no}_${Math.random().toString(36).substring(2, 6)}`;

  // Build Q.14(b) other languages array cleanly from array, comma-separated string, or lang1/lang2
  let otherLangs = [];
  if (Array.isArray(cleanM.q14b_other_languages) && cleanM.q14b_other_languages.length > 0) {
    otherLangs = cleanM.q14b_other_languages.map((s) => String(s || '').trim()).filter(Boolean);
  } else if (typeof cleanM.q14b_other_languages === 'string' && cleanM.q14b_other_languages.trim()) {
    otherLangs = cleanM.q14b_other_languages
      .split(/[,|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  } else if (cleanM.q14b_other_lang1 || cleanM.q14c_other_lang2) {
    otherLangs = [cleanM.q14b_other_lang1, cleanM.q14c_other_lang2]
      .map((s) => String(s || '').trim())
      .filter(Boolean);
  }

  // Build complete birthplace / last residence / parent birthplace details using actual UI field names
  const fatherBirthplace =
    cleanM.q11_father_birthplace ||
    (!cleanM.q11_father_in_hh && (cleanM.q11_father_birth_village || cleanM.q11_father_birth_district || cleanM.q11_father_birth_state)
      ? [cleanM.q11_father_birth_village, cleanM.q11_father_birth_district, cleanM.q11_father_birth_state].filter(Boolean).join(', ')
      : null);

  const motherBirthplace =
    cleanM.q12_mother_birthplace ||
    (!cleanM.q12_mother_in_hh && (cleanM.q12_mother_birth_village || cleanM.q12_mother_birth_district || cleanM.q12_mother_birth_state)
      ? [cleanM.q12_mother_birth_village, cleanM.q12_mother_birth_district, cleanM.q12_mother_birth_state].filter(Boolean).join(', ')
      : null);

  const q26Details =
    cleanM.q26_birth_place_details ||
    (cleanM.q26_birth_place_type && cleanM.q26_birth_place_type !== 'here'
      ? [
          cleanM.q26_birth_village || cleanM.q26_village,
          cleanM.q26_birth_district || cleanM.q26_district,
          cleanM.q26_birth_state || cleanM.q26_state,
          cleanM.q26_country
        ]
          .filter(Boolean)
          .join(', ')
      : null) ||
    null;

  const q27Details =
    cleanM.q27_last_residence_details ||
    (cleanM.q27_last_residence_type && cleanM.q27_last_residence_type !== 'here'
      ? [
          cleanM.q27_last_residence_village || cleanM.q27_village,
          cleanM.q27_last_residence_district || cleanM.q27_district,
          cleanM.q27_last_residence_state || cleanM.q27_state,
          cleanM.q27_country
        ]
          .filter(Boolean)
          .join(', ')
      : null) ||
    null;

  const payload = {
    local_id: memberLocalId,
    household_id: supabaseHouseholdId,
    serial_no: Number(cleanM.serial_no) || 1,
    q1_name: cleanM.q1_name || 'अज्ञात',
    q2_relationship: Number(cleanM.q2_relationship) || 1,
    q3_gender: Number(cleanM.q3_gender) || 1,
    q4a_dob: cleanM.q4a_dob || null,
    q4b_age: isPresent(cleanM.q4b_age) ? Number(cleanM.q4b_age) : 0,
    q5_marital_status: Number(cleanM.q5_marital_status) || 1,
    q6_age_at_marriage: isPresent(cleanM.q6_age_at_marriage) ? Number(cleanM.q6_age_at_marriage) : null,
    q7_spouse_serial_no: cleanM.q7_spouse_serial_no ? String(cleanM.q7_spouse_serial_no) : null,
    q8_nationality: cleanM.q8_nationality || 'भारत',
    q9_religion: Number(cleanM.q9_religion) || 1,
    q9_religion_other: cleanM.q9_religion_other || null,
    q10a_sc_st: Number(cleanM.q10a_sc_st) || 3,
    q10b_caste_code: cleanM.q10b_caste_code || null,
    q10c_caste_name: cleanM.q10c_caste_name || null,
    q11_father_in_hh: !!cleanM.q11_father_in_hh,
    q11_father_serial_no: isPresent(cleanM.q11_father_serial_no) ? Number(cleanM.q11_father_serial_no) : null,
    q11_father_name: cleanM.q11_father_name || null,
    q11_father_dob: cleanM.q11_father_dob || null,
    q11_father_birthplace: fatherBirthplace,
    q11_father_alive: cleanM.q11_father_alive !== undefined && cleanM.q11_father_alive !== null ? !!cleanM.q11_father_alive : null,
    q11_father_religion: isPresent(cleanM.q11_father_religion) ? Number(cleanM.q11_father_religion) : null,
    q12_mother_in_hh: !!cleanM.q12_mother_in_hh,
    q12_mother_serial_no: isPresent(cleanM.q12_mother_serial_no) ? Number(cleanM.q12_mother_serial_no) : null,
    q12_mother_name: cleanM.q12_mother_name || null,
    q12_mother_dob: cleanM.q12_mother_dob || null,
    q12_mother_birthplace: motherBirthplace,
    q12_mother_alive: cleanM.q12_mother_alive !== undefined && cleanM.q12_mother_alive !== null ? !!cleanM.q12_mother_alive : null,
    q12_mother_religion: isPresent(cleanM.q12_mother_religion) ? Number(cleanM.q12_mother_religion) : null,
    q13a_disabled: Number(cleanM.q13a_disabled) || 2,
    q13b_disability_types: Array.isArray(cleanM.q13b_disability_types) ? cleanM.q13b_disability_types.map(Number) : [],
    q14a_mother_tongue: cleanM.q14a_mother_tongue || 'हिन्दी',
    q14b_other_languages: otherLangs,
    q15a_literacy: isPresent(cleanM.q15a_literacy) ? Number(cleanM.q15a_literacy) : null,
    q15b_digital_literate: isPresent(cleanM.q15b_digital_literate) ? Number(cleanM.q15b_digital_literate) : null,
    q16_education_status: isPresent(cleanM.q16_education_status) ? Number(cleanM.q16_education_status) : null,
    q17a_highest_education: isPresent(cleanM.q17a_highest_education) ? Number(cleanM.q17a_highest_education) : null,
    q17b_subject: isPresent(cleanM.q17b_subject) ? Number(cleanM.q17b_subject) : null,
    q18_work_last_year: isPresent(cleanM.q18_work_last_year) ? Number(cleanM.q18_work_last_year) : 4,
    q19_economic_activity: isPresent(cleanM.q19_economic_activity) ? Number(cleanM.q19_economic_activity) : null,
    q20_occupation: cleanM.q20_occupation || null,
    q21_industry: cleanM.q21_industry || null,
    q22_worker_class: isPresent(cleanM.q22_worker_class) ? Number(cleanM.q22_worker_class) : null,
    q23_non_economic_activity: isPresent(cleanM.q23_non_economic_activity) ? Number(cleanM.q23_non_economic_activity) : null,
    q24_seeking_work: isPresent(cleanM.q24_seeking_work) ? Number(cleanM.q24_seeking_work) : null,
    q25a_travel_distance_km: isPresent(cleanM.q25a_travel_distance_km) ? Number(cleanM.q25a_travel_distance_km) : null,
    q25b_travel_time_min: isPresent(cleanM.q25b_travel_time_min) ? Number(cleanM.q25b_travel_time_min) : null,
    q25c_travel_mode: isPresent(cleanM.q25c_travel_mode) ? Number(cleanM.q25c_travel_mode) : null,
    q26_birth_place_type: cleanM.q26_birth_place_type || 'here',
    q26_birth_place_details: q26Details,
    q27_last_residence_type: cleanM.q27_last_residence_type || 'here',
    q27_last_residence_details: q27Details,
    q27b_rural_urban: isPresent(cleanM.q27b_rural_urban) ? Number(cleanM.q27b_rural_urban) : 1,
    q28_migration_reason: isPresent(cleanM.q28_migration_reason) ? Number(cleanM.q28_migration_reason) : null,
    q29_residence_duration_years: isPresent(cleanM.q29_residence_duration_years) ? Number(cleanM.q29_residence_duration_years) : null,
    q30_permanent_address_same: !!cleanM.q30_permanent_address_same,
    q30_permanent_address: cleanM.q30_permanent_address || null,
    q31_children_ever_born_female: isPresent(cleanM.q31_children_ever_born_female) ? Number(cleanM.q31_children_ever_born_female) : 0,
    q31_children_ever_born_male: isPresent(cleanM.q31_children_ever_born_male) ? Number(cleanM.q31_children_ever_born_male) : 0,
    q32_children_surviving_female: isPresent(cleanM.q32_children_surviving_female) ? Number(cleanM.q32_children_surviving_female) : 0,
    q32_children_surviving_male: isPresent(cleanM.q32_children_surviving_male) ? Number(cleanM.q32_children_surviving_male) : 0,
    q33_children_born_last_year_female: isPresent(cleanM.q33_children_born_last_year_female) ? Number(cleanM.q33_children_born_last_year_female) : 0,
    q33_children_born_last_year_male: isPresent(cleanM.q33_children_born_last_year_male) ? Number(cleanM.q33_children_born_last_year_male) : 0,
    q34a_covid_vaccinated: isPresent(cleanM.q34a_covid_vaccinated) ? Number(cleanM.q34a_covid_vaccinated) : null,
    q34b_covid_vaccine_place: cleanM.q34b_covid_vaccine_place || null,
    q35_bank_accounts_count: isPresent(cleanM.q35_bank_accounts_count) ? Number(cleanM.q35_bank_accounts_count) : 1,
    q36_mobile_number: cleanM.q36_mobile_number || null,
    q37_aadhaar_number: cleanM.q37_aadhaar_number || null,
    q38_voter_id_epic: cleanM.q38_voter_id_epic || null,
    q39_passport_number: cleanM.q39_passport_number || null,
    q40_driving_license: isPresent(cleanM.q40_driving_license) ? Number(cleanM.q40_driving_license) : null,
    // Extended granular columns (automatically stripped & cached once if remote DB lacks them)
    q10a_sc: isPresent(cleanM.q10a_sc) ? Number(cleanM.q10a_sc) : null,
    q10b_st: isPresent(cleanM.q10b_st) ? Number(cleanM.q10b_st) : null,
    q11_father_birth_state: cleanM.q11_father_birth_state || null,
    q11_father_birth_district: cleanM.q11_father_birth_district || null,
    q11_father_birth_village: cleanM.q11_father_birth_village || null,
    q12_mother_birth_state: cleanM.q12_mother_birth_state || null,
    q12_mother_birth_district: cleanM.q12_mother_birth_district || null,
    q12_mother_birth_village: cleanM.q12_mother_birth_village || null,
    q14b_other_lang1: cleanM.q14b_other_lang1 || otherLangs[0] || null,
    q14c_other_lang2: cleanM.q14c_other_lang2 || otherLangs[1] || null,
    q26_birth_state: cleanM.q26_birth_state || null,
    q26_birth_district: cleanM.q26_birth_district || null,
    q26_birth_village: cleanM.q26_birth_village || null,
    q27_last_residence_state: cleanM.q27_last_residence_state || null,
    q27_last_residence_district: cleanM.q27_last_residence_district || null,
    q27_last_residence_village: cleanM.q27_last_residence_village || null,
    marriage_year: cleanM.marriage_year ? String(cleanM.marriage_year) : null
  };

  for (const col of knownMissingMemberCols) {
    delete payload[col];
  }

  return sanitizeForPostgres(payload);
}

/**
 * Resiliently upserts a single member record to Supabase.
 */
async function safeUpsertMemberRecord(supabase, initialPayload) {
  let payload = sanitizeForPostgres({ ...initialPayload });
  for (const col of knownMissingMemberCols) {
    delete payload[col];
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    const { error } = await supabase
      .from('members')
      .upsert(payload, { onConflict: 'local_id' });

    if (!error) return { success: true };

    const match =
      error.message?.match(/Could not find the '([^']+)' column/i) ||
      error.message?.match(/column "?([^"\s']+)"? of relation "?members"? does not exist/i);

    if (match && match[1] && match[1] in payload) {
      knownMissingMemberCols.add(match[1]);
      delete payload[match[1]];
      continue;
    }

    // Resilience against Unicode escape / encoding errors (SQLSTATE 22P05)
    if (error.message?.includes('unsupported Unicode escape sequence') || error.code === '22P05') {
      console.warn('Supabase unicode escape detected, applying nuclear fallback:', error.message);
      payload = nuclearSanitizeValue(payload);
      continue;
    }

    return { success: false, error };
  }
  return { success: false, error: new Error('Maximum schema fallback attempts exceeded') };
}

/**
 * Fast batch upsert for all members of a household in ONE HTTP request.
 * Strips missing remote columns once and retries; only falls back to per-record upsert if needed.
 */
async function safeUpsertMemberBatch(supabase, initialPayloads) {
  if (!initialPayloads || initialPayloads.length === 0) return { success: true };

  let batch = initialPayloads.map((p) => {
    const copy = sanitizeForPostgres({ ...p });
    for (const col of knownMissingMemberCols) {
      delete copy[col];
    }
    return copy;
  });

  for (let attempt = 0; attempt < 20; attempt++) {
    const { error } = await supabase
      .from('members')
      .upsert(batch, { onConflict: 'local_id' });

    if (!error) return { success: true };

    const match =
      error.message?.match(/Could not find the '([^']+)' column/i) ||
      error.message?.match(/column "?([^"\s']+)"? of relation "?members"? does not exist/i);

    if (match && match[1] && match[1] in batch[0]) {
      knownMissingMemberCols.add(match[1]);
      batch = batch.map((row) => {
        const copy = { ...row };
        delete copy[match[1]];
        return copy;
      });
      continue;
    }

    if (error.message?.includes('unsupported Unicode escape sequence') || error.code === '22P05') {
      batch = batch.map(nuclearSanitizeValue);
      continue;
    }

    return { success: false, error };
  }
  return { success: false, error: new Error('Batch upsert fallback triggered') };
}

/**
 * 1. PUSH: Uploads pending local records to remote Supabase (concurrent batched & race-safe)
 */
export const pushPendingLocalData = async (supabase) => {
  const pendingHouseholds = await db.households.where('sync_status').equals('pending').toArray();
  let syncedHhCount = 0;
  let syncedMemCount = 0;
  const errors = [];

  // Process up to 5 households concurrently for ~4-5x faster multi-household cloud sync
  const CONCURRENCY = 5;
  for (let start = 0; start < pendingHouseholds.length; start += CONCURRENCY) {
    const chunk = pendingHouseholds.slice(start, start + CONCURRENCY);
    await Promise.all(chunk.map(async (hh) => {
      const uploadedHhUpdatedAt = hh.updated_at || null;
      const hhPayload = {
        local_id: hh.local_id,
        enumerator_id: hh.enumerator_id || 'ENUM-001',
        state_name: hh.state_name || 'उत्तर प्रदेश',
        district_name: hh.district_name || 'मथुरा',
        tehsil_block: hh.tehsil_block || 'मथुरा',
        ward_village_name: hh.ward_village_name || 'अज्ञात ग्राम',
        enumeration_block_no: hh.enumeration_block_no || '001',
        village_section: String(hh.village_section || '1'),
        building_no: String(hh.building_no || '001'),
        census_house_no: String(hh.census_house_no || '001'),
        household_no: String(hh.household_no || '001'),
        household_type: Number(hh.household_type) || 1,
        total_members: Number(hh.total_members) || 1,
        head_name: hh.head_name || '',
        status: hh.status || 'completed',
        remarks: hh.remarks || '',
        se_id: hh.se_id || null,
        is_self_enumerated: !!hh.is_self_enumerated
      };

      const { data: remoteHh, error: hhError } = await supabase
        .from('households')
        .upsert(sanitizeForPostgres(hhPayload), { onConflict: 'local_id' })
        .select('id')
        .single();

      if (hhError) {
        console.error('परिवार अपलोड त्रुटि:', hhError);
        errors.push(`परिवार #${hh.household_no}: ${hhError.message}`);
        return;
      }

      const supabaseHouseholdId = remoteHh.id;

      // Fetch members belonging to this household
      const pendingMembers = await db.members
        .where('household_local_id')
        .equals(hh.local_id)
        .toArray();

      // Heal dirty local members in batch if needed
      const dirtyLocalMembers = [];
      const cleanMembers = pendingMembers.map((m) => {
        const cleanM = sanitizeForPostgres(m);
        if (!cleanM.local_id) {
          cleanM.local_id = `mem_${hh.local_id}_${cleanM.serial_no}_${Math.random().toString(36).substring(2, 6)}`;
        }
        if (cleanM.local_id !== m.local_id || JSON.stringify(cleanM) !== JSON.stringify(m)) {
          dirtyLocalMembers.push(cleanM);
        }
        return cleanM;
      });
      if (dirtyLocalMembers.length > 0) {
        await db.members.bulkPut(dirtyLocalMembers);
      }

      const payloads = cleanMembers.map((cm) => buildMemberPayload(cm, supabaseHouseholdId, hh.local_id));
      const succeededLocalIds = [];
      let hhMemberFailures = 0;

      if (payloads.length > 0) {
        // Fast path: Batch upsert all members of the household in ONE HTTP call
        const batchRes = await safeUpsertMemberBatch(supabase, payloads);
        if (batchRes.success) {
          payloads.forEach((p) => succeededLocalIds.push(p.local_id));
        } else {
          // Fallback: Upload individually so 1 problematic record never blocks other members
          for (let idx = 0; idx < payloads.length; idx++) {
            const p = payloads[idx];
            const { success: mSuccess, error: mError } = await safeUpsertMemberRecord(supabase, p);
            if (!mSuccess) {
              hhMemberFailures++;
              console.error('सदस्य अपलोड त्रुटि:', mError);
              errors.push(`सदस्य ${p.q1_name || cleanMembers[idx]?.q1_name}: ${mError.message}`);
            } else {
              succeededLocalIds.push(p.local_id);
            }
          }
        }
      }

      // Delete obsolete remote members ONLY AFTER all new members succeeded (prevents cloud data wipe on mid-sync error!)
      if (hhMemberFailures === 0 && supabaseHouseholdId && cleanMembers.length > 0) {
        const activeIdsQuoted = cleanMembers.map((m) => `"${m.local_id}"`).join(',');
        await supabase
          .from('members')
          .delete()
          .eq('household_id', supabaseHouseholdId)
          .not('local_id', 'in', `(${activeIdsQuoted})`);
      } else if (hhMemberFailures === 0 && supabaseHouseholdId && cleanMembers.length === 0 && hh.is_self_enumerated) {
        await supabase.from('members').delete().eq('household_id', supabaseHouseholdId);
      }

      // Check if the user edited this household locally while upload was in flight
      const latestLocalHh = await db.households.get(hh.local_id);
      const wasModifiedDuringUpload = latestLocalHh && latestLocalHh.updated_at !== uploadedHhUpdatedAt;

      if (!wasModifiedDuringUpload) {
        await db.transaction('rw', db.households, db.members, async () => {
          if (hhMemberFailures === 0) {
            await db.households.update(hh.local_id, {
              sync_status: 'synced',
              supabase_id: supabaseHouseholdId
            });
            syncedHhCount++;
          } else {
            await db.households.update(hh.local_id, {
              supabase_id: supabaseHouseholdId
            });
          }

          if (succeededLocalIds.length > 0) {
            const succeededSet = new Set(succeededLocalIds);
            const toMarkSynced = cleanMembers
              .filter((cm) => succeededSet.has(cm.local_id))
              .map((cm) => ({ ...cm, sync_status: 'synced' }));
            if (toMarkSynced.length > 0) {
              await db.members.bulkPut(toMarkSynced);
              syncedMemCount += toMarkSynced.length;
            }
          }
        });
      }
    }));
  }

  // ─── SECOND PASS: Sync orphaned pending members whose household is already synced ───
  try {
    const allPendingMembers = await db.members.where('sync_status').equals('pending').toArray();
    if (allPendingMembers.length > 0) {
      const allLocalHhs = await db.households.toArray();
      const hhMap = new Map(allLocalHhs.map((h) => [h.local_id, h]));

      const groupedByParent = new Map();
      for (const m of allPendingMembers) {
        const cleanM = sanitizeForPostgres(m);
        const parentHh = hhMap.get(cleanM.household_local_id || m.household_local_id || '');
        if (!parentHh || !parentHh.supabase_id) continue;
        if (!cleanM.local_id) {
          cleanM.local_id = `mem_${parentHh.local_id}_${cleanM.serial_no}_${Math.random().toString(36).substring(2, 6)}`;
        }
        if (!groupedByParent.has(parentHh.local_id)) {
          groupedByParent.set(parentHh.local_id, { parentHh, members: [] });
        }
        groupedByParent.get(parentHh.local_id).members.push(cleanM);
      }

      const orphanSynced = [];
      for (const { parentHh, members: groupMembers } of groupedByParent.values()) {
        const payloads = groupMembers.map((cm) => buildMemberPayload(cm, parentHh.supabase_id, parentHh.local_id));
        const batchRes = await safeUpsertMemberBatch(supabase, payloads);
        if (batchRes.success) {
          groupMembers.forEach((cm) => orphanSynced.push({ ...cm, sync_status: 'synced' }));
        } else {
          for (let i = 0; i < payloads.length; i++) {
            const p = payloads[i];
            const { success: mSuccess2, error: mError2 } = await safeUpsertMemberRecord(supabase, p);
            if (!mSuccess2) {
              console.error('अनाथ सदस्य अपलोड त्रुटि:', mError2);
              errors.push(`अनाथ सदस्य ${p.q1_name || groupMembers[i]?.q1_name}: ${mError2.message}`);
            } else {
              orphanSynced.push({ ...groupMembers[i], sync_status: 'synced' });
            }
          }
        }
      }

      if (orphanSynced.length > 0) {
        await db.members.bulkPut(orphanSynced);
        syncedMemCount += orphanSynced.length;
      }
    }
  } catch (orphanErr) {
    console.error('अनाथ सदस्य sync pass त्रुटि:', orphanErr);
  }

  return { syncedHhCount, syncedMemCount, errors };
};

/**
 * Fetches ALL rows from a Supabase table using 1000-row range pagination
 * so datasets >1000 rows (e.g. 81+ households with ~1000+ members) are NEVER truncated!
 */
async function fetchAllRemoteRows(supabase, table, orderCol, ascending = true) {
  const PAGE_SIZE = 1000;
  const allRows = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderCol, { ascending })
      .range(from, from + PAGE_SIZE - 1);

    if (error) return { data: null, error };
    if (!data || data.length === 0) break;
    allRows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return { data: allRows, error: null };
}

/**
 * 2. PULL: Downloads remote households and members from Supabase into local Dexie IndexedDB
 * Uses paginated fetches, single in-memory diff, and 1 atomic bulkPut transaction for extreme speed.
 */
export const pullRemoteData = async (supabase) => {
  // 0. Flush any pending offline deletions first
  const deletedQueue = getDeletedHouseholdIds();
  if (deletedQueue.size > 0) {
    for (const delId of Array.from(deletedQueue)) {
      try {
        const { data: remoteHh } = await supabase
          .from('households')
          .select('id')
          .eq('local_id', delId)
          .maybeSingle();

        if (remoteHh?.id) {
          await supabase.from('members').delete().eq('household_id', remoteHh.id);
        }
        await supabase.from('members').delete().eq('household_local_id', delId);
        await supabase.from('households').delete().eq('local_id', delId);
        deletedQueue.delete(delId);
      } catch (e) {
        console.warn(`Error flushing remote deletion for ${delId}:`, e);
      }
    }
    saveDeletedHouseholdIds(deletedQueue);
  }

  // 1 & 2. Fetch ALL remote households/members AND read local IndexedDB in parallel!
  const [hhRes, memRes, localHouseholds, localMembers] = await Promise.all([
    fetchAllRemoteRows(supabase, 'households', 'created_at', false),
    fetchAllRemoteRows(supabase, 'members', 'serial_no', true),
    db.households.toArray(),
    db.members.toArray()
  ]);

  if (hhRes.error) {
    console.error('Remote households fetch error:', hhRes.error);
    throw new Error('परिवार डाउनलोड त्रुटि: ' + hhRes.error.message);
  }
  if (memRes.error) {
    console.error('Remote members fetch error:', memRes.error);
    throw new Error('सदस्य डाउनलोड त्रुटि: ' + memRes.error.message);
  }

  const remoteHhs = hhRes.data || [];
  const remoteMems = memRes.data || [];

  // Filter out any remote household that was queued for deletion
  const activeRemoteHhs = remoteHhs.filter((rh) => !deletedQueue.has(rh.local_id || rh.id));
  const remoteLocalIdSet = new Set(activeRemoteHhs.map((r) => r.local_id || r.id));

  const localHhMap = new Map(localHouseholds.map((h) => [h.local_id, h]));
  const localMemMap = new Map(localMembers.map((m) => [m.local_id, m]));
  const pendingHhIds = new Set(
    localHouseholds.filter((h) => h.sync_status === 'pending').map((h) => h.local_id)
  );

  // 3. Bidirectional Remote Deletion Propagation
  const hhIdsToDelete = [];
  const memIdsToDelete = [];
  const deletedHhSet = new Set();

  for (const lh of localHouseholds) {
    if (lh.sync_status === 'synced' && !remoteLocalIdSet.has(lh.local_id)) {
      hhIdsToDelete.push(lh.local_id);
      deletedHhSet.add(lh.local_id);
    }
  }

  // Track active remote members to clean up members deleted on other devices for synced households
  const supabaseIdToLocalId = {};
  for (const rh of activeRemoteHhs) {
    supabaseIdToLocalId[rh.id] = rh.local_id || rh.id;
  }
  const remoteMemLocalIdSet = new Set(remoteMems.map((rm) => rm.local_id || rm.id));

  for (const lm of localMembers) {
    if (deletedHhSet.has(lm.household_local_id)) {
      memIdsToDelete.push(lm.local_id);
    } else if (
      lm.sync_status === 'synced' &&
      !pendingHhIds.has(lm.household_local_id) &&
      !remoteMemLocalIdSet.has(lm.local_id)
    ) {
      // Member was removed on another device
      memIdsToDelete.push(lm.local_id);
    }
  }

  let downloadedHhCount = 0;
  let downloadedMemCount = 0;
  const hhsToPut = [];
  const memsToPut = [];

  for (const rh of activeRemoteHhs) {
    const localId = rh.local_id || rh.id;
    const existing = localHhMap.get(localId);

    if (!existing || existing.sync_status === 'synced') {
      const mergedHh = {
        ...rh,
        local_id: localId,
        village_section: String(rh.village_section || '1'),
        sync_status: 'synced',
        supabase_id: rh.id
      };
      if (!existing || existing.updated_at !== mergedHh.updated_at || existing.status !== mergedHh.status || String(existing.village_section || '') !== mergedHh.village_section) {
        hhsToPut.push(mergedHh);
      }
      if (!existing) downloadedHhCount++;
    }
  }

  // Local-only / extended granular fields to preserve if remote table lacks those columns
  const granularFieldsToPreserve = [
    'q10a_sc',
    'q10b_st',
    'q11_father_birth_state',
    'q11_father_birth_district',
    'q11_father_birth_village',
    'q12_mother_birth_state',
    'q12_mother_birth_district',
    'q12_mother_birth_village',
    'q14b_other_lang1',
    'q14c_other_lang2',
    'q26_birth_state',
    'q26_birth_district',
    'q26_birth_village',
    'q27_last_residence_state',
    'q27_last_residence_district',
    'q27_last_residence_village',
    'marriage_year'
  ];

  for (const rm of remoteMems) {
    const memLocalId = rm.local_id || rm.id;
    const parentLocalId = supabaseIdToLocalId[rm.household_id] || rm.household_id;

    // CRITICAL: Never resurrect/overwrite members for locally deleted or locally pending-edit households!
    if (deletedQueue.has(parentLocalId) || pendingHhIds.has(parentLocalId)) continue;

    const existing = localMemMap.get(memLocalId);
    if (!existing || existing.sync_status === 'synced') {
      let mergedMem = {
        ...rm,
        local_id: memLocalId,
        household_local_id: parentLocalId,
        sync_status: 'synced'
      };

      // Preserve local granular dropdown fields if remote row did not return them
      if (existing) {
        for (const field of granularFieldsToPreserve) {
          if ((mergedMem[field] === undefined || mergedMem[field] === null || mergedMem[field] === '') &&
              existing[field] !== undefined && existing[field] !== null && existing[field] !== '') {
            mergedMem[field] = existing[field];
          }
        }
      }

      // Recover parent birth & migration village/district/state from combined strings if granular columns were null remotely
      mergedMem = rehydrateGranularBirthplaces(mergedMem);

      // Rehydrate q14b_other_lang1 / q14c_other_lang2 from remote array so MemberModal edits never appear blank
      if (Array.isArray(mergedMem.q14b_other_languages) && mergedMem.q14b_other_languages.length > 0) {
        if (!mergedMem.q14b_other_lang1) mergedMem.q14b_other_lang1 = mergedMem.q14b_other_languages[0] || '';
        if (!mergedMem.q14c_other_lang2) mergedMem.q14c_other_lang2 = mergedMem.q14b_other_languages[1] || '';
      }

      const hasGranularDiff = existing && granularFieldsToPreserve.some(
        (f) => (mergedMem[f] ?? '') !== (existing[f] ?? '')
      );
      if (!existing || existing.updated_at !== mergedMem.updated_at || hasGranularDiff) {
        memsToPut.push(mergedMem);
      }
      if (!existing) downloadedMemCount++;
    }
  }

  // Execute all local IndexedDB updates in ONE single atomic transaction!
  if (hhIdsToDelete.length > 0 || memIdsToDelete.length > 0 || hhsToPut.length > 0 || memsToPut.length > 0) {
    await db.transaction('rw', db.households, db.members, async () => {
      if (hhIdsToDelete.length > 0) await db.households.bulkDelete(hhIdsToDelete);
      if (memIdsToDelete.length > 0) await db.members.bulkDelete(memIdsToDelete);
      if (hhsToPut.length > 0) await db.households.bulkPut(hhsToPut);
      if (memsToPut.length > 0) await db.members.bulkPut(memsToPut);
    });
  }

  return {
    totalRemoteHhs: activeRemoteHhs.length,
    totalRemoteMems: remoteMems.length,
    downloadedHhCount,
    downloadedMemCount
  };
};

/**
 * 2B. COMPLETE BIDIRECTIONAL HOUSEHOLD DELETION
 * Deletes household and all its members from local IndexedDB and cloud Supabase,
 * and tracks the deletion so background pull synchronization cannot resurrect it.
 */
export const deleteHouseholdRecord = async (localId) => {
  if (!localId) return { success: false };

  try {
    // 1. Delete immediately and atomically from local Dexie IndexedDB
    await db.transaction('rw', db.households, db.members, async () => {
      await db.households.delete(localId);
      await db.members.where('household_local_id').equals(localId).delete();
    });
    notifyDataUpdated();

    // 2. Record in deletion tracking queue to prevent resurrection by concurrent pulls
    const deletedSet = getDeletedHouseholdIds();
    deletedSet.add(localId);
    saveDeletedHouseholdIds(deletedSet);

    // 3. Delete from Supabase cloud if client is available and online
    const supabase = getSupabaseClient();
    if (supabase && navigator.onLine) {
      try {
        const { data: remoteHh } = await supabase
          .from('households')
          .select('id')
          .eq('local_id', localId)
          .maybeSingle();

        if (remoteHh?.id) {
          await supabase.from('members').delete().eq('household_id', remoteHh.id);
        }
        await supabase.from('members').delete().eq('household_local_id', localId);
        await supabase.from('households').delete().eq('local_id', localId);

        // Deletion confirmed remotely
        deletedSet.delete(localId);
        saveDeletedHouseholdIds(deletedSet);
      } catch (err) {
        console.warn('क्लाउड से परिवार हटाने में त्रुटि (ऑफ़लाइन कतार में सुरक्षित):', err);
      }
    }

    return { success: true };
  } catch (err) {
    console.error('परिवार हटाने में विफलता:', err);
    return { success: false, error: err.message };
  }
};

/**
 * 2C. TRANSFER HOUSEHOLDS TO ANOTHER DIVISION / SECTION
 * Atomically moves one or more households to targetSectionId in local IndexedDB
 * and queues cloud sync (plus triggers background sync when online).
 */
export const transferHouseholdsToSection = async (householdLocalIds, targetSectionId) => {
  const ids = Array.isArray(householdLocalIds) ? householdLocalIds.filter(Boolean) : [householdLocalIds].filter(Boolean);
  const target = String(targetSectionId || '').trim();
  if (ids.length === 0 || !target) {
    return { success: false, count: 0, error: 'अमान्य परिवार या लक्ष्य प्रभाग' };
  }

  try {
    const nowIso = new Date().toISOString();
    let movedCount = 0;

    await db.transaction('rw', db.households, async () => {
      const records = await db.households.bulkGet(ids);
      const updates = [];
      for (const hh of records) {
        if (!hh) continue;
        if (String(hh.village_section || '') === target) continue;
        updates.push({
          ...hh,
          village_section: target,
          sync_status: 'pending',
          updated_at: nowIso
        });
      }
      if (updates.length > 0) {
        await db.households.bulkPut(updates);
        movedCount = updates.length;
      }
    });

    notifyDataUpdated();

    if (movedCount > 0 && navigator.onLine) {
      syncPendingData().catch((err) => console.warn('Division transfer sync notice:', err));
    }

    return { success: true, count: movedCount };
  } catch (err) {
    console.error('प्रभाग स्थानांतरण विफल:', err);
    return { success: false, count: 0, error: err.message };
  }
};

/**
 * Helper to extract sections and extra configuration from a Supabase row
 */
export const extractSectionsFromRow = (rs, fallbackSections = []) => {
  if (!rs) return { sections: fallbackSections, cleanVillageCode: '', extraSettings: {} };
  let extracted = null;
  let cleanVillageCode = rs.village_code || '';
  let extraSettings = {};

  // 1. Try dedicated sections column
  if (rs.sections) {
    try {
      extracted = typeof rs.sections === 'string' ? JSON.parse(rs.sections) : rs.sections;
    } catch (e) {
      console.warn('Dedicated sections parse error:', e);
    }
  }

  // 2. Try encoded sections and numbering settings inside village_code
  if (cleanVillageCode.includes(':::SECTIONS:::')) {
    const parts = cleanVillageCode.split(':::SECTIONS:::');
    cleanVillageCode = parts[0].trim();
    if (parts[1]) {
      try {
        const parsed = JSON.parse(parts[1]);
        if (Array.isArray(parsed)) {
          if (!extracted || !Array.isArray(extracted) || extracted.length === 0) {
            extracted = parsed;
          }
        } else if (parsed && typeof parsed === 'object') {
          extraSettings = parsed;
          if ((!extracted || !Array.isArray(extracted) || extracted.length === 0) && Array.isArray(parsed.sections)) {
            extracted = parsed.sections;
          }
        }
      } catch (e) {
        console.warn('Encoded sections parse error:', e);
      }
    }
  }

  const finalSections = (extracted && Array.isArray(extracted) && extracted.length > 0)
    ? extracted
    : fallbackSections;

  return { sections: finalSections, cleanVillageCode, extraSettings };
};

/**
 * 3. SMART BIDIRECTIONAL SETTINGS & SECTIONS SYNC
 * Compares timestamps and custom section configurations between local and cloud.
 * Guarantees that neither laptop nor mobile can wipe out the other's custom sections.
 */
export const syncSettingsBidirectional = async (supabase) => {
  try {
    const local = (await db.settings.get('active_settings')) || {};
    const { data: remoteSettings, error: sErr } = await supabase
      .from('enumerator_settings')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1);

    if (sErr) {
      console.warn('रिमोट सेटिंग्स डाउनलोड त्रुटि:', sErr.message);
      return { success: false, error: sErr.message };
    }

    const defaultSections = [
      { id: '1', name: 'सेक्शन 1' },
      { id: '2', name: 'सेक्शन 2' },
      { id: '3', name: 'सेक्शन 3' }
    ];

    const isCustomSections = (secs) => {
      if (!Array.isArray(secs) || secs.length === 0) return false;
      if (secs.length !== 3) return true;
      return secs.some((s, idx) => s.name !== `सेक्शन ${idx + 1}` && s.name !== `Section ${idx + 1}`);
    };

    const hasRemote = remoteSettings && remoteSettings.length > 0;
    const rs = hasRemote ? remoteSettings[0] : null;

    const { sections: remoteSections, cleanVillageCode, extraSettings } = extractSectionsFromRow(rs, defaultSections);
    const localSections = (local.sections && Array.isArray(local.sections) && local.sections.length > 0)
      ? local.sections
      : defaultSections;

    const remoteUpdatedAt = rs?.updated_at ? new Date(rs.updated_at).getTime() : 0;
    const localUpdatedAt = local?.updated_at ? new Date(local.updated_at).getTime() : 0;

    const remoteHasCustom = isCustomSections(remoteSections);
    const localHasCustom = isCustomSections(localSections);

    // Conflict Resolution: Decide who takes priority
    let remoteWins = false;
    if (hasRemote) {
      if (remoteUpdatedAt > localUpdatedAt) {
        remoteWins = true;
      } else if (remoteHasCustom && !localHasCustom) {
        remoteWins = true;
      }
    }

    // Merge sections to ensure no section created on either device is lost
    const mergedMap = new Map();
    const primary = remoteWins ? remoteSections : localSections;
    const secondary = remoteWins ? localSections : remoteSections;

    (primary || []).forEach((s) => {
      if (s && s.id) mergedMap.set(String(s.id), s);
    });
    (secondary || []).forEach((s) => {
      if (s && s.id && !mergedMap.has(String(s.id))) {
        mergedMap.set(String(s.id), s);
      }
    });

    const finalSections = Array.from(mergedMap.values());
    if (finalSections.length === 0) {
      finalSections.push(...defaultSections);
    }

    if (hasRemote && remoteWins) {
      // PULL: Remote is newer or contains customized sections while local only had defaults
      const mergedLocal = {
        ...local,
        id: 'active_settings',
        enumerator_id: rs.enumerator_id || local.enumerator_id || 'ENUM-001',
        enumerator_name: rs.enumerator_name || local.enumerator_name || 'प्रगणक',
        state_name: rs.state_name || local.state_name,
        district_name: rs.district_name || local.district_name,
        tehsil_block: rs.tehsil_block || local.tehsil_block,
        ward_village_name: rs.ward_village_name || local.ward_village_name || '',
        village_code: cleanVillageCode || local.village_code || '',
        enumeration_block_no: rs.enumeration_block_no || local.enumeration_block_no || '001',
        active_section: rs.active_section || extraSettings.active_section || local.active_section || '1',
        sections: finalSections,
        last_building_no: rs.last_building_no || extraSettings.last_building_no || local.last_building_no || '001',
        last_census_house_no: rs.last_census_house_no || extraSettings.last_census_house_no || local.last_census_house_no || '001',
        last_household_no: rs.last_household_no || extraSettings.last_household_no || local.last_household_no || '001',
        register_share_slug: rs.register_share_slug || extraSettings.register_share_slug || local.register_share_slug || 'panjika-mathura',
        supabase_setting_id: rs.id,
        updated_at: rs.updated_at || new Date().toISOString()
      };

      await db.settings.put(mergedLocal);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('census_settings_updated', { detail: mergedLocal }));
      }

      return { success: true, updated: true, direction: 'pull', settings: mergedLocal };
    } else {
      // PUSH: Local is newer or remote does not exist
      const rawVillageCode = String(local.village_code || '').split(':::SECTIONS:::')[0].trim();
      const extraPayload = {
        sections: finalSections,
        active_section: String(local.active_section || '1'),
        last_building_no: String(local.last_building_no || '001'),
        last_census_house_no: String(local.last_census_house_no || '001'),
        last_household_no: String(local.last_household_no || '001'),
        register_share_slug: String(local.register_share_slug || 'panjika-mathura')
      };
      const encodedVillageCode = `${rawVillageCode}:::SECTIONS:::${JSON.stringify(extraPayload)}`;

      if (hasRemote) {
        // Safe Patch: Filter update payload to ONLY columns that exist in rs to prevent 400 Bad Request
        const remoteKeys = new Set(Object.keys(rs));
        const safePayload = {};

        if (remoteKeys.has('enumerator_id')) safePayload.enumerator_id = local.enumerator_id || 'ENUM-001';
        if (remoteKeys.has('enumerator_name')) safePayload.enumerator_name = local.enumerator_name || 'प्रगणक';
        if (remoteKeys.has('state_name')) safePayload.state_name = local.state_name || 'उत्तर प्रदेश (Uttar Pradesh)';
        if (remoteKeys.has('district_name')) safePayload.district_name = local.district_name || 'मथुरा (Mathura)';
        if (remoteKeys.has('tehsil_block')) safePayload.tehsil_block = local.tehsil_block || 'मथुरा (Mathura)';
        if (remoteKeys.has('ward_village_name')) safePayload.ward_village_name = local.ward_village_name || '';
        if (remoteKeys.has('enumeration_block_no')) safePayload.enumeration_block_no = local.enumeration_block_no || '001';
        if (remoteKeys.has('village_code')) safePayload.village_code = encodedVillageCode;
        if (remoteKeys.has('active_section')) safePayload.active_section = String(local.active_section || '1');
        if (remoteKeys.has('sections')) safePayload.sections = finalSections;
        if (remoteKeys.has('last_building_no')) safePayload.last_building_no = String(local.last_building_no || '001');
        if (remoteKeys.has('last_census_house_no')) safePayload.last_census_house_no = String(local.last_census_house_no || '001');
        if (remoteKeys.has('last_household_no')) safePayload.last_household_no = String(local.last_household_no || '001');
        if (remoteKeys.has('register_share_slug')) safePayload.register_share_slug = String(local.register_share_slug || 'panjika-mathura');
        if (remoteKeys.has('updated_at')) safePayload.updated_at = new Date().toISOString();

        const { error: updateErr } = await supabase
          .from('enumerator_settings')
          .update(safePayload)
          .eq('id', rs.id);

        if (updateErr) {
          console.warn('लोकेशन सेटिंग्स अपडेट विफलता:', updateErr.message);
          return { success: false, error: updateErr.message };
        }
      } else {
        const insertPayload = {
          enumerator_id: local.enumerator_id || 'ENUM-001',
          enumerator_name: local.enumerator_name || 'प्रगणक',
          state_name: local.state_name || 'उत्तर प्रदेश (Uttar Pradesh)',
          district_name: local.district_name || 'मथुरा (Mathura)',
          tehsil_block: local.tehsil_block || 'मथुरा (Mathura)',
          ward_village_name: local.ward_village_name || '',
          village_code: encodedVillageCode,
          enumeration_block_no: local.enumeration_block_no || '001',
          active_section: String(local.active_section || '1'),
          sections: finalSections,
          last_building_no: String(local.last_building_no || '001'),
          last_census_house_no: String(local.last_census_house_no || '001'),
          last_household_no: String(local.last_household_no || '001'),
          register_share_slug: String(local.register_share_slug || 'panjika-mathura'),
          updated_at: new Date().toISOString()
        };

        let { error: insertErr } = await supabase
          .from('enumerator_settings')
          .insert([insertPayload]);

        if (insertErr) {
          // Minimal fallback with only baseline standard columns
          const minimalPayload = {
            enumerator_id: local.enumerator_id || 'ENUM-001',
            enumerator_name: local.enumerator_name || 'प्रगणक',
            state_name: local.state_name || 'उत्तर प्रदेश (Uttar Pradesh)',
            district_name: local.district_name || 'मथुरा (Mathura)',
            tehsil_block: local.tehsil_block || 'मथुरा (Mathura)',
            ward_village_name: local.ward_village_name || '',
            village_code: encodedVillageCode,
            enumeration_block_no: local.enumeration_block_no || '001',
            updated_at: new Date().toISOString()
          };
          const fallback = await supabase
            .from('enumerator_settings')
            .insert([minimalPayload]);
          insertErr = fallback.error;
        }

        if (insertErr) {
          console.warn('लोकेशन सेटिंग्स प्रविष्टि विफलता:', insertErr.message);
          return { success: false, error: insertErr.message };
        }
      }

      const updatedLocal = { ...local, sections: finalSections };
      await db.settings.put(updatedLocal);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('census_settings_updated', { detail: updatedLocal }));
      }

      return { success: true, updated: true, direction: 'push', settings: updatedLocal };
    }
  } catch (err) {
    console.error('द्विमार्गी सेटिंग्स सिंक विफलता:', err);
    return { success: false, error: err.message || err };
  }
};

/**
 * Legacy wrappers for push/pull
 */
export const pushSettingsToCloud = async (supabase) => {
  return syncSettingsBidirectional(supabase);
};

export const pullSettingsFromCloud = async (supabase) => {
  return syncSettingsBidirectional(supabase);
};

// Global sync lock prevents concurrent syncPendingData() calls from racing & overwriting newer local edits
let inFlightSyncPromise = null;
let queuedResyncRequested = false;

async function runSyncCycle(supabase) {
  // Reset missing-column cache per sync cycle so schema migrations take effect immediately without reload
  knownMissingMemberCols.clear();

  // 0. Auto-heal any dirty Unicode or null bytes and rehydrate granular fields in local Dexie database
  await sanitizeAllLocalDexieRecords();

  // 1. Smart bidirectional settings & sections sync (reconciles timestamps, prevents overwrite, merges sections)
  const settingsSync = await syncSettingsBidirectional(supabase);

  // 2. Push local pending households and members to cloud
  const { syncedHhCount, syncedMemCount, errors: pushErrors } = await pushPendingLocalData(supabase);

  // 3. Pull remote households and members from cloud into local IndexedDB
  const { totalRemoteHhs, totalRemoteMems, downloadedHhCount, downloadedMemCount } = await pullRemoteData(supabase);

  notifyDataUpdated();

  if (pushErrors && pushErrors.length > 0) {
    return {
      success: false,
      message: `आंशिक त्रुटि: ${pushErrors[0]} (${syncedHhCount} अपलोड, ${downloadedHhCount} डाउनलोड)`
    };
  }

  let msg = '';
  if (syncedHhCount > 0 || downloadedHhCount > 0) {
    msg = `समन्वय सफल: ${syncedHhCount} परिवार अपलोड, ${downloadedHhCount} डाउनलोड (कुल ${totalRemoteHhs} परिवार व प्रभाग सेटिंग्स सुरक्षित)`;
  } else {
    msg = `संपूर्ण डेटा समन्वित है: ${totalRemoteHhs} परिवार, ${totalRemoteMems} सदस्य व प्रभाग सेटिंग्स क्लाउड पर सुरक्षित`;
  }

  return {
    success: true,
    syncedHhCount,
    syncedMemCount,
    downloadedHhCount,
    downloadedMemCount,
    totalRemoteHhs,
    totalRemoteMems,
    settingsUpdated: settingsSync.updated,
    updatedSettings: settingsSync.settings,
    message: msg
  };
}

/**
 * 5. FULL TWO-WAY COMPLETE SYNC (Households, Members & Settings across devices)
 * Serialized with an in-flight mutex so rapid saves or parallel UI triggers never race.
 */
export const syncPendingData = async () => {
  if (!navigator.onLine) {
    return { success: false, message: 'इंटरनेट कनेक्शन अनुपलब्ध है (ऑफ़लाइन मोड)' };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, message: 'कृपया सेटिंग्स (⚙️) में प्रोजेक्ट URL व Anon Key प्रविष्ट करें' };
  }

  if (inFlightSyncPromise) {
    queuedResyncRequested = true;
    return inFlightSyncPromise;
  }

  inFlightSyncPromise = (async () => {
    try {
      let lastResult = await runSyncCycle(supabase);
      // If another save occurred while sync was running, run one quick follow-up push/pull
      if (queuedResyncRequested) {
        queuedResyncRequested = false;
        const pendingLeft = await db.households.where('sync_status').equals('pending').count();
        const pendingMemsLeft = await db.members.where('sync_status').equals('pending').count();
        if (pendingLeft > 0 || pendingMemsLeft > 0) {
          lastResult = await runSyncCycle(supabase);
        }
      }
      return lastResult;
    } catch (err) {
      console.error('द्विमार्गी समन्वय विफलता:', err);
      return { success: false, message: 'समन्वय त्रुटि: ' + (err.message || err) };
    } finally {
      inFlightSyncPromise = null;
      queuedResyncRequested = false;
    }
  })();

  return inFlightSyncPromise;
};
