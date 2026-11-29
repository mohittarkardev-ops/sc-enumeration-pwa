import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Check, 
  Copy, 
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  AlertCircle,
  Info,
  Lock,
  Sparkles,
  CheckCircle2,
  Calendar,
  QrCode,
  Zap
} from 'lucide-react';
import AadhaarQRScanner from './AadhaarQRScanner';
import AadhaarDigitInput from './AadhaarDigitInput';
import { 
  sanitizeName, 
  sanitizeNumeric, 
  sanitizeText, 
  sanitizeAlphanumeric, 
  validateMemberRecord,
  validatePassportNumber,
  findDuplicateHouseholdMobile,
  formatDobInput,
  parseAndValidateDob
} from '../utils/validation';
import {
  RELATIONSHIP_CODES,
  NATIONALITY_CODES,
  OUTSIDE_INDIA_COUNTRY_CODES,
  GENDER_CODES,
  MARITAL_STATUS_CODES,
  RELIGION_CODES,
  SOCIAL_CATEGORY_CODES,
  DISABILITY_CODES,
  EDUCATION_STATUS_CODES,
  EDUCATION_LEVEL_CODES,
  EDUCATION_SUBJECT_CODES,
  WORK_LAST_YEAR_CODES,
  ECONOMIC_ACTIVITY_CODES,
  WORKER_CLASS_CODES,
  NON_ECONOMIC_ACTIVITY_CODES,
  COMMUTE_MODE_CODES,
  MIGRATION_REASON_CODES
} from '../constants/censusCodes';
import { 
  INDIAN_STATES, 
  getDistrictsForState, 
  formatBirthplace, 
  rehydrateGranularBirthplaces,
  LOCAL_VILLAGE_SUGGESTIONS 
} from '../constants/indiaLocations';
import { getPotentialFathers, getPotentialMothers, getMemberBirthYear, getMemberMarriageYear } from '../utils/familyTreeResolver';
import { isEnglishText, transliterateEnglishToHindi } from '../utils/hindiTransliteration';
import SearchableSelect from './SearchableSelect';
import { db } from '../db/db';


export default function MemberModal({
  isOpen,
  onClose,
  onSave,
  serialNo,
  existingMember = null,
  headMember = null,
  householdMembers = [],
  settings = null
}) {
  const [activeTab, setActiveTab] = useState(0);
  const [errors, setErrors] = useState({});

  const [activeSettings, setActiveSettings] = useState(settings || null);

  useEffect(() => {
    if (settings) {
      setActiveSettings(settings);
    } else {
      db.settings.get('active_settings').then((st) => {
        if (st) setActiveSettings(st);
      }).catch(() => {});
    }
  }, [settings, isOpen]);

  const currentVillageName = activeSettings?.ward_village_name?.trim() || '';
  const currentDistrictName = activeSettings?.district_name || 'मथुरा (Mathura)';
  const currentStateName = activeSettings?.state_name || 'उत्तर प्रदेश (Uttar Pradesh)';

  const [isAgeLocked, setIsAgeLocked] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedLast4, setScannedLast4] = useState('');
  const [spouseMarriageNotice, setSpouseMarriageNotice] = useState(null);

  const headMobile = headMember?.q36_mobile_number || '';
  const [useHeadMobile, setUseHeadMobile] = useState(serialNo > 1);

  const initialData = {
    local_id: existingMember?.local_id || ('mem_temp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6)),
    serial_no: serialNo,
    q1_name: '',
    q2_relationship: serialNo === 1 ? 1 : 2,
    q3_gender: 1,
    q4a_dob: '',
    q4b_age: '',
    q5_marital_status: 1,
    q6_age_at_marriage: '',
    q7_spouse_serial_no: '',
    q8_nationality: 'भारत',
    q9_religion: 1,
    q9_religion_other: '',
    q10a_sc: 2,
    q10b_st: 2,
    q10a_sc_st: 3,
    q10b_caste_code: '',
    q10c_caste_name: '',
    q11_father_in_hh: false,
    q11_father_serial_no: '',
    q11_father_name: '',
    q11_father_alive: true,
    q11_father_dob: '',
    q11_father_birthplace: '',
    q11_father_birth_state: currentStateName,
    q11_father_birth_district: currentDistrictName,
    q11_father_birth_village: '',
    q11_father_religion: 1,
    q12_mother_in_hh: false,
    q12_mother_serial_no: '',
    q12_mother_name: '',
    q12_mother_alive: true,
    q12_mother_dob: '',
    q12_mother_birthplace: '',
    q12_mother_birth_state: currentStateName,
    q12_mother_birth_district: currentDistrictName,
    q12_mother_birth_village: '',
    q12_mother_religion: 1,
    q13a_disabled: 2,
    q13b_disability_types: [],
    q14a_mother_tongue: 'हिन्दी',
    q14b_other_languages: '',
    q14b_other_lang1: '',
    q14c_other_lang2: '',
    q15a_literacy: 1,
    q15b_digital_literate: 1,
    q16_education_status: 1,
    q17a_highest_education: 10,
    q17b_subject: '',
    q18_work_last_year: 4,
    q19_economic_activity: 1,
    q20_occupation: '',
    q21_industry: '',
    q22_worker_class: 3,
    q23_non_economic_activity: 2,
    q24_seeking_work: 3,
    q25a_travel_distance_km: '',
    q25b_travel_time_min: '',
    q25c_travel_mode: 0,
    q26_birth_place_type: 'here',
    q26_birth_state: currentStateName,
    q26_birth_district: currentDistrictName,
    q26_birth_village: currentVillageName || '',
    q26_birth_place_details: currentVillageName ? formatBirthplace(currentStateName, currentDistrictName, currentVillageName) : '',
    q27_last_residence_type: 'here',
    q27_last_residence_state: currentStateName,
    q27_last_residence_district: currentDistrictName,
    q27_last_residence_village: currentVillageName || '',
    q27_last_residence_details: currentVillageName ? formatBirthplace(currentStateName, currentDistrictName, currentVillageName) : '',
    q27b_rural_urban: 1,
    q28_migration_reason: '',
    q29_residence_duration_years: '',
    q30_permanent_address_same: true,
    q30_permanent_address: '',
    q31_children_ever_born_female: 0,
    q31_children_ever_born_male: 0,
    q32_children_surviving_female: 0,
    q32_children_surviving_male: 0,
    q33_children_born_last_year_female: 0,
    q33_children_born_last_year_male: 0,
    q34a_covid_vaccinated: 1,
    q34b_covid_vaccine_place: `${currentDistrictName}, ${currentStateName}`,
    q35_bank_accounts_count: 1,
    q36_mobile_number: '',
    q37_aadhaar_number: '',
    q38_voter_id_epic: '',
    q39_passport_number: '',
    q40_driving_license: 2
  };

  const [formData, setFormData] = useState(initialData);
  const [marriageYear, setMarriageYear] = useState('');
  const [syncBirthToResidence, setSyncBirthToResidence] = useState(true);
  const [recentVillages, setRecentVillages] = useState(() => {
    try {
      const saved = localStorage.getItem('sc_recent_villages');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const saveRecentVillage = (villageName) => {
    if (!villageName || !villageName.trim() || villageName.length < 2) return;
    const clean = villageName.trim();
    if (clean.includes('इसी गांव')) return;
    setRecentVillages((prev) => {
      const filtered = prev.filter((v) => v.toLowerCase() !== clean.toLowerCase());
      const updated = [clean, ...filtered].slice(0, 8);
      try {
        localStorage.setItem('sc_recent_villages', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Helper to determine birth year from DOB or Age
  const getBirthYear = (data = formData) => {
    if (data.q4a_dob && data.q4a_dob.length === 10) {
      const parts = data.q4a_dob.split('/');
      if (parts.length === 3 && parts[2].length === 4) {
        const y = parseInt(parts[2], 10);
        if (!isNaN(y) && y > 1900 && y <= new Date().getFullYear()) {
          return y;
        }
      }
    }
    const ageNum = data.q4b_age !== '' && data.q4b_age !== undefined ? parseInt(data.q4b_age, 10) : NaN;
    if (!isNaN(ageNum) && ageNum >= 0) {
      return new Date().getFullYear() - ageNum;
    }
    return null;
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(0);
      setErrors({});
      setScannedLast4('');
      if (existingMember) {
        const rehydratedMember = rehydrateGranularBirthplaces(existingMember);
        const merged = { ...initialData, ...rehydratedMember };
        // Determine SC/ST radio state
        merged.q10a_sc = existingMember.q10a_sc || (existingMember.q10a_sc_st === 1 ? 1 : 2);
        merged.q10b_st = existingMember.q10b_st || (existingMember.q10a_sc_st === 2 ? 1 : 2);

        // Rehydrate Q.14(b, c) from q14b_other_languages array/string if individual slots are blank
        if (!merged.q14b_other_lang1 && !merged.q14c_other_lang2 && merged.q14b_other_languages) {
          const langArr = Array.isArray(merged.q14b_other_languages)
            ? merged.q14b_other_languages
            : String(merged.q14b_other_languages).split(/[,|]+/).map((s) => s.trim()).filter(Boolean);
          merged.q14b_other_lang1 = langArr[0] || '';
          merged.q14c_other_lang2 = langArr[1] || '';
        }

        // Auto-refer to active village if local resident ('here')
        if (currentVillageName) {
          if (merged.q26_birth_place_type === 'here' && (!merged.q26_birth_village || merged.q26_birth_village === 'इसी गांव में')) {
            merged.q26_birth_village = currentVillageName;
            merged.q26_birth_state = merged.q26_birth_state || currentStateName;
            merged.q26_birth_district = merged.q26_birth_district || currentDistrictName;
            merged.q26_birth_place_details = formatBirthplace(merged.q26_birth_state, merged.q26_birth_district, currentVillageName);
          }
          if (merged.q27_last_residence_type === 'here' && (!merged.q27_last_residence_village || merged.q27_last_residence_village === 'इसी गांव में')) {
            merged.q27_last_residence_village = currentVillageName;
            merged.q27_last_residence_state = merged.q27_last_residence_state || currentStateName;
            merged.q27_last_residence_district = merged.q27_last_residence_district || currentDistrictName;
            merged.q27_last_residence_details = formatBirthplace(merged.q27_last_residence_state, merged.q27_last_residence_district, currentVillageName);
          }
        }

        // Auto-sync head mobile for non-head members unless explicitly marked custom
        if (serialNo > 1) {
          const isExplicitCustom = Boolean(existingMember.has_custom_mobile && existingMember.q36_mobile_number && existingMember.q36_mobile_number !== headMobile);
          setUseHeadMobile(!isExplicitCustom);
          if (!isExplicitCustom && headMobile) {
            merged.q36_mobile_number = headMobile;
          }
        }

        // Auto-enforce legal document ages (under 18: no voter ID, adult passport, or DL)
        const currentMemberAge = Number(merged.q4b_age) || 0;
        if (currentMemberAge < 18) {
          merged.q38_voter_id_epic = '';
          merged.q39_passport_number = '';
          merged.q40_driving_license = 2;
        }
        
        // Check if full DOB is present and valid to lock age (partial DOB keeps age editable)
        if (merged.q4a_dob && merged.q4a_dob.trim() !== '') {
          const dobRes = parseAndValidateDob(merged.q4a_dob);
          setIsAgeLocked(dobRes.isValid && !dobRes.isPartial && dobRes.calculatedAge !== null);
        } else {
          setIsAgeLocked(false);
        }
        setFormData(merged);
        const bYear = getBirthYear(merged);
        let mYear = '';
        if (merged.q6_age_at_marriage && bYear) {
          mYear = String(bYear + Number(merged.q6_age_at_marriage));
        } else if (merged.marriage_year) {
          mYear = String(merged.marriage_year);
        }

        // 💑 Smart Couple Marriage Year Inheritance
        let spouseInfo = null;
        if (Number(merged.q5_marital_status) === 2) {
          const sNo = Number(merged.serial_no);
          const spouse = householdMembers.find(m => 
            (merged.q7_spouse_serial_no && Number(m.serial_no) === Number(merged.q7_spouse_serial_no)) ||
            (Number(m.q7_spouse_serial_no) === sNo && m.serial_no !== sNo) ||
            (sNo === 1 && Number(m.q2_relationship) === 2) ||
            (Number(merged.q2_relationship) === 2 && (m.serial_no === 1 || Number(m.q2_relationship) === 1))
          );
          if (spouse) {
            const sMYear = getMemberMarriageYear(spouse);
            if (sMYear) {
              spouseInfo = {
                spouseName: spouse.q1_name || `सदस्य #${spouse.serial_no}`,
                spouseSerialNo: spouse.serial_no,
                marriageYear: sMYear
              };
              if (!mYear) {
                mYear = String(sMYear);
                merged.marriage_year = String(sMYear);
                if (bYear && (!merged.q6_age_at_marriage || merged.q6_age_at_marriage === '')) {
                  const calcAge = sMYear - bYear;
                  if (calcAge > 0 && (!merged.q4b_age || calcAge <= Number(merged.q4b_age))) {
                    merged.q6_age_at_marriage = String(calcAge);
                  }
                }
              }
            }
          }
        }
        setMarriageYear(mYear);
        setSpouseMarriageNotice(spouseInfo);
        setFormData(merged);
      } else {
        const newData = { ...initialData, serial_no: serialNo };
        let mYear = '';
        let spouseInfo = null;

        // Smart prefill for Member #2: ONLY if Head is actually married (status 2) and no spouse exists yet
        const headIsMarried = headMember && Number(headMember.q5_marital_status) === 2;
        const spouseAlreadyExists = householdMembers.some(m => Number(m.q2_relationship) === 2);

        if (serialNo === 1) {
          // Mukhiya: parents are outside unless code 12 is in household
          newData.q2_relationship = 1;
          const parentFather = householdMembers.find(m => Number(m.q2_relationship) === 12 && Number(m.q3_gender) === 1);
          const parentMother = householdMembers.find(m => Number(m.q2_relationship) === 12 && Number(m.q3_gender) === 2);
          newData.q11_father_in_hh = !!parentFather;
          newData.q11_father_serial_no = parentFather ? parentFather.serial_no : null;
          newData.q12_mother_in_hh = !!parentMother;
          newData.q12_mother_serial_no = parentMother ? parentMother.serial_no : null;
        } else if (serialNo === 2 && headIsMarried && !spouseAlreadyExists) {
          newData.q2_relationship = 2; // पति या पत्नी
          newData.q3_gender = headMember.q3_gender === 1 ? 2 : 1; // विपरीत लिंग
          newData.q5_marital_status = 2; // विवाहित
          newData.q7_spouse_serial_no = '1'; // मुखिया से स्वतः लिंक
          newData.q11_father_in_hh = false;
          newData.q11_father_serial_no = null;
          newData.q12_mother_in_hh = false;
          newData.q12_mother_serial_no = null;

          // 💑 Auto-inherit marriage year from Mukhiya!
          const headMYear = getMemberMarriageYear(headMember);
          if (headMYear) {
            mYear = String(headMYear);
            newData.marriage_year = String(headMYear);
            spouseInfo = {
              spouseName: headMember.q1_name || 'मुखिया',
              spouseSerialNo: headMember.serial_no,
              marriageYear: headMYear
            };
          }
        } else if (serialNo > 1) {
          newData.q2_relationship = 3; // बेटा/बेटी
          newData.q3_gender = 1;
          newData.q5_marital_status = 1; // अविवाहित
          newData.q7_spouse_serial_no = '';
          // 👨‍👩‍👧‍👦 Auto-link parents for child of Mukhiya (03)
          if (headMember) {
            const isHeadMale = Number(headMember.q3_gender) === 1;
            const spouse = householdMembers.find(m => Number(m.q2_relationship) === 2);
            if (isHeadMale) {
              newData.q11_father_in_hh = true;
              newData.q11_father_serial_no = headMember.serial_no;
              if (spouse) {
                newData.q12_mother_in_hh = true;
                newData.q12_mother_serial_no = spouse.serial_no;
              }
            } else {
              newData.q12_mother_in_hh = true;
              newData.q12_mother_serial_no = headMember.serial_no;
              if (spouse) {
                newData.q11_father_in_hh = true;
                newData.q11_father_serial_no = spouse.serial_no;
              }
            }
          }
        }
        if (serialNo > 1 && headMember) {
          newData.q9_religion = headMember.q9_religion || 1;
          newData.q9_religion_other = headMember.q9_religion_other || '';
          newData.q10a_sc_st = headMember.q10a_sc_st || 3;
          newData.q10a_sc = headMember.q10a_sc || (headMember.q10a_sc_st === 1 ? 1 : 2);
          newData.q10b_st = headMember.q10b_st || (headMember.q10a_sc_st === 2 ? 1 : 2);
          newData.q10b_caste_code = headMember.q10b_caste_code || '';
          newData.q10c_caste_name = headMember.q10c_caste_name || '';
          newData.q14a_mother_tongue = headMember.q14a_mother_tongue || 'हिन्दी';
          newData.q30_permanent_address_same = true;
          newData.q30_permanent_address = headMember.q30_permanent_address || '';
        }
        if (currentVillageName) {
          newData.q26_birth_village = currentVillageName;
          newData.q26_birth_state = currentStateName;
          newData.q26_birth_district = currentDistrictName;
          newData.q26_birth_place_details = formatBirthplace(currentStateName, currentDistrictName, currentVillageName);
          newData.q27_last_residence_village = currentVillageName;
          newData.q27_last_residence_state = currentStateName;
          newData.q27_last_residence_district = currentDistrictName;
          newData.q27_last_residence_details = formatBirthplace(currentStateName, currentDistrictName, currentVillageName);
        }
        if (serialNo > 1) {
          setUseHeadMobile(true);
          if (headMobile) {
            newData.q36_mobile_number = headMobile;
          }
        }
        setMarriageYear(mYear);
        setSpouseMarriageNotice(spouseInfo);
        setIsAgeLocked(false);
        setFormData(newData);
      }
    }
  }, [isOpen, serialNo, existingMember, headMember, householdMembers, currentVillageName, currentDistrictName, currentStateName, headMobile]);

  const potentialFathers = useMemo(
    () => (isOpen ? getPotentialFathers(formData, householdMembers) : []),
    [isOpen, formData.serial_no, formData.q2_relationship, formData.q4b_age, householdMembers]
  );
  const potentialMothers = useMemo(
    () => (isOpen ? getPotentialMothers(formData, householdMembers) : []),
    [isOpen, formData.serial_no, formData.q2_relationship, formData.q4b_age, householdMembers]
  );
  const potentialSpouses = useMemo(
    () => (isOpen ? householdMembers.filter(m => m.serial_no !== formData.serial_no) : []),
    [isOpen, householdMembers, formData.serial_no]
  );

  if (!isOpen) return null;

  const age = Number(formData.q4b_age) || 0;
  const isFemale = Number(formData.q3_gender) === 2;
  const isMarriedOrEver = Number(formData.q5_marital_status) >= 2;
  const isBahu = Number(formData.q2_relationship) === 4;
  const isWife = Number(formData.q2_relationship) === 2 && isFemale;
  const isMarriedFemale = isFemale && isMarriedOrEver;
  const ageAtMarriage = Number(formData.q6_age_at_marriage) || 0;

  // Dynamic Residence Duration Calculator from Marriage (शादी से अब तक के पूर्ण वर्ष)
  const getCalculatedResidenceDuration = (data = formData, mYear = marriageYear) => {
    const curYear = new Date().getFullYear();
    // 1. यदि विवाह वर्ष उपलब्ध है
    if (mYear && String(mYear).length === 4) {
      const parsedYear = parseInt(mYear, 10);
      if (!isNaN(parsedYear) && parsedYear <= curYear && parsedYear >= 1920) {
        return Math.max(0, curYear - parsedYear);
      }
    }
    // 2. यदि वर्तमान आयु एवं विवाह के समय आयु उपलब्ध है
    const currentAge = Number(data.q4b_age);
    const mAge = Number(data.q6_age_at_marriage);
    if (!isNaN(currentAge) && !isNaN(mAge) && currentAge >= mAge && currentAge > 0 && mAge > 0) {
      return Math.max(0, currentAge - mAge);
    }
    return null;
  };

  const calcDuration = getCalculatedResidenceDuration(formData, marriageYear);
  const durationSinceMarriage = calcDuration !== null ? calcDuration : '';

  // Smart Sync & Copy Birthplace to Last Residence Helper
  const handleCopyBirthplaceToLastResidence = () => {
    const vName = formData.q26_birth_village || '';
    const st = formData.q26_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)';
    const dist = formData.q26_birth_district || 'मथुरा (Mathura)';
    const details = formatBirthplace(st, dist, vName);
    
    const computedDuration = calcDuration !== null ? String(calcDuration) : formData.q29_residence_duration_years;

    setFormData((prev) => ({
      ...prev,
      q27_last_residence_type: prev.q27_last_residence_type === 'here' ? 'rural' : prev.q27_last_residence_type,
      q27_last_residence_state: st,
      q27_last_residence_district: dist,
      q27_last_residence_village: vName,
      q27_last_residence_details: details,
      q27b_rural_urban: prev.q27b_rural_urban || 1,
      q28_migration_reason: prev.q28_migration_reason || ((isBahu || isMarriedFemale) ? 4 : 6),
      q29_residence_duration_years: computedDuration || prev.q29_residence_duration_years || ''
    }));

    if (vName) saveRecentVillage(vName);
  };

  const handleBirthVillageChange = (vName) => {
    const st = formData.q26_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)';
    const dist = formData.q26_birth_district || 'मथुरा (Mathura)';
    const details = formatBirthplace(st, dist, vName);

    setFormData((prev) => {
      const next = {
        ...prev,
        q26_birth_village: vName,
        q26_birth_place_details: details
      };
      if (syncBirthToResidence || isBahu) {
        next.q27_last_residence_type = prev.q27_last_residence_type === 'here' ? 'rural' : prev.q27_last_residence_type;
        next.q27_last_residence_state = st;
        next.q27_last_residence_district = dist;
        next.q27_last_residence_village = vName;
        next.q27_last_residence_details = details;
        next.q27b_rural_urban = prev.q27b_rural_urban || 1;
        if (isBahu || isMarriedFemale) {
          if (!next.q28_migration_reason) next.q28_migration_reason = 4; // विवाह
          const computedDur = getCalculatedResidenceDuration(next, marriageYear);
          if (computedDur !== null) {
            next.q29_residence_duration_years = String(computedDur);
          }
        }
      }
      return next;
    });
  };

  // 1-Tap Copy Father's Birthplace (Q.11) to Member's Birthplace (Q.26) & Last Residence (Q.27)
  const handleApplyFatherBirthplaceToQ26 = () => {
    const fVillage = formData.q11_father_birth_village || '';
    const fDistrict = formData.q11_father_birth_district || formData.q26_birth_district || 'मथुरा (Mathura)';
    const fState = formData.q11_father_birth_state || formData.q26_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)';
    const details = formatBirthplace(fState, fDistrict, fVillage);

    setFormData((prev) => {
      const next = {
        ...prev,
        q26_birth_place_type: 'india',
        q26_birth_state: fState,
        q26_birth_district: fDistrict,
        q26_birth_village: fVillage,
        q26_birth_place_details: details
      };

      if (syncBirthToResidence || isBahu) {
        next.q27_last_residence_type = prev.q27_last_residence_type === 'here' ? 'rural' : prev.q27_last_residence_type;
        next.q27_last_residence_state = fState;
        next.q27_last_residence_district = fDistrict;
        next.q27_last_residence_village = fVillage;
        next.q27_last_residence_details = details;
        next.q27b_rural_urban = prev.q27b_rural_urban || 1;
        if (isBahu || isMarriedFemale) {
          if (!next.q28_migration_reason) next.q28_migration_reason = 4; // विवाह
          const computedDur = getCalculatedResidenceDuration(next, marriageYear);
          if (computedDur !== null) {
            next.q29_residence_duration_years = String(computedDur);
          }
        }
      }
      return next;
    });

    if (fVillage) saveRecentVillage(fVillage);
  };

  const handleApplyFatherBirthplaceToQ27 = () => {
    const fVillage = formData.q11_father_birth_village || '';
    const fDistrict = formData.q11_father_birth_district || formData.q27_last_residence_district || 'मथुरा (Mathura)';
    const fState = formData.q11_father_birth_state || formData.q27_last_residence_state || 'उत्तर प्रदेश (Uttar Pradesh)';
    const details = formatBirthplace(fState, fDistrict, fVillage);

    setFormData((prev) => {
      const next = {
        ...prev,
        q27_last_residence_type: prev.q27_last_residence_type === 'here' ? 'rural' : prev.q27_last_residence_type,
        q27_last_residence_state: fState,
        q27_last_residence_district: fDistrict,
        q27_last_residence_village: fVillage,
        q27_last_residence_details: details,
        q27b_rural_urban: prev.q27b_rural_urban || 1
      };
      if (isBahu || isMarriedFemale) {
        if (!next.q28_migration_reason) next.q28_migration_reason = 4;
        const computedDur = getCalculatedResidenceDuration(next, marriageYear);
        if (computedDur !== null) {
          next.q29_residence_duration_years = String(computedDur);
        }
      }
      return next;
    });

    if (fVillage) saveRecentVillage(fVillage);
  };

  // Helper: Outside India Country Selector (shared by Q.11, Q.12, Q.26, Q.27, Q.30, Q.34)
  const renderCountrySelector = (curCountry, onSelectCountry) => {
    const isCustom = Boolean(curCountry && !OUTSIDE_INDIA_COUNTRY_CODES.includes(curCountry));
    const selectVal = isCustom
      ? 'कोई अन्य देश (कृपया निर्दिष्ट करें)'
      : (curCountry || 'नेपाल');
    return (
      <div className="space-y-2">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-0.5">देश चुनें (Country)</label>
          <SearchableSelect
            options={OUTSIDE_INDIA_COUNTRY_CODES}
            value={selectVal}
            onChange={(val) => {
              if (val === 'कोई अन्य देश (कृपया निर्दिष्ट करें)') {
                onSelectCountry('');
              } else {
                onSelectCountry(val);
              }
            }}
            placeholder="-- देश चुनें --"
            searchPlaceholder="देश खोजें (Nepal, USA, UK...)..."
          />
        </div>
        {(selectVal === 'कोई अन्य देश (कृपया निर्दिष्ट करें)' || isCustom || curCountry === '') && (
          <input
            type="text"
            value={isCustom ? curCountry : ''}
            onChange={(e) => onSelectCountry(sanitizeText(e.target.value))}
            placeholder="अन्य देश का नाम निर्दिष्ट करें"
            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-medium"
          />
        )}
      </div>
    );
  };

  // Census Classification Flags (Strict Flowchart Compliance)
  const workCategory = Number(formData.q18_work_last_year); // 1 = Main, 2 = Marginal (3-6m), 3 = Marginal (<3m), 4 = Non-worker
  const isMainWorker = workCategory === 1;
  const isMarginalWorker = workCategory === 2 || workCategory === 3;
  const isWorker = isMainWorker || isMarginalWorker; // Codes 1, 2, 3
  const isNonWorker = workCategory === 4; // Code 4
  const requiresNonEconomicActivity = workCategory >= 2; // Codes 2, 3, 4 must answer Q.23 and Q.24
  const economicActivity = Number(formData.q19_economic_activity);
  const isNonAgriEconomicActivity = isWorker && economicActivity >= 3; // Codes 3-8 answer Q.20, Q.21, Q.22
  const isOtherWorker = isWorker && economicActivity >= 4; // केवल अन्य कर्मी (कोड 4-8) के लिए प्र. 25 सक्रिय

  const isClass11Plus = Number(formData.q17a_highest_education) >= 11;
  const birthYear = getBirthYear(formData);

  const handleMarriageYearChange = (val) => {
    const clean = sanitizeNumeric(val).slice(0, 4);
    setMarriageYear(clean);

    if (clean.length === 4) {
      const mYear = parseInt(clean, 10);
      const bYear = birthYear;
      if (bYear && !isNaN(mYear)) {
        const calculatedAgeAtMarriage = mYear - bYear;
        if (calculatedAgeAtMarriage >= 0) {
          const curYear = new Date().getFullYear();
          const autoDuration = Math.max(0, curYear - mYear);
          setFormData((prev) => {
            const next = {
              ...prev,
              q6_age_at_marriage: String(calculatedAgeAtMarriage)
            };
            if (Number(prev.q28_migration_reason) === 4 || isBahu || (isMarriedFemale && prev.q27_last_residence_type !== 'here')) {
              next.q28_migration_reason = 4;
              next.q29_residence_duration_years = String(autoDuration);
            }
            return next;
          });
          if (errors.q6_age_at_marriage) {
            setErrors((prev) => ({ ...prev, q6_age_at_marriage: undefined }));
          }
        }
      }
    }
  };

  const handleAgeAtMarriageChange = (val) => {
    const clean = sanitizeNumeric(val).slice(0, 3);
    const mAgeNum = clean !== '' ? parseInt(clean, 10) : NaN;
    setFormData((prev) => {
      const next = { ...prev, q6_age_at_marriage: clean };
      const curAge = Number(prev.q4b_age);
      if (!isNaN(curAge) && !isNaN(mAgeNum) && curAge >= mAgeNum) {
        if (Number(prev.q28_migration_reason) === 4 || isBahu || (isMarriedFemale && prev.q27_last_residence_type !== 'here')) {
          next.q28_migration_reason = 4;
          next.q29_residence_duration_years = String(curAge - mAgeNum);
        }
      }
      return next;
    });
    if (errors.q6_age_at_marriage) {
      setErrors((prev) => ({ ...prev, q6_age_at_marriage: undefined }));
    }
    const bYear = birthYear;
    if (clean !== '' && bYear && !isNaN(mAgeNum) && mAgeNum >= 0) {
      setMarriageYear(String(bYear + mAgeNum));
    } else if (clean === '') {
      setMarriageYear('');
    }
  };

  const handleNameChange = (val) => {
    const clean = sanitizeName(val);
    setFormData((prev) => ({ ...prev, q1_name: clean }));
    if (errors.q1_name) setErrors((prev) => ({ ...prev, q1_name: undefined }));
  };

  const handleRelationshipChange = (code) => {
    const relCode = Number(code);
    setFormData((prev) => {
      const updated = { ...prev, q2_relationship: relCode };
      // 1. Spouse of Head (02)
      if (relCode === 2 && prev.serial_no > 1) {
        updated.q5_marital_status = 2; // विवाहित
        updated.q7_spouse_serial_no = '1'; // मुखिया
        if (headMember) {
          updated.q3_gender = headMember.q3_gender === 1 ? 2 : 1;
        }
      }
      // 2. Daughter-in-law (04 बहू)
      else if (relCode === 4) {
        updated.q3_gender = 2; // महिला
        updated.q5_marital_status = 2; // विवाहित
        updated.q11_father_in_hh = false; // मायके में
        updated.q12_mother_in_hh = false;
        updated.q26_birth_place_type = 'india'; // मायका (अन्य गांव)
        updated.q27_last_residence_type = 'rural';
        updated.q28_migration_reason = 4; // विवाह
        setSyncBirthToResidence(true);
        const marriedSon = householdMembers.find(
          (m) => Number(m.q2_relationship) === 3 && Number(m.q3_gender) === 1 && Number(m.q5_marital_status) === 2
        ) || householdMembers.find(
          (m) => Number(m.q2_relationship) === 3 && Number(m.q3_gender) === 1
        );
        if (marriedSon) {
          updated.q7_spouse_serial_no = String(marriedSon.serial_no);
          if (marriedSon.marriage_year) {
            setMarriageYear(String(marriedSon.marriage_year));
            updated.marriage_year = marriedSon.marriage_year;
            const curY = new Date().getFullYear();
            const pY = parseInt(marriedSon.marriage_year, 10);
            if (!isNaN(pY) && pY <= curY) {
              updated.q29_residence_duration_years = String(Math.max(0, curY - pY));
            }
          }
        }
      }
      // 3. Child of Head (03 बेटा/बेटी)
      else if (relCode === 3 && headMember) {
        const isHeadMale = Number(headMember.q3_gender) === 1;
        const spouse = householdMembers.find((m) => Number(m.q2_relationship) === 2);
        if (isHeadMale) {
          updated.q11_father_in_hh = true;
          updated.q11_father_serial_no = headMember.serial_no;
          if (spouse) {
            updated.q12_mother_in_hh = true;
            updated.q12_mother_serial_no = spouse.serial_no;
          }
        } else {
          updated.q12_mother_in_hh = true;
          updated.q12_mother_serial_no = headMember.serial_no;
          if (spouse) {
            updated.q11_father_in_hh = true;
            updated.q11_father_serial_no = spouse.serial_no;
          }
        }
        if (Number(updated.q5_marital_status) <= 1) {
          updated.q26_birth_place_type = 'here';
          updated.q27_last_residence_type = 'here';
        }
      }
      // 4. Grandchild of Head (06 पोता/पोती)
      else if (relCode === 6) {
        const son = householdMembers.find((m) => Number(m.q2_relationship) === 3 && Number(m.q3_gender) === 1);
        const bahu = householdMembers.find((m) => Number(m.q2_relationship) === 4);
        if (son) {
          updated.q11_father_in_hh = true;
          updated.q11_father_serial_no = son.serial_no;
        }
        if (bahu) {
          updated.q12_mother_in_hh = true;
          updated.q12_mother_serial_no = bahu.serial_no;
        }
      }
      return updated;
    });
    if (errors.q2_relationship) setErrors((prev) => ({ ...prev, q2_relationship: undefined }));
  };

  const handleAgeChange = (val) => {
    if (isAgeLocked) return; // Prevent manual change when calculated from valid DOB
    const clean = sanitizeNumeric(val);
    const num = clean === '' ? '' : Math.min(125, parseInt(clean, 10));
    setFormData((prev) => {
      const next = { ...prev, q4b_age: num };
      if (typeof num === 'number' && num < 18) {
        next.q38_voter_id_epic = '';
        next.q39_passport_number = '';
        next.q40_driving_license = 2;
      }
      if (typeof num === 'number' && num < 10) {
        next.q5_marital_status = 1; // 1 - अविवाहित
        next.q6_age_at_marriage = '';
        next.q7_spouse_serial_no = '';
      } else if (marriageYear && marriageYear.length === 4 && typeof num === 'number') {
        const bYear = new Date().getFullYear() - num;
        const calcAge = parseInt(marriageYear, 10) - bYear;
        if (calcAge >= 0) {
          next.q6_age_at_marriage = String(calcAge);
          if (Number(next.q28_migration_reason) === 4 || isBahu || (isMarriedFemale && next.q27_last_residence_type !== 'here')) {
            next.q28_migration_reason = 4;
            next.q29_residence_duration_years = String(Math.max(0, num - calcAge));
          }
        }
      } else if (typeof num === 'number' && Number(next.q6_age_at_marriage) > 0 && num >= Number(next.q6_age_at_marriage)) {
        if (Number(next.q28_migration_reason) === 4 || isBahu || (isMarriedFemale && next.q27_last_residence_type !== 'here')) {
          next.q28_migration_reason = 4;
          next.q29_residence_duration_years = String(num - Number(next.q6_age_at_marriage));
        }
      }
      return next;
    });
    if (errors.q4b_age) setErrors((prev) => ({ ...prev, q4b_age: undefined }));
  };

  // Fast Numeric Keypad DOB input handler with auto-formatting DD/MM/YYYY, partial DOB support, and Age sync
  const handleNumericDobInput = (rawVal) => {
    const formatted = formatDobInput(rawVal);

    if (formatted.length === 10) {
      const res = parseAndValidateDob(formatted);
      if (res.isValid && res.calculatedAge !== null) {
        setFormData((prev) => {
          const next = {
            ...prev,
            q4a_dob: res.formattedDob,
            q4b_age: (!res.isPartial || prev.q4b_age === '' || prev.q4b_age === undefined) ? res.calculatedAge : prev.q4b_age
          };
          const effAge = Number(next.q4b_age);
          if (!isNaN(effAge) && effAge < 18) {
            next.q38_voter_id_epic = '';
            next.q39_passport_number = '';
            next.q40_driving_license = 2;
          }
          if (!isNaN(effAge) && effAge < 10) {
            next.q5_marital_status = 1; // 1 - अविवाहित
            next.q6_age_at_marriage = '';
            next.q7_spouse_serial_no = '';
          } else if (marriageYear && marriageYear.length === 4) {
            const bYear = parseInt(res.formattedDob.split('/')[2], 10);
            if (bYear) {
              const calcAge = parseInt(marriageYear, 10) - bYear;
              if (calcAge >= 0) {
                next.q6_age_at_marriage = String(calcAge);
              }
            }
          }
          return next;
        });
        setIsAgeLocked(!res.isPartial);
        if (errors.q4a_dob || errors.q4b_age) {
          setErrors((prev) => ({ ...prev, q4a_dob: undefined, q4b_age: undefined }));
        }
      } else {
        setFormData((prev) => ({ ...prev, q4a_dob: formatted }));
        setErrors((prev) => ({ ...prev, q4a_dob: res.message }));
        setIsAgeLocked(false);
      }
    } else if (formatted.trim() === '') {
      // DOB erased: Unlock age for direct manual entry
      setFormData((prev) => ({ ...prev, q4a_dob: '' }));
      setIsAgeLocked(false);
      if (errors.q4a_dob) setErrors((prev) => ({ ...prev, q4a_dob: undefined }));
    } else {
      setFormData((prev) => ({ ...prev, q4a_dob: formatted }));
      if (errors.q4a_dob) setErrors((prev) => ({ ...prev, q4a_dob: undefined }));
      setIsAgeLocked(false);
    }
  };

  // Aadhaar QR scan result handler
  const handleScanSuccess = (parsed) => {
    if (!parsed) return;
    setFormData((prev) => {
      const updated = { ...prev };
      if (parsed.name) {
        updated.q1_name = isEnglishText(parsed.name) ? transliterateEnglishToHindi(parsed.name) : parsed.name;
      }
      if (parsed.gender) updated.q3_gender = parsed.gender;
      if (parsed.dob) {
        updated.q4a_dob = parsed.dob;
        if (parsed.age !== null && parsed.age !== undefined) {
          updated.q4b_age = parsed.age;
          setIsAgeLocked(true);
        }
      } else if (parsed.age !== null && parsed.age !== undefined) {
        updated.q4b_age = parsed.age;
      }
      if (parsed.aadhaarNumber && parsed.aadhaarNumber.length === 12 && !parsed.aadhaarNumber.includes('X')) {
        updated.q37_aadhaar_number = parsed.aadhaarNumber;
      }
      if (parsed.address) {
        updated.q30_permanent_address = parsed.address;
        updated.q30_permanent_address_same = false;
      }
      return updated;
    });
    if (parsed.last4) {
      setScannedLast4(parsed.last4);
    }
    setErrors((prev) => ({
      ...prev,
      q1_name: undefined,
      q4b_age: undefined,
      q3_gender: undefined
    }));
  };

  const handleMobileChange = (val) => {
    const clean = sanitizeNumeric(val).slice(0, 10);
    setFormData((prev) => ({ ...prev, q36_mobile_number: clean }));
    if (errors.q36_mobile_number) setErrors((prev) => ({ ...prev, q36_mobile_number: undefined }));
  };

  const handleAadhaarChange = (val) => {
    if (val.trim() === 'नहीं' || val.trim() === 'उपलब्ध नहीं') {
      setFormData((prev) => ({ ...prev, q37_aadhaar_number: val }));
      return;
    }
    const clean = sanitizeNumeric(val).slice(0, 12);
    setFormData((prev) => ({ ...prev, q37_aadhaar_number: clean }));
    if (errors.q37_aadhaar_number) setErrors((prev) => ({ ...prev, q37_aadhaar_number: undefined }));
  };

  const handleVoterIdChange = (val) => {
    const clean = sanitizeAlphanumeric(val).slice(0, 20);
    setFormData((prev) => ({ ...prev, q38_voter_id_epic: clean }));
    if (errors.q38_voter_id_epic) setErrors((prev) => ({ ...prev, q38_voter_id_epic: undefined }));
  };

  const handlePassportChange = (val) => {
    const clean = sanitizeAlphanumeric(val).toUpperCase().slice(0, 8);
    setFormData((prev) => ({ ...prev, q39_passport_number: clean }));
    if (errors.q39_passport_number) setErrors((prev) => ({ ...prev, q39_passport_number: undefined }));
  };

  const handleDisabilityTypeToggle = (code) => {
    const current = formData.q13b_disability_types || [];
    const index = current.indexOf(code);
    if (index !== -1) {
      // Remove it
      setFormData((prev) => ({
        ...prev,
        q13b_disability_types: current.filter((c) => c !== code)
      }));
    } else {
      if (current.length >= 3) {
        alert('आधिकारिक नियमावली अनुसार अधिकतम 3 दिव्यांगता प्रकार चुने जा सकते हैं! क्रम बदलने हेतु ◀ / ▶ या ▲ / ▼ तीरों का उपयोग करें।');
        return;
      }
      setFormData((prev) => ({
        ...prev,
        q13b_disability_types: [...current, code]
      }));
    }
  };

  const moveDisabilitySeverity = (index, direction) => {
    const current = [...(formData.q13b_disability_types || [])];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= current.length) return;
    const temp = current[index];
    current[index] = current[targetIndex];
    current[targetIndex] = temp;
    setFormData((prev) => ({
      ...prev,
      q13b_disability_types: current
    }));
  };

  const handleCopyFromHead = () => {
    if (!headMember) return;
    setFormData((prev) => ({
      ...prev,
      q9_religion: headMember.q9_religion || 1,
      q9_religion_other: headMember.q9_religion_other || '',
      q10a_sc_st: headMember.q10a_sc_st || 3,
      q10b_caste_code: headMember.q10b_caste_code || '',
      q10c_caste_name: headMember.q10c_caste_name || '',
      q14a_mother_tongue: headMember.q14a_mother_tongue || 'हिन्दी',
      q30_permanent_address_same: true,
      q30_permanent_address: headMember.q30_permanent_address || ''
    }));
  };

  const handleSaveMember = (e) => {
    e.preventDefault();

    const validation = validateMemberRecord(formData, householdMembers, formData.serial_no === 1 ? 0 : 1);
    if (!validation.isValid) {
      setErrors(validation.errors);

      if (validation.errors.q1_name || validation.errors.q2_relationship || validation.errors.q3_gender || validation.errors.q4b_age || validation.errors.q6_age_at_marriage) {
        setActiveTab(0);
      } else if (validation.errors.q10a_sc_st || validation.errors.q11_father_serial_no || validation.errors.q12_mother_serial_no || validation.errors.q13b_disability_types) {
        setActiveTab(1);
      } else if (validation.errors.q24_seeking_work || validation.errors.q25_travel) {
        setActiveTab(3);
      } else if (validation.errors.q31_children_ever_born || validation.errors.q32_children_surviving || validation.errors.q33_children_born_last_year) {
        setActiveTab(tabs.findIndex(t => t.id === 'fertility'));
      } else if (validation.errors.q35_bank_accounts_count || validation.errors.q36_mobile_number || validation.errors.q37_aadhaar_number || validation.errors.q38_voter_id_epic || validation.errors.q39_passport_number) {
        setActiveTab(tabs.length - 1);
      }
      return;
    }

    // Clean up fields based on Census Classification Flowchart before saving
    const cleaned = { ...formData };
    const wCat = Number(cleaned.q18_work_last_year);

    if (wCat === 4) {
      // Non-worker (कोड 4): केवल प्र. 23 व 24 लागू हैं, कार्य सम्बन्धी प्रश्न साफ करें
      cleaned.q19_economic_activity = null;
      cleaned.q20_occupation = '';
      cleaned.q21_industry = '';
      cleaned.q22_worker_class = null;
      cleaned.q25a_travel_distance_km = null;
      cleaned.q25b_travel_time_min = null;
      cleaned.q25c_travel_mode = null;
    } else {
      // Worker (कोड 1, 2, 3)
      if (Number(cleaned.q19_economic_activity) < 3) {
        // कृषक (1) या कृषि श्रमिक (2): प्र. 20, 21, 22 लागू नहीं
        cleaned.q20_occupation = '';
        cleaned.q21_industry = '';
        cleaned.q22_worker_class = null;
      }
      if (Number(cleaned.q19_economic_activity) < 4) {
        // काश्तकार (1), खेतिहर मजदूर (2) और पारिवारिक उद्योग कर्मी (3) हेतु प्र. 25 लागू नहीं
        cleaned.q25a_travel_distance_km = null;
        cleaned.q25b_travel_time_min = null;
        cleaned.q25c_travel_mode = null;
      }
      if (wCat === 1) {
        // दीर्घकालिक कर्मी (कोड 1): प्र. 23 व 24 लागू नहीं
        cleaned.q23_non_economic_activity = null;
        cleaned.q24_seeking_work = null;
      }
    }

    cleaned.marriage_year = marriageYear || cleaned.marriage_year;
    if (isEnglishText(cleaned.q1_name)) {
      cleaned.q1_name = transliterateEnglishToHindi(cleaned.q1_name);
    }

    // Keep SC/ST combined code consistent
    cleaned.q10a_sc_st = cleaned.q10a_sc === 1 ? 1 : (cleaned.q10b_st === 1 ? 2 : 3);

    // Official rule: Q.33 (last 1 year birth) applies ONLY to currently married women (status === 2)
    if (Number(cleaned.q3_gender) !== 2 || Number(cleaned.q5_marital_status) !== 2) {
      cleaned.q33_children_born_last_year_female = 0;
      cleaned.q33_children_born_last_year_male = 0;
    }

    // Sync Q.14(b, c) individual inputs into q14b_other_languages array so RegisterBookView, Excel, and Supabase all receive them
    const otherLangList = [cleaned.q14b_other_lang1, cleaned.q14c_other_lang2]
      .map((s) => (s || '').trim())
      .filter(Boolean);
    if (otherLangList.length > 0) {
      cleaned.q14b_other_languages = otherLangList;
    } else if (Array.isArray(cleaned.q14b_other_languages)) {
      cleaned.q14b_other_languages = [];
    }

    // Ensure parent birthplaces are populated when outside household
    if (!cleaned.q11_father_in_hh && (cleaned.q11_father_birth_village || cleaned.q11_father_name)) {
      if (cleaned.q11_father_birth_village === 'इसी गांव में' && currentVillageName) {
        cleaned.q11_father_birth_village = currentVillageName;
      }
      cleaned.q11_father_birthplace =
        cleaned.q11_father_birthplace ||
        formatBirthplace(
          cleaned.q11_father_birth_state || currentStateName,
          cleaned.q11_father_birth_district || currentDistrictName,
          cleaned.q11_father_birth_village || ''
        );
    }
    if (!cleaned.q12_mother_in_hh && (cleaned.q12_mother_birth_village || cleaned.q12_mother_name)) {
      if (cleaned.q12_mother_birth_village === 'इसी गांव में' && currentVillageName) {
        cleaned.q12_mother_birth_village = currentVillageName;
      }
      cleaned.q12_mother_birthplace =
        cleaned.q12_mother_birthplace ||
        formatBirthplace(
          cleaned.q12_mother_birth_state || currentStateName,
          cleaned.q12_mother_birth_district || currentDistrictName,
          cleaned.q12_mother_birth_village || ''
        );
    }

    // Ensure Q.26 birthplace details string is always built
    if (cleaned.q26_birth_place_type && cleaned.q26_birth_place_type !== 'here') {
      cleaned.q26_birth_place_details = formatBirthplace(
        cleaned.q26_birth_state || currentStateName,
        cleaned.q26_birth_district || currentDistrictName,
        cleaned.q26_birth_village || ''
      );
    } else {
      const vHere = currentVillageName || cleaned.q26_birth_village || 'इसी गांव में';
      cleaned.q26_birth_place_type = 'here';
      cleaned.q26_birth_village = vHere;
      cleaned.q26_birth_state = cleaned.q26_birth_state || currentStateName;
      cleaned.q26_birth_district = cleaned.q26_birth_district || currentDistrictName;
      cleaned.q26_birth_place_details = formatBirthplace(cleaned.q26_birth_state, cleaned.q26_birth_district, vHere);
    }

    // Ensure Q.27 last residence details string and UI-defaulted Q.28 / Q.29 values are saved
    if (cleaned.q27_last_residence_type && cleaned.q27_last_residence_type !== 'here') {
      cleaned.q27_last_residence_details = formatBirthplace(
        cleaned.q27_last_residence_state || currentStateName,
        cleaned.q27_last_residence_district || currentDistrictName,
        cleaned.q27_last_residence_village || ''
      );
      if (isBahu || isMarriedFemale) {
        if (!cleaned.q28_migration_reason) cleaned.q28_migration_reason = 4;
        if ((cleaned.q29_residence_duration_years === '' || cleaned.q29_residence_duration_years === undefined || cleaned.q29_residence_duration_years === null) && calcDuration !== null) {
          cleaned.q29_residence_duration_years = String(calcDuration);
        }
      }
    } else {
      const vHere = currentVillageName || cleaned.q27_last_residence_village || 'इसी गांव में';
      cleaned.q27_last_residence_type = 'here';
      cleaned.q27_last_residence_village = vHere;
      cleaned.q27_last_residence_state = cleaned.q27_last_residence_state || currentStateName;
      cleaned.q27_last_residence_district = cleaned.q27_last_residence_district || currentDistrictName;
      cleaned.q27_last_residence_details = formatBirthplace(cleaned.q27_last_residence_state, cleaned.q27_last_residence_district, vHere);
      cleaned.q28_migration_reason = '';
      cleaned.q29_residence_duration_years = '';
    }

    // Keep nationality & COVID-19 vaccine place clean
    if (!cleaned.q8_nationality || !cleaned.q8_nationality.trim()) {
      cleaned.q8_nationality = 'भारत';
    }
    if (Number(cleaned.q34a_covid_vaccinated) !== 1) {
      cleaned.q34b_covid_vaccine_place = '';
    }

    // Mobile number sync: if non-head member uses head mobile, keep in sync
    if (cleaned.serial_no > 1 && useHeadMobile && headMobile) {
      cleaned.q36_mobile_number = headMobile;
      cleaned.has_custom_mobile = false;
    } else if (cleaned.serial_no > 1 && !useHeadMobile) {
      cleaned.has_custom_mobile = true;
    }

    // Legal Document Ages: Under 18 years cannot hold Voter ID, Adult Passport, or Driving License
    if (age < 18) {
      cleaned.q38_voter_id_epic = '';
      cleaned.q39_passport_number = '';
      cleaned.q40_driving_license = 2; // नहीं
    }

    if (cleaned.q26_birth_village) saveRecentVillage(cleaned.q26_birth_village);
    if (cleaned.q27_last_residence_village) saveRecentVillage(cleaned.q27_last_residence_village);
    if (cleaned.q11_father_birth_village) saveRecentVillage(cleaned.q11_father_birth_village);
    if (cleaned.q12_mother_birth_village) saveRecentVillage(cleaned.q12_mother_birth_village);

    onSave(cleaned);
  };

  const tabs = [
    { id: 'demo', title: 'खंड I: जनसांख्यिकी' },
    { id: 'social', title: 'खंड II: सामाजिक व माता-पिता' },
    { id: 'edu', title: 'खंड III: साक्षरता व शिक्षा' },
    { id: 'work', title: 'खंड IV: कार्य व गतिविधि' },
    { id: 'residence', title: 'खंड V: जन्म व प्रवास' },
    ...(isFemale && isMarriedOrEver ? [{ id: 'fertility', title: 'खंड VI: प्रजनन विवरण' }] : []),
    { id: 'ids', title: 'खंड VII: पहचान व बैंक' }
  ];

  const progressPercent = Math.round(((activeTab + 1) / tabs.length) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-slate-900/80 backdrop-blur-sm overflow-hidden">
      <div className="bg-white rounded-none sm:rounded-2xl w-full max-w-xl h-full sm:h-[94vh] shadow-2xl flex flex-col border-0 sm:border border-slate-200 overflow-hidden">
        
        {/* National Tricolor Top Accent */}
        <div className="h-1 w-full bg-gradient-to-r from-[#FF671F] via-[#FFFFFF] to-[#046A38] shrink-0" />

        {/* Official Header with Refined Padding */}
        <div className="bg-[#0B3B60] text-white px-4 py-3 flex items-center justify-between shrink-0 border-b border-[#072F5F]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-amber-400 text-slate-900 font-extrabold flex items-center justify-center text-xs shadow-sm">
              #{formData.serial_no}
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-serifHindi font-bold leading-tight">
                {formData.serial_no === 1 ? 'परिवार के मुखिया का प्रपत्र' : `परिवार के सदस्य का प्रपत्र (${formData.serial_no})`}
              </h2>
              <div className="text-[11px] text-slate-200">
                {formData.q1_name ? `नाम: ${formData.q1_name}` : 'व्यक्तिगत विवरणी प्रविष्टि'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {formData.serial_no > 1 && headMember && (
              <button
                type="button"
                onClick={handleCopyFromHead}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-[#134D7E] hover:bg-[#1A5B94] rounded-lg text-[11px] font-semibold text-amber-300 border border-white/20 active:scale-95 transition-all shadow-sm"
                title="धर्म, जाति व स्थायी पता मुखिया से प्रतिलिपि करें"
              >
                <Copy className="w-3 h-3" />
                <span>मुखिया से कॉपी</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white active:scale-95 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Visual Progress Bar (Step Indicator) */}
        <div className="bg-slate-100 border-b border-slate-200 shrink-0">
          <div className="flex items-center justify-between px-4 py-1 text-xs sm:text-sm font-bold text-slate-700">
            <span>{tabs[activeTab]?.title}</span>
            <span className="text-[#0B3B60] font-mono">{activeTab + 1} / {tabs.length} ({progressPercent}%)</span>
          </div>
          <div className="w-full bg-slate-200 h-1">
            <div 
              className="bg-[#0B3B60] h-1 transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Tab Strip */}
          <div className="flex overflow-x-auto no-scrollbar px-2 py-1 gap-1">
            {tabs.map((t, idx) => {
              const isActive = activeTab === idx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all border ${
                    isActive
                      ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Body - Soft Rounded Cards */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 text-sm space-y-4 bg-slate-50 momentum-scroll scroll-smooth">
          
                    {/* TAB 0: जनसांख्यिकी (प्र. 1 से 9) */}
          {activeTab === 0 && (
            <div className="space-y-4">

              {/* Aadhaar QR Scanner Fast Action Banner */}
              <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-100 p-3 rounded-2xl border border-blue-200 flex items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[#0B3B60] text-amber-300 flex items-center justify-center shrink-0 shadow-xs">
                    <QrCode className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs sm:text-sm font-extrabold text-[#0B3B60] leading-tight">आधार कार्ड QR स्कैनर</p>
                    <p className="text-[11px] text-slate-600">नाम, लिंग, जन्म तिथि, आयु व पता स्वतः भरें</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#0B3B60] hover:bg-[#072F5F] text-white font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <span>📷 QR स्कैन करें</span>
                </button>
              </div>

              {/* Q.1 व्यक्ति का नाम */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 1 व्यक्ति का नाम <span className="text-red-600 font-bold">*</span>
                  </label>
                  <span className="text-xs text-slate-500 font-medium">
                    (श्री / श्रीमती / सुश्री न लिखें)
                  </span>
                </div>
                <input
                  type="text"
                  value={formData.q1_name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  onBlur={() => {
                    if (isEnglishText(formData.q1_name)) {
                      handleNameChange(transliterateEnglishToHindi(formData.q1_name));
                    }
                  }}
                  placeholder="व्यक्ति का वास्तविक नाम दर्ज करें (उदा. रमेश कुमार या Ramesh Kumar)"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm sm:text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60] ${
                    errors.q1_name ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-white'
                  }`}
                  autoFocus
                />

                {/* Live English-to-Hindi Name Translation Suggestion */}
                {isEnglishText(formData.q1_name) && (
                  <div className="flex items-center justify-between gap-2 bg-sky-50 border border-sky-200 p-2 rounded-xl text-xs mt-1 animate-fade-in">
                    <div className="flex items-center gap-1.5 text-sky-950 min-w-0 truncate">
                      <span className="font-bold shrink-0">🇮🇳 हिंदी में:</span>
                      <span className="font-serifHindi font-bold text-sm text-[#0B3B60] truncate">
                        "{transliterateEnglishToHindi(formData.q1_name)}"
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNameChange(transliterateEnglishToHindi(formData.q1_name))}
                      className="shrink-0 px-2.5 py-1 bg-[#0B3B60] hover:bg-[#134D7E] text-white rounded-lg font-bold text-[11px] shadow-xs active:scale-95 transition-all flex items-center gap-1"
                      title="हिंदी में रूपांतरित करें"
                    >
                      <span>हिंदी में बदलें</span>
                      <span className="text-amber-300">✓</span>
                    </button>
                  </div>
                )}
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>आधिकारिक निर्देश: व्यक्ति का पूरा नाम बिना किसी उपाधि या उपनाम के लिखें।</span>
                </p>
                {errors.q1_name && (
                  <p className="text-xs sm:text-sm font-semibold text-red-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errors.q1_name}</span>
                  </p>
                )}
              </div>

              {/* Q.2 मुखिया से सम्बन्ध */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5">
                <label className="block text-xs sm:text-sm font-bold text-slate-900">
                  प्र. 2 परिवार के मुखिया से सम्बन्ध (कोड 01-32) <span className="text-red-600 font-bold">*</span>
                </label>
                <SearchableSelect
                  options={RELATIONSHIP_CODES.map((r) => ({ value: r.code, label: r.label }))}
                  value={formData.q2_relationship}
                  onChange={(val) => handleRelationshipChange(val)}
                  disabled={formData.serial_no === 1}
                  placeholder="-- सम्बन्ध चुनें --"
                  searchPlaceholder="सम्बन्ध खोजें (जैसे 02, Wife, Son, पत्नी)..."
                />
                {errors.q2_relationship && (
                  <p className="text-xs sm:text-sm font-semibold text-red-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errors.q2_relationship}</span>
                  </p>
                )}
              </div>

              {/* Q.3 लिंग */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-900">
                  प्र. 3 लिंग <span className="text-red-600 font-bold">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {GENDER_CODES.map((g) => (
                    <button
                      key={g.code}
                      type="button"
                      onClick={() => setFormData({ ...formData, q3_gender: g.code })}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[42px] border transition-all ${
                        formData.q3_gender === g.code
                          ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q.4 जन्म तिथि और आयु - FAST NUMERIC KEYBOARD + AUTO AGE LOCK */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  
                  {/* 4(क) Fast Numeric DOB Input + Partial DOB */}
                  <div>
                    <div className="flex items-center justify-between mb-1 gap-1">
                      <label className="block text-xs sm:text-sm font-bold text-slate-700">
                        प्र. 4(क) जन्म तिथि
                      </label>
                      <button
                        type="button"
                        onClick={() => handleNumericDobInput('--/--/')}
                        className="text-[10px] font-bold text-[#0B3B60] bg-blue-50 hover:bg-blue-100 border border-blue-200 px-1.5 py-0.5 rounded"
                        title="केवल जन्म वर्ष भरने के लिए आंशिक प्रारूप (--/--/YYYY)"
                      >
                        केवल वर्ष?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="text"
                        maxLength={10}
                        value={formData.q4a_dob || ''}
                        onChange={(e) => handleNumericDobInput(e.target.value)}
                        placeholder="DD/MM/YYYY या --/--/1965"
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-sm sm:text-base font-mono font-bold bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60] ${
                          errors.q4a_dob ? 'border-red-500 bg-red-50 text-red-900' : 'border-slate-300 text-slate-900'
                        }`}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 block mt-1">
                      पूरी तिथि (15081995) या आंशिक (--/--/1950) लिखें
                    </span>
                  </div>

                  {/* 4(ख) आयु - Read-only when calculated from DOB */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs sm:text-sm font-bold text-slate-900">
                        प्र. 4(ख) आयु (पूर्ण वर्ष) <span className="text-red-600 font-bold">*</span>
                      </label>
                      {isAgeLocked && (
                        <span className="text-[11px] text-[#0B3B60] font-extrabold flex items-center gap-0.5">
                          <Lock className="w-3 h-3 text-[#0B3B60]" />
                          लॉक्ड
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.q4b_age}
                      readOnly={isAgeLocked}
                      onChange={(e) => handleAgeChange(e.target.value)}
                      placeholder={isAgeLocked ? 'DOB से परिकलित' : 'पूर्ण आयु (उदा. 35)'}
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-sm sm:text-base font-black ${
                        isAgeLocked
                          ? 'bg-blue-50 text-[#0B3B60] border-blue-300 cursor-not-allowed shadow-inner'
                          : errors.q4b_age ? 'border-red-500 bg-red-50 text-red-900' : 'border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]'
                      }`}
                    />
                    <span className="text-[11px] text-slate-500 block mt-1">
                      {isAgeLocked ? 'DOB से स्वतः परिकलित • बदलने हेतु DOB हटाएं' : '1 वर्ष से कम शिशु हेतु 0 लिखें'}
                    </span>
                  </div>

                </div>

                {errors.q4a_dob && (
                  <p className="text-xs font-semibold text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.q4a_dob}</span>
                  </p>
                )}

                {errors.q4b_age && (
                  <p className="text-xs font-semibold text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.q4b_age}</span>
                  </p>
                )}
              </div>

              {/* Q.37 आधार संख्या (Aadhaar Number - 12 अंक त्वरित प्रविष्टि) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 w-full max-w-full overflow-hidden">
                <div className="flex items-center justify-between flex-wrap gap-1.5">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 37 आधार संख्या (12 अंक)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        q37_aadhaar_number: prev.q37_aadhaar_number === 'हाँ (नंबर उपलब्ध नहीं)' ? '' : 'हाँ (नंबर उपलब्ध नहीं)'
                      }))}
                      className="text-[11px] text-amber-800 font-bold underline hover:text-amber-950"
                    >
                      {formData.q37_aadhaar_number === 'हाँ (नंबर उपलब्ध नहीं)' ? '+ नंबर दर्ज करें' : 'हाँ (नंबर अभी पास नहीं)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        q37_aadhaar_number: prev.q37_aadhaar_number === 'नहीं' ? '' : 'नहीं'
                      }))}
                      className="text-[11px] text-[#0B3B60] font-bold underline hover:text-blue-900"
                    >
                      {formData.q37_aadhaar_number === 'नहीं' ? '+ नंबर दर्ज करें' : 'आधार उपलब्ध नहीं'}
                    </button>
                  </div>
                </div>

                <AadhaarDigitInput
                  value={formData.q37_aadhaar_number || ''}
                  onChange={(val) => {
                    setFormData((prev) => ({ ...prev, q37_aadhaar_number: val }));
                    if (errors.q37_aadhaar_number) setErrors((prev) => ({ ...prev, q37_aadhaar_number: undefined }));
                  }}
                  scannedLast4={scannedLast4}
                  error={errors.q37_aadhaar_number}
                />
              </div>

              {/* Q.5 वैवाहिक स्थिति */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 5 वर्तमान वैवाहिक स्थिति <span className="text-red-600 font-bold">*</span>
                  </label>
                  {age > 0 && age < 10 && (
                    <span className="text-[11px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      १० वर्ष से कम: केवल १-अविवाहित मान्य
                    </span>
                  )}
                </div>
                <div className="relative">
                  <select
                    value={age > 0 && age < 10 ? 1 : formData.q5_marital_status}
                    disabled={age > 0 && age < 10}
                    onChange={(e) => {
                      const newStatus = Number(e.target.value);
                      setFormData((prev) => ({
                        ...prev,
                        q5_marital_status: newStatus,
                        q7_spouse_serial_no: newStatus === 2 ? prev.q7_spouse_serial_no : ''
                      }));
                    }}
                    className={`w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-sm sm:text-base focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60] ${
                      age > 0 && age < 10 ? 'bg-slate-100 opacity-80 cursor-not-allowed' : ''
                    }`}
                  >
                    {MARITAL_STATUS_CODES.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />
                </div>
              </div>

              {/* Q.6 & Q.7: SMART SPOUSE & MARRIAGE LOGIC */}
              {isMarriedOrEver && (
                <div className="bg-amber-50/70 p-3.5 sm:p-4 rounded-xl border border-amber-200 shadow-sm space-y-3">
                  <div className="text-xs sm:text-sm font-bold text-amber-950 border-b border-amber-200/80 pb-1.5 flex items-center justify-between">
                    <span>विवाहित / कभी विवाहित सदस्यों हेतु विवरण (प्र. 6 एवं प्र. 7):</span>
                    <span className="text-[11px] bg-amber-100 px-2 py-0.5 rounded font-mono">Q.6 - Q.7</span>
                  </div>

                  <div className="space-y-3">
                    {/* Q.6 विवाह के समय आयु व विवाह वर्ष कैलकुलेटर */}
                    <div className="bg-white p-3 rounded-xl border border-amber-200/90 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          प्र. 6 विवाह के समय आयु (पूर्ण वर्षों में) <span className="text-red-600">*</span>
                        </label>
                        <span className="text-[10px] text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded-full">
                          ⚡ वर्ष या उम्र कोई भी भरें
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {/* 1. विवाह के समय आयु (मुख्य फील्ड) */}
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-700">
                            विवाह के समय आयु (वर्ष) <span className="text-red-600">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={3}
                              value={formData.q6_age_at_marriage}
                              onChange={(e) => handleAgeAtMarriageChange(e.target.value)}
                              placeholder="उदा. 21"
                              className={`w-full px-3.5 py-2 border rounded-xl text-sm sm:text-base bg-white font-bold font-mono ${
                                errors.q6_age_at_marriage ? 'border-red-500 bg-red-50' : 'border-slate-300'
                              }`}
                            />
                            <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold pointer-events-none">
                              वर्ष
                            </span>
                          </div>
                        </div>

                        {/* 2. विवाह का वर्ष (ऑटो-कैलकुलेटर) */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-[#0B3B60]">
                              अथवा विवाह का वर्ष (YYYY)
                            </label>
                            {birthYear && (
                              <span className="text-[10px] text-slate-500 font-mono">
                                (जन्म: ~{birthYear})
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={marriageYear}
                              onChange={(e) => handleMarriageYearChange(e.target.value)}
                              placeholder="उदा. 2011"
                              className="w-full px-3.5 py-2 border border-blue-200 bg-blue-50/40 rounded-xl text-sm sm:text-base font-bold font-mono text-slate-900 focus:bg-white focus:border-[#0B3B60]"
                            />
                            <span className="absolute right-3 top-2.5 text-xs text-blue-600 font-bold pointer-events-none">
                              साल
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Helper Messages */}
                      {spouseMarriageNotice && (
                        <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>
                            जीवनसाथी (क्र. {spouseMarriageNotice.spouseSerialNo} - {spouseMarriageNotice.spouseName}) से विवाह वर्ष <strong>{spouseMarriageNotice.marriageYear}</strong> स्वतः लिंक हुआ।
                          </span>
                        </div>
                      )}

                      {marriageYear && birthYear && formData.q6_age_at_marriage ? (
                        <p className="text-[11px] text-emerald-800 font-semibold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>
                            वर्ष {marriageYear} के अनुसार विवाह आयु स्वतः <strong>{formData.q6_age_at_marriage} वर्ष</strong> ({marriageYear} - {birthYear}) दर्ज हुई।
                          </span>
                        </p>
                      ) : marriageYear && !birthYear ? (
                        <p className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>विवाह आयु की गणना हेतु पहले जन्म तिथि या पूर्ण आयु (प्र. 4) दर्ज करें।</span>
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          नोट: यदि व्यक्ति केवल शादी का साल (जैसे 2011) बताए, तो साल डालें—उम्र जन्म तिथि अनुसार स्वतः भर जाएगी।
                        </p>
                      )}

                      {errors.q6_age_at_marriage && (
                        <p className="text-xs text-red-600 font-semibold mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.q6_age_at_marriage}</span>
                        </p>
                      )}
                    </div>

                    {/* Q.7 पति / पत्नी का परिवार में क्रम संख्या (SMART IMPLEMENTATION) */}
                    {Number(formData.q5_marital_status) === 2 ? (
                      <div>
                        {formData.serial_no === 1 && potentialSpouses.length === 0 ? (
                          /* Condition: Member #1 (Head) is married and spouse is not entered yet */
                          <div className="bg-white p-3 rounded-xl border border-amber-300/80 space-y-2">
                            <label className="block text-xs sm:text-sm font-bold text-[#0B3B60]">
                              प्र. 7 मुखिया के पति/पत्नी का परिवार में क्र.सं.
                            </label>
                            
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, q7_spouse_serial_no: '' })}
                                className={`p-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all text-left flex items-start gap-2 ${
                                  formData.q7_spouse_serial_no === ''
                                    ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                                    : 'bg-white text-slate-700 border-slate-300'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                                <div>
                                  <div>इसी परिवार में हैं</div>
                                  <div className="text-[10px] opacity-85 font-normal">जीवनसाथी (02) जोड़ने पर स्वतः लिंक होगा</div>
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, q7_spouse_serial_no: '00' })}
                                className={`p-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all text-left flex items-start gap-2 ${
                                  formData.q7_spouse_serial_no === '00'
                                    ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                                    : 'bg-white text-slate-700 border-slate-300'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                                <div>
                                  <div>परिवार से बाहर / अन्यत्र</div>
                                  <div className="text-[10px] opacity-85 font-normal">कोड 00 (बाहर)</div>
                                </div>
                              </button>
                            </div>

                            {formData.q7_spouse_serial_no !== '00' && (
                              <p className="text-xs text-blue-900 font-semibold flex items-center gap-1.5 pt-0.5">
                                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                                <span>सुविधा: जब आप परिवार में पति/पत्नी (कोड 02) जोड़ेंगे, तो क्र.सं. 1 और जीवनसाथी स्वतः आपस में लिंक हो जाएंगे।</span>
                              </p>
                            )}
                          </div>
                        ) : (
                          /* Condition: Spouse candidate exists in household */
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-xs sm:text-sm font-bold text-slate-800">
                                प्र. 7 पति/पत्नी का परिवार में क्र.सं. <span className="text-red-600">*</span>
                              </label>
                              {formData.serial_no > 1 && formData.q2_relationship === 2 && (
                                <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  मुखिया से लिंक
                                </span>
                              )}
                            </div>

                            <div className="relative">
                              <select
                                value={formData.q7_spouse_serial_no || ''}
                                onChange={(e) => setFormData({ ...formData, q7_spouse_serial_no: e.target.value })}
                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base bg-white font-bold appearance-none pr-8 focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                              >
                                <option value="">-- जीवनसाथी का चयन करें --</option>
                                {potentialSpouses.map((s) => (
                                  <option key={s.serial_no} value={s.serial_no}>
                                    क्र. {s.serial_no} - {s.q1_name} ({s.q3_gender === 1 ? 'पुरुष' : s.q3_gender === 2 ? 'महिला' : 'अन्य'}, {s.q4b_age} वर्ष)
                                  </option>
                                ))}
                                <option value="00">00 - परिवार से बाहर / अन्यत्र निवास</option>
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-slate-100 p-2.5 rounded-xl border border-slate-200 text-xs text-slate-600 font-medium">
                        प्र. 7 लागू नहीं (वर्तमान में विवाहित नहीं हैं)
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Q.8 घोषित राष्ट्रीयता (36 आधिकारिक विकल्प) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-900">
                  प्र. 8 घोषित राष्ट्रीयता <span className="text-red-600 font-bold">*</span>
                </label>
                {(() => {
                  const curNat = formData.q8_nationality || 'भारत';
                  const isKnownNat = curNat === 'भारत' || curNat === 'भारतीय' || NATIONALITY_CODES.includes(curNat);
                  const selectVal = (curNat === 'भारतीय' || curNat === 'भारत')
                    ? 'भारत'
                    : (isKnownNat ? curNat : 'कोई अन्य देश (कृपया निर्दिष्ट करें)');
                  return (
                    <>
                      <SearchableSelect
                        options={NATIONALITY_CODES.map((nat) => ({
                          value: nat,
                          label: nat === 'भारत' ? 'भारतीय (भारत)' : nat
                        }))}
                        value={selectVal}
                        onChange={(val) => {
                          if (val === 'कोई अन्य देश (कृपया निर्दिष्ट करें)') {
                            setFormData({ ...formData, q8_nationality: '' });
                          } else {
                            setFormData({ ...formData, q8_nationality: val });
                          }
                        }}
                        placeholder="-- राष्ट्रीयता चुनें --"
                        searchPlaceholder="देश खोजें (जैसे भारत, India, Nepal)..."
                      />
                      {selectVal === 'कोई अन्य देश (कृपया निर्दिष्ट करें)' && (
                        <input
                          type="text"
                          value={formData.q8_nationality || ''}
                          onChange={(e) => setFormData({ ...formData, q8_nationality: sanitizeText(e.target.value) })}
                          placeholder="देश का नाम निर्दिष्ट करें"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white font-semibold"
                        />
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Q.9 धर्म */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-900">
                  प्र. 9 धर्म <span className="text-red-600 font-bold">*</span>
                </label>
                <div className="relative">
                  <select
                    value={formData.q9_religion}
                    onChange={(e) => setFormData({ ...formData, q9_religion: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-sm sm:text-base focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                  >
                    {RELIGION_CODES.map((rel) => (
                      <option key={rel.code} value={rel.code}>
                        {rel.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />
                </div>

                {formData.q9_religion === 7 && (
                  <div className="pt-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      अन्य धर्म का नाम लिखें
                    </label>
                    <input
                      type="text"
                      value={formData.q9_religion_other}
                      onChange={(e) => setFormData({ ...formData, q9_religion_other: sanitizeText(e.target.value) })}
                      placeholder="धर्म का नाम"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: सामाजिक, माता-पिता एवं दिव्यांगता (प्र. 10 से 14 strictly matching schedule photo) */}
          {activeTab === 1 && (
            <div className="space-y-4">
              
              {/* Q.10 अनुसूचित जाति / जनजाति / जाति विवरण (Strictly Matching Official Schedule Photo) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#0B3B60] uppercase tracking-wide">
                    प्र. 10 अनुसूचित जाति / जनजाति / जाति विवरण
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    10(क) क्या अ.जा. है? 10(ख) क्या अ.ज.जा. है? हाँ... 1, नहीं... 2
                  </p>
                </div>

                {/* 10(क) and 10(ख) Radio Selectors */}
                <div className="grid grid-cols-2 gap-3">
                  
                  {/* 10(क) अनुसूचित जाति (SC) */}
                  <div className="space-y-1.5">
                    <label className="block text-xs sm:text-sm font-bold text-slate-900">
                      10(क) क्या अ.जा. (SC) हैं? <span className="text-red-600">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, q10a_sc: 1, q10b_st: 2, q10a_sc_st: 1 })}
                        className={`py-2 px-2 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                          formData.q10a_sc === 1
                            ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        1 - हाँ
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, q10a_sc: 2, q10a_sc_st: formData.q10b_st === 1 ? 2 : 3 })}
                        className={`py-2 px-2 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                          formData.q10a_sc === 2
                            ? 'bg-slate-700 text-white border-slate-800'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        2 - नहीं
                      </button>
                    </div>
                  </div>

                  {/* 10(ख) अनुसूचित जनजाति (ST) */}
                  <div className="space-y-1.5">
                    <label className="block text-xs sm:text-sm font-bold text-slate-900">
                      10(ख) क्या अ.ज.जा. (ST) हैं? <span className="text-red-600">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={formData.q10a_sc === 1}
                        onClick={() => setFormData({ ...formData, q10b_st: 1, q10a_sc: 2, q10a_sc_st: 2 })}
                        className={`py-2 px-2 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                          formData.q10b_st === 1
                            ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 disabled:opacity-50'
                        }`}
                      >
                        1 - हाँ
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, q10b_st: 2, q10a_sc_st: formData.q10a_sc === 1 ? 1 : 3 })}
                        className={`py-2 px-2 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                          formData.q10b_st === 2
                            ? 'bg-slate-700 text-white border-slate-800'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        2 - नहीं
                      </button>
                    </div>
                  </div>

                </div>

                {formData.q10a_sc === 1 && ![1, 4, 5].includes(Number(formData.q9_religion)) && (
                  <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-[11px] text-amber-950 font-semibold flex items-start gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      आधिकारिक जनगणना नियम: अनुसूचित जाति (SC) केवल हिंदू, सिख और बौद्ध धर्मावलंबियों में हो सकती है, जबकि अनुसूचित जनजाति (ST) किसी भी धर्म में हो सकती है।
                    </span>
                  </div>
                )}

                {/* If SC or ST: Name & 3-digit Code */}
                {(formData.q10a_sc === 1 || formData.q10b_st === 1) ? (
                  <div className="grid grid-cols-3 gap-2.5 pt-1 bg-amber-50/70 p-3 rounded-xl border border-amber-200">
                    <div className="col-span-2">
                      <label className="block text-xs sm:text-sm font-bold text-amber-950 mb-1">
                        राज्य की सूची से {formData.q10a_sc === 1 ? 'SC' : 'ST'} जाति का नाम
                      </label>
                      <input
                        type="text"
                        value={formData.q10c_caste_name || ''}
                        onChange={(e) => setFormData({ ...formData, q10c_caste_name: sanitizeText(e.target.value) })}
                        placeholder="उदा. जाटव, चमार, कोरी, थारू आदि"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-amber-950 mb-1">
                        जाति कोड [3 अंक]
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={formData.q10b_caste_code || ''}
                        onChange={(e) => setFormData({ ...formData, q10b_caste_code: sanitizeNumeric(e.target.value).slice(0, 3) })}
                        placeholder="066"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold text-center text-sm bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  /* 10(ग) Both No: General / OBC / Other Caste Name */
                  <div className="space-y-2 pt-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <label className="block text-xs sm:text-sm font-bold text-slate-800">
                      10(ग) दोनों में नहीं: जाति का नाम / संवर्ग
                    </label>
                    <input
                      type="text"
                      value={formData.q10c_caste_name || ''}
                      onChange={(e) => setFormData({ ...formData, q10c_caste_name: sanitizeText(e.target.value) })}
                      placeholder="जाति का नाम लिखें (उदा. ब्राह्मण, जाट, यादव, ठाकुर, आदि)"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base bg-white font-bold"
                    />
                    
                    {/* Quick 1-Tap Chips */}
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <span className="text-xs text-slate-500 font-semibold">त्वरित विकल्प:</span>
                      {['नहीं बताना चाहते', 'कोई जाति नहीं', 'सामान्य (General)'].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setFormData({ ...formData, q10c_caste_name: opt })}
                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-700 active:scale-95 transition-all shadow-xs"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Q.11 पिता का विवरण (Matching Schedule Photo) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#0B3B60] uppercase tracking-wide">
                    प्र. 11 पिता का विवरण
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    इसी परिवार में गणना हुई हो तो केवल क्र.सं., अन्यथा नाम, जीवित/मृत, जन्म तिथि, जन्म स्थान व धर्म
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, q11_father_in_hh: true })}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                      formData.q11_father_in_hh
                        ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    इसी परिवार में गणना हुई है
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, q11_father_in_hh: false })}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                      !formData.q11_father_in_hh
                        ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    परिवार से बाहर / दिवंगत
                  </button>
                </div>

                {formData.q11_father_in_hh ? (
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                      परिवार में पिता का चयन करें (क्र.सं.) <span className="text-red-600">*</span>
                    </label>
                    {potentialFathers.length > 0 ? (
                      <div className="relative">
                        <select
                          value={formData.q11_father_serial_no || ''}
                          onChange={(e) => setFormData({ ...formData, q11_father_serial_no: e.target.value ? Number(e.target.value) : '' })}
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base bg-white font-bold appearance-none pr-8"
                        >
                          <option value="">-- पिता का चयन करें --</option>
                          {potentialFathers.map((f) => {
                            const rel = RELATIONSHIP_CODES.find((r) => r.code === Number(f.q2_relationship));
                            return (
                              <option key={f.serial_no} value={f.serial_no}>
                                क्र. {f.serial_no} - {f.q1_name} ({f.q4b_age} वर्ष, {rel ? rel.label : 'सदस्य'})
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />
                      </div>
                    ) : (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold">परिवार में कोई योग्य पिता (नियमानुसार) उपस्थित नहीं हैं।</p>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              (मुखिया या भाई के पिता केवल 'माता/पिता (12)' हो सकते हैं; छोटा भाई या बेटा पिता नहीं हो सकता)।
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, q11_father_in_hh: false, q11_father_serial_no: null })}
                          className="w-full py-2 bg-[#0B3B60] hover:bg-[#072F5F] text-white rounded-lg text-xs font-bold text-center transition-all"
                        >
                          परिवार से बाहर / दिवंगत विकल्प चुनें
                        </button>
                      </div>
                    )}
                    {errors.q11_father_serial_no && (
                      <p className="text-xs text-red-600 font-semibold mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {errors.q11_father_serial_no}
                      </p>
                    )}
                  </div>
                ) : (
                  /* When outside family or deceased: Name, Alive/Dead, DOB, Birthplace, Religion */
                  <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                        पिता का पूरा नाम <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.q11_father_name || ''}
                        onChange={(e) => setFormData({ ...formData, q11_father_name: sanitizeName(e.target.value) })}
                        onBlur={() => {
                          if (isEnglishText(formData.q11_father_name)) {
                            setFormData((prev) => ({
                              ...prev,
                              q11_father_name: transliterateEnglishToHindi(prev.q11_father_name)
                            }));
                          }
                        }}
                        placeholder="पिता का नाम दर्ज करें (उदा. राम बाबू या Ram Babu)"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base bg-white font-bold"
                      />
                      {isEnglishText(formData.q11_father_name) && (
                        <div className="flex items-center justify-between gap-2 bg-sky-50 border border-sky-200 p-2 rounded-xl text-xs mt-1 animate-fade-in">
                          <span className="font-bold text-sky-950 truncate">
                            🇮🇳 हिंदी: <span className="font-serifHindi font-bold text-[#0B3B60]">"{transliterateEnglishToHindi(formData.q11_father_name)}"</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({
                              ...prev,
                              q11_father_name: transliterateEnglishToHindi(prev.q11_father_name)
                            }))}
                            className="px-2 py-0.5 bg-[#0B3B60] text-white rounded font-bold text-[11px] shrink-0 active:scale-95 transition-all"
                          >
                            हिंदी में बदलें ✓
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                          क्या पिता जीवित हैं?
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, q11_father_alive: true })}
                            className={`py-2 rounded-xl text-xs font-bold border ${
                              formData.q11_father_alive === true
                                ? 'bg-emerald-700 text-white border-emerald-800'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            1-जीवित
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, q11_father_alive: false })}
                            className={`py-2 rounded-xl text-xs font-bold border ${
                              formData.q11_father_alive === false
                                ? 'bg-slate-700 text-white border-slate-800'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            2-दिवंगत
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                          पिता की जन्म तिथि (आंशिक मान्य)
                          {formData.q11_father_alive === false && <span className="text-[10px] text-slate-500 font-normal ml-1">(ऐच्छिक)</span>}
                        </label>
                        <input
                          type="text"
                          inputMode="text"
                          maxLength={10}
                          value={formData.q11_father_dob || ''}
                          onChange={(e) => setFormData({ ...formData, q11_father_dob: formatDobInput(e.target.value) })}
                          placeholder="DD/MM/YYYY या --/--/1950"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono bg-white"
                        />
                      </div>
                    </div>

                    {formData.q11_father_alive === false && (
                      <div className="bg-slate-100 p-2 rounded-lg text-[11px] text-slate-600 border border-slate-200">
                        दिवंगत पिता के लिए जन्म तिथि व जन्म स्थान ज्ञात न होने पर खाली छोड़ सकते हैं।
                      </div>
                    )}

                    {/* पिता का जन्म स्थान (भारत में / भारत के बाहर) */}
                    <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          पिता का जन्म स्थान
                          {formData.q11_father_alive === false && <span className="text-[10px] text-slate-500 font-normal ml-1">(ऐच्छिक)</span>}
                        </label>
                        <span className="text-[11px] text-[#0B3B60] font-bold bg-sky-50 border border-sky-100 px-2 py-0.5 rounded truncate max-w-[220px]">
                          {formData.q11_father_birthplace || 'उत्तर प्रदेश, मथुरा'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => {
                            const st = prev.q11_father_birth_state === 'भारत के बाहर (Outside India)' ? 'उत्तर प्रदेश (Uttar Pradesh)' : (prev.q11_father_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)');
                            const dist = prev.q11_father_birth_state === 'भारत के बाहर (Outside India)' ? (getDistrictsForState(st)[0] || 'मथुरा (Mathura)') : (prev.q11_father_birth_district || 'मथुरा (Mathura)');
                            return { ...prev, q11_father_birth_state: st, q11_father_birth_district: dist, q11_father_birthplace: formatBirthplace(st, dist, prev.q11_father_birth_village) };
                          })}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold border ${
                            formData.q11_father_birth_state !== 'भारत के बाहर (Outside India)'
                              ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          भारत में
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({
                            ...prev,
                            q11_father_birth_state: 'भारत के बाहर (Outside India)',
                            q11_father_birth_district: 'नेपाल',
                            q11_father_birth_village: '',
                            q11_father_birthplace: formatBirthplace('भारत के बाहर (Outside India)', 'नेपाल', '')
                          }))}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold border ${
                            formData.q11_father_birth_state === 'भारत के बाहर (Outside India)'
                              ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          भारत के बाहर
                        </button>
                      </div>

                      {formData.q11_father_birth_state === 'भारत के बाहर (Outside India)' ? (
                        renderCountrySelector(formData.q11_father_birth_district, (country) => {
                          setFormData((prev) => ({
                            ...prev,
                            q11_father_birth_state: 'भारत के बाहर (Outside India)',
                            q11_father_birth_district: country,
                            q11_father_birth_village: '',
                            q11_father_birthplace: formatBirthplace('भारत के बाहर (Outside India)', country, '')
                          }));
                        })
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {/* 1. राज्य Dropdown */}
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">१. राज्य (State)</label>
                              <SearchableSelect
                                options={INDIAN_STATES}
                                value={formData.q11_father_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)'}
                                onChange={(newState) => {
                                  const districts = getDistrictsForState(newState);
                                  const newDistrict = districts[0] || '';
                                  setFormData((prev) => ({
                                    ...prev,
                                    q11_father_birth_state: newState,
                                    q11_father_birth_district: newDistrict,
                                    q11_father_birthplace: formatBirthplace(newState, newDistrict, prev.q11_father_birth_village)
                                  }));
                                }}
                                placeholder="-- राज्य चुनें --"
                                searchPlaceholder="राज्य खोजें (UP, Rajasthan...)..."
                              />
                            </div>

                            {/* 2. जिला Dropdown (Conditioned on State!) */}
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">२. जिला (District)</label>
                              <SearchableSelect
                                options={getDistrictsForState(formData.q11_father_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)')}
                                value={formData.q11_father_birth_district || 'मथुरा (Mathura)'}
                                onChange={(newDistrict) => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    q11_father_birth_district: newDistrict,
                                    q11_father_birthplace: formatBirthplace(prev.q11_father_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)', newDistrict, prev.q11_father_birth_village)
                                  }));
                                }}
                                placeholder="-- जिला चुनें --"
                                searchPlaceholder="जिला खोजें (Mathura, Alwar...)..."
                              />
                            </div>
                          </div>

                          {/* 3. गाँव / कस्बा / तहसील */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">३. गाँव / कस्बा / तहसील (Village / Town)</label>
                            <input
                              type="text"
                              value={formData.q11_father_birth_village || ''}
                              onChange={(e) => {
                                const v = sanitizeText(e.target.value);
                                setFormData((prev) => ({
                                  ...prev,
                                  q11_father_birth_village: v,
                                  q11_father_birthplace: formatBirthplace(prev.q11_father_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)', prev.q11_father_birth_district || 'मथुरा (Mathura)', v)
                                }));
                              }}
                              placeholder="गाँव या कस्बे का नाम दर्ज करें (अथवा नीचे से चुनें)"
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-medium"
                            />
                            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-1">
                              {LOCAL_VILLAGE_SUGGESTIONS.slice(0, 6).map((sug) => {
                                const isHere = sug.includes('Here') || sug.includes('इसी गांव');
                                const val = isHere ? (currentVillageName || 'इसी गांव में') : sug;
                                const label = isHere ? (currentVillageName ? `📍 ${currentVillageName} (वर्तमान गांव)` : '📍 इसी गांव में') : sug;
                                return (
                                  <button
                                    key={sug}
                                    type="button"
                                    onClick={() => {
                                      setFormData((prev) => {
                                        const targetState = isHere ? currentStateName : (prev.q11_father_birth_state || currentStateName);
                                        const targetDistrict = isHere ? currentDistrictName : (prev.q11_father_birth_district || currentDistrictName);
                                        return {
                                          ...prev,
                                          q11_father_birth_state: targetState,
                                          q11_father_birth_district: targetDistrict,
                                          q11_father_birth_village: val,
                                          q11_father_birthplace: formatBirthplace(targetState, targetDistrict, val)
                                        };
                                      });
                                    }}
                                    className={`text-[10px] px-2 py-0.5 border rounded-full whitespace-nowrap active:scale-95 transition-all ${
                                      isHere
                                        ? 'bg-blue-50 hover:bg-blue-100 border-blue-300 text-[#0B3B60] font-bold'
                                        : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 font-medium'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                      <div className="space-y-2">
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                            पिता का धर्म
                          </label>
                          <select
                            value={formData.q11_father_religion || formData.q9_religion || 1}
                            onChange={(e) => setFormData({ ...formData, q11_father_religion: Number(e.target.value) })}
                            className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm bg-white font-semibold"
                          >
                            {RELIGION_CODES.map((r) => (
                              <option key={r.code} value={r.code}>{r.label}</option>
                            ))}
                          </select>
                        </div>
                        {Number(formData.q11_father_religion || formData.q9_religion) === 7 && (
                          <input
                            type="text"
                            value={formData.q11_father_religion_other || ''}
                            onChange={(e) => setFormData({ ...formData, q11_father_religion_other: sanitizeText(e.target.value) })}
                            placeholder="अन्य धर्म का नाम लिखें"
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-medium"
                          />
                        )}
                      </div>
                    </div>
                )}
              </div>

              {/* Q.12 माता का विवरण (Matching Schedule Photo) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#0B3B60] uppercase tracking-wide">
                    प्र. 12 माता का विवरण
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    इसी परिवार में गणना हुई हो तो केवल क्र.सं., अन्यथा नाम, जीवित/मृत, जन्म तिथि, जन्म स्थान व धर्म
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, q12_mother_in_hh: true })}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                      formData.q12_mother_in_hh
                        ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    इसी परिवार में गणना हुई है
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, q12_mother_in_hh: false })}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] border transition-all ${
                      !formData.q12_mother_in_hh
                        ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    परिवार से बाहर / दिवंगत
                  </button>
                </div>

                {formData.q12_mother_in_hh ? (
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                      परिवार में माता का चयन करें (क्र.सं.) <span className="text-red-600">*</span>
                    </label>
                    {potentialMothers.length > 0 ? (
                      <div className="relative">
                        <select
                          value={formData.q12_mother_serial_no || ''}
                          onChange={(e) => setFormData({ ...formData, q12_mother_serial_no: e.target.value ? Number(e.target.value) : '' })}
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base bg-white font-bold appearance-none pr-8"
                        >
                          <option value="">-- माता का चयन करें --</option>
                          {potentialMothers.map((m) => {
                            const rel = RELATIONSHIP_CODES.find((r) => r.code === Number(m.q2_relationship));
                            return (
                              <option key={m.serial_no} value={m.serial_no}>
                                क्र. {m.serial_no} - {m.q1_name} ({m.q4b_age} वर्ष, {rel ? rel.label : 'सदस्य'})
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />
                      </div>
                    ) : (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold">परिवार में कोई योग्य माता (नियमानुसार) उपस्थित नहीं हैं।</p>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              (मुखिया या बहन की माता केवल 'माता/पिता (12)' हो सकती हैं; छोटी बहन या बेटी माता नहीं हो सकती)।
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, q12_mother_in_hh: false, q12_mother_serial_no: null })}
                          className="w-full py-2 bg-[#0B3B60] hover:bg-[#072F5F] text-white rounded-lg text-xs font-bold text-center transition-all"
                        >
                          परिवार से बाहर / दिवंगत विकल्प चुनें
                        </button>
                      </div>
                    )}
                    {errors.q12_mother_serial_no && (
                      <p className="text-xs text-red-600 font-semibold mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {errors.q12_mother_serial_no}
                      </p>
                    )}
                  </div>
                ) : (
                  /* When outside family or deceased: Name, Alive/Dead, DOB, Birthplace, Religion */
                  <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                        माता का पूरा नाम <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.q12_mother_name || ''}
                        onChange={(e) => setFormData({ ...formData, q12_mother_name: sanitizeName(e.target.value) })}
                        onBlur={() => {
                          if (isEnglishText(formData.q12_mother_name)) {
                            setFormData((prev) => ({
                              ...prev,
                              q12_mother_name: transliterateEnglishToHindi(prev.q12_mother_name)
                            }));
                          }
                        }}
                        placeholder="माता का नाम दर्ज करें (उदा. सुशीला देवी या Sushila Devi)"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base bg-white font-bold"
                      />
                      {isEnglishText(formData.q12_mother_name) && (
                        <div className="flex items-center justify-between gap-2 bg-sky-50 border border-sky-200 p-2 rounded-xl text-xs mt-1 animate-fade-in">
                          <span className="font-bold text-sky-950 truncate">
                            🇮🇳 हिंदी: <span className="font-serifHindi font-bold text-[#0B3B60]">"{transliterateEnglishToHindi(formData.q12_mother_name)}"</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({
                              ...prev,
                              q12_mother_name: transliterateEnglishToHindi(prev.q12_mother_name)
                            }))}
                            className="px-2 py-0.5 bg-[#0B3B60] text-white rounded font-bold text-[11px] shrink-0 active:scale-95 transition-all"
                          >
                            हिंदी में बदलें ✓
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                          क्या माता जीवित हैं?
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, q12_mother_alive: true })}
                            className={`py-2 rounded-xl text-xs font-bold border ${
                              formData.q12_mother_alive === true
                                ? 'bg-emerald-700 text-white border-emerald-800'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            1-जीवित
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, q12_mother_alive: false })}
                            className={`py-2 rounded-xl text-xs font-bold border ${
                              formData.q12_mother_alive === false
                                ? 'bg-slate-700 text-white border-slate-800'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            2-दिवंगत
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                          माता की जन्म तिथि (आंशिक मान्य)
                          {formData.q12_mother_alive === false && <span className="text-[10px] text-slate-500 font-normal ml-1">(ऐच्छिक)</span>}
                        </label>
                        <input
                          type="text"
                          inputMode="text"
                          maxLength={10}
                          value={formData.q12_mother_dob || ''}
                          onChange={(e) => setFormData({ ...formData, q12_mother_dob: formatDobInput(e.target.value) })}
                          placeholder="DD/MM/YYYY या --/--/1955"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono bg-white"
                        />
                      </div>
                    </div>

                    {formData.q12_mother_alive === false && (
                      <div className="bg-slate-100 p-2 rounded-lg text-[11px] text-slate-600 border border-slate-200">
                        दिवंगत माता के लिए जन्म तिथि व जन्म स्थान ज्ञात न होने पर खाली छोड़ सकते हैं।
                      </div>
                    )}

                    {/* माता का जन्म स्थान (भारत में / भारत के बाहर) */}
                    <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          माता का जन्म स्थान
                          {formData.q12_mother_alive === false && <span className="text-[10px] text-slate-500 font-normal ml-1">(ऐच्छिक)</span>}
                        </label>
                        <span className="text-[11px] text-[#0B3B60] font-bold bg-sky-50 border border-sky-100 px-2 py-0.5 rounded truncate max-w-[220px]">
                          {formData.q12_mother_birthplace || 'उत्तर प्रदेश, मथुरा'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => {
                            const st = prev.q12_mother_birth_state === 'भारत के बाहर (Outside India)' ? 'उत्तर प्रदेश (Uttar Pradesh)' : (prev.q12_mother_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)');
                            const dist = prev.q12_mother_birth_state === 'भारत के बाहर (Outside India)' ? (getDistrictsForState(st)[0] || 'मथुरा (Mathura)') : (prev.q12_mother_birth_district || 'मथुरा (Mathura)');
                            return { ...prev, q12_mother_birth_state: st, q12_mother_birth_district: dist, q12_mother_birthplace: formatBirthplace(st, dist, prev.q12_mother_birth_village) };
                          })}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold border ${
                            formData.q12_mother_birth_state !== 'भारत के बाहर (Outside India)'
                              ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          भारत में
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({
                            ...prev,
                            q12_mother_birth_state: 'भारत के बाहर (Outside India)',
                            q12_mother_birth_district: 'नेपाल',
                            q12_mother_birth_village: '',
                            q12_mother_birthplace: formatBirthplace('भारत के बाहर (Outside India)', 'नेपाल', '')
                          }))}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold border ${
                            formData.q12_mother_birth_state === 'भारत के बाहर (Outside India)'
                              ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          भारत के बाहर
                        </button>
                      </div>

                      {formData.q12_mother_birth_state === 'भारत के बाहर (Outside India)' ? (
                        renderCountrySelector(formData.q12_mother_birth_district, (country) => {
                          setFormData((prev) => ({
                            ...prev,
                            q12_mother_birth_state: 'भारत के बाहर (Outside India)',
                            q12_mother_birth_district: country,
                            q12_mother_birth_village: '',
                            q12_mother_birthplace: formatBirthplace('भारत के बाहर (Outside India)', country, '')
                          }));
                        })
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {/* 1. राज्य Dropdown */}
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">१. राज्य (State)</label>
                              <SearchableSelect
                                options={INDIAN_STATES}
                                value={formData.q12_mother_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)'}
                                onChange={(newState) => {
                                  const districts = getDistrictsForState(newState);
                                  const newDistrict = districts[0] || '';
                                  setFormData((prev) => ({
                                    ...prev,
                                    q12_mother_birth_state: newState,
                                    q12_mother_birth_district: newDistrict,
                                    q12_mother_birthplace: formatBirthplace(newState, newDistrict, prev.q12_mother_birth_village)
                                  }));
                                }}
                                placeholder="-- राज्य चुनें --"
                                searchPlaceholder="राज्य खोजें (UP, Rajasthan...)..."
                              />
                            </div>

                            {/* 2. जिला Dropdown (Conditioned on State!) */}
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">२. जिला (District)</label>
                              <SearchableSelect
                                options={getDistrictsForState(formData.q12_mother_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)')}
                                value={formData.q12_mother_birth_district || 'मथुरा (Mathura)'}
                                onChange={(newDistrict) => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    q12_mother_birth_district: newDistrict,
                                    q12_mother_birthplace: formatBirthplace(prev.q12_mother_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)', newDistrict, prev.q12_mother_birth_village)
                                  }));
                                }}
                                placeholder="-- जिला चुनें --"
                                searchPlaceholder="जिला खोजें (Mathura, Alwar...)..."
                              />
                            </div>
                          </div>

                          {/* 3. गाँव / मायका / कस्बा */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">३. गाँव / मायका / कस्बा (Village / Town)</label>
                            <input
                              type="text"
                              value={formData.q12_mother_birth_village || ''}
                              onChange={(e) => {
                                const v = sanitizeText(e.target.value);
                                setFormData((prev) => ({
                                  ...prev,
                                  q12_mother_birth_village: v,
                                  q12_mother_birthplace: formatBirthplace(prev.q12_mother_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)', prev.q12_mother_birth_district || 'मथुरा (Mathura)', v)
                                }));
                              }}
                              placeholder="माता का मायका / गाँव दर्ज करें (अथवा नीचे से चुनें)"
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-medium"
                            />
                            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-1">
                              {LOCAL_VILLAGE_SUGGESTIONS.slice(0, 6).map((sug) => {
                                const isHere = sug.includes('Here') || sug.includes('इसी गांव');
                                const val = isHere ? (currentVillageName || 'इसी गांव में') : sug;
                                const label = isHere ? (currentVillageName ? `📍 ${currentVillageName} (वर्तमान गांव)` : '📍 इसी गांव में') : sug;
                                return (
                                  <button
                                    key={sug}
                                    type="button"
                                    onClick={() => {
                                      setFormData((prev) => {
                                        const targetState = isHere ? currentStateName : (prev.q12_mother_birth_state || currentStateName);
                                        const targetDistrict = isHere ? currentDistrictName : (prev.q12_mother_birth_district || currentDistrictName);
                                        return {
                                          ...prev,
                                          q12_mother_birth_state: targetState,
                                          q12_mother_birth_district: targetDistrict,
                                          q12_mother_birth_village: val,
                                          q12_mother_birthplace: formatBirthplace(targetState, targetDistrict, val)
                                        };
                                      });
                                    }}
                                    className={`text-[10px] px-2 py-0.5 border rounded-full whitespace-nowrap active:scale-95 transition-all ${
                                      isHere
                                        ? 'bg-blue-50 hover:bg-blue-100 border-blue-300 text-[#0B3B60] font-bold'
                                        : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 font-medium'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                      <div className="space-y-2">
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                            माता का धर्म
                          </label>
                          <select
                            value={formData.q12_mother_religion || formData.q9_religion || 1}
                            onChange={(e) => setFormData({ ...formData, q12_mother_religion: Number(e.target.value) })}
                            className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm bg-white font-semibold"
                          >
                            {RELIGION_CODES.map((r) => (
                              <option key={r.code} value={r.code}>{r.label}</option>
                            ))}
                          </select>
                        </div>
                        {Number(formData.q12_mother_religion || formData.q9_religion) === 7 && (
                          <input
                            type="text"
                            value={formData.q12_mother_religion_other || ''}
                            onChange={(e) => setFormData({ ...formData, q12_mother_religion_other: sanitizeText(e.target.value) })}
                            placeholder="अन्य धर्म का नाम लिखें"
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-medium"
                          />
                        )}
                      </div>
                    </div>
                )}
              </div>

              {/* Q.13 दिव्यांगता (Matching Schedule Photo: 13(क) 1-हाँ, 2-नहीं; 13(ख) अधिकतम 3 प्रकार) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#0B3B60] uppercase tracking-wide">
                    प्र. 13 दिव्यांगता विवरण
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    13(क) कोई दिव्यांगता? हाँ... 1, नहीं... 2 | 13(ख) प्रकार (अधिकतम 3, गम्भीरता के क्रम में)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, q13a_disabled: 1 })}
                    className={`py-2.5 rounded-xl font-bold text-xs sm:text-sm border min-h-[40px] ${
                      formData.q13a_disabled === 1
                        ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    1 - हाँ (दिव्यांगता है)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, q13a_disabled: 2, q13b_disability_types: [] })}
                    className={`py-2.5 rounded-xl font-bold text-xs sm:text-sm border min-h-[40px] ${
                      formData.q13a_disabled === 2
                        ? 'bg-slate-700 text-white border-slate-800'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    2 - नहीं
                  </button>
                </div>

                {formData.q13a_disabled === 1 && (
                  <div className="pt-2 space-y-3 bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <label className="block text-xs sm:text-sm font-black text-slate-800">
                        13(ख) प्रकार (अधिकतम 3 कोड, गंभीरता के क्रम में):
                      </label>
                      <span className="text-[11px] font-bold text-slate-500">
                        प्रविष्ट कोड: <strong className="text-[#0B3B60]">{(formData.q13b_disability_types || []).length} / 3</strong>
                      </span>
                    </div>

                    {/* OFFICIAL CENSUS 3-BOX PREVIEW: गंभीरता १, २, ३ */}
                    <div className="bg-white p-3 rounded-xl border-2 border-blue-200/80 shadow-xs space-y-2">
                      <div className="text-[11px] font-extrabold text-[#0B3B60] uppercase tracking-wider flex items-center justify-between">
                        <span>जनगणना प्रपत्र 13(ख) प्रविष्टि बॉक्स</span>
                        <span className="text-slate-400 font-normal font-mono">ख [ 1 ] [ 2 ] [ 3 ]</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[0, 1, 2].map((slotIdx) => {
                          const selectedCode = (formData.q13b_disability_types || [])[slotIdx];
                          const disObj = selectedCode ? DISABILITY_CODES.find((d) => d.code === Number(selectedCode)) : null;
                          const severityLabels = ['१. सर्वाधिक गंभीर', '२. द्वितीय गंभीर', '३. तृतीय गंभीर'];
                          const severityBadgeColors = [
                            'bg-amber-100 text-amber-900 border-amber-300 font-black',
                            'bg-blue-100 text-blue-900 border-blue-300 font-bold',
                            'bg-slate-100 text-slate-800 border-slate-300 font-bold'
                          ];

                          return (
                            <div
                              key={slotIdx}
                              className={`p-2 rounded-xl border flex flex-col justify-between transition-all min-h-[96px] ${
                                disObj
                                  ? 'bg-blue-50/80 border-blue-300 shadow-xs'
                                  : 'bg-slate-50/60 border-dashed border-slate-300 text-slate-400'
                              }`}
                            >
                              <div>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded border inline-block ${severityBadgeColors[slotIdx]}`}>
                                  {severityLabels[slotIdx]}
                                </span>
                                
                                {disObj ? (
                                  <div className="mt-1.5">
                                    <div className="flex items-center gap-1.5">
                                      <span className="w-6 h-6 rounded-md bg-[#0B3B60] text-white font-mono font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                                        {disObj.code}
                                      </span>
                                      <span className="text-xs font-bold text-slate-900 leading-tight line-clamp-2">
                                        {disObj.label.replace(/^\d+\s*-\s*/, '')}
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-3 text-center">
                                    <span className="text-base font-mono text-slate-300 font-bold">[ — ]</span>
                                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">रिक्त</p>
                                  </div>
                                )}
                              </div>

                              {/* Slot Re-order Controls */}
                              {disObj && (
                                <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-blue-200/60">
                                  <div className="flex items-center gap-1">
                                    {slotIdx > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => moveDisabilitySeverity(slotIdx, -1)}
                                        title="गंभीरता क्रम में ऊपर लाएं"
                                        className="w-6 h-5 rounded bg-white hover:bg-blue-100 text-slate-800 border border-slate-300 active:scale-95 text-xs font-black flex items-center justify-center shadow-2xs"
                                      >
                                        ◀
                                      </button>
                                    )}
                                    {slotIdx < (formData.q13b_disability_types || []).length - 1 && (
                                      <button
                                        type="button"
                                        onClick={() => moveDisabilitySeverity(slotIdx, 1)}
                                        title="गंभीरता क्रम में नीचे करें"
                                        className="w-6 h-5 rounded bg-white hover:bg-blue-100 text-slate-800 border border-slate-300 active:scale-95 text-xs font-black flex items-center justify-center shadow-2xs"
                                      >
                                        ▶
                                      </button>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleDisabilityTypeToggle(disObj.code)}
                                    title="हटाएं"
                                    className="p-1 rounded text-red-600 hover:bg-red-50 text-[11px] font-black"
                                  >
                                    ✕
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed italic">
                        💡 आधिकारिक नियम: यदि व्यक्ति में एक से अधिक दिव्यांगता है, तो जो सबसे अधिक गंभीर है उसे क्रम १ पर रखें, उसके बाद क्रम २ व ३ चुनें।
                      </p>
                    </div>

                    {/* DISABILITY CODE SELECTION GRID */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        दिव्यांगता प्रकार की सूची (टैप करके चुनें या हटाएं):
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {DISABILITY_CODES.filter((d) => !d.legacy || (formData.q13b_disability_types || []).includes(d.code)).map((d) => {
                          const currentList = formData.q13b_disability_types || [];
                          const rankIndex = currentList.indexOf(d.code);
                          const isSelected = rankIndex !== -1;
                          const severityLabels = ['क्रम १ (सर्वाधिक)', 'क्रम २ (द्वितीय)', 'क्रम ३ (तृतीय)'];

                          return (
                            <div
                              key={d.code}
                              className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleDisabilityTypeToggle(d.code)}
                                className="flex items-center gap-2 flex-1 text-left"
                              >
                                <span
                                  className={`w-6 h-6 rounded-md font-mono text-xs font-black flex items-center justify-center shrink-0 ${
                                    isSelected ? 'bg-white text-[#0B3B60]' : 'bg-slate-100 text-slate-700 border'
                                  }`}
                                >
                                  {d.code}
                                </span>
                                <span className="text-xs sm:text-sm font-semibold leading-tight">
                                  {d.label.replace(/^\d+\s*-\s*/, '')}
                                </span>
                              </button>

                              {isSelected && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10px] bg-amber-400 text-slate-900 font-extrabold px-1.5 py-0.5 rounded shadow-xs whitespace-nowrap">
                                    {severityLabels[rankIndex]}
                                  </span>
                                  <div className="flex flex-col gap-0.5">
                                    {rankIndex > 0 && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveDisabilitySeverity(rankIndex, -1);
                                        }}
                                        title="गंभीरता ऊपर लाएं"
                                        className="w-5 h-4 bg-white/20 hover:bg-white/30 rounded text-[9px] font-black text-white flex items-center justify-center"
                                      >
                                        ▲
                                      </button>
                                    )}
                                    {rankIndex < currentList.length - 1 && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveDisabilitySeverity(rankIndex, 1);
                                        }}
                                        title="गंभीरता नीचे करें"
                                        className="w-5 h-4 bg-white/20 hover:bg-white/30 rounded text-[9px] font-black text-white flex items-center justify-center"
                                      >
                                        ▼
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {errors.q13b_disability_types && (
                      <p className="text-xs text-red-600 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.q13b_disability_types}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Q.14 मातृभाषा व अन्य भाषाएँ (Matching Schedule Photo: 14(क) मातृभाषा, 14(ख, ग) अन्य ज्ञात भाषाएँ) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#0B3B60] uppercase tracking-wide">
                    प्र. 14 मातृभाषा व अन्य भाषाएँ
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    14(क) मातृभाषा का पूरा नाम | 14(ख, ग) अन्य ज्ञात भाषाएँ, दक्षता के क्रम में (अधिकतम 2)
                  </p>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                    14(क) मातृभाषा का पूरा नाम <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.q14a_mother_tongue || 'हिन्दी'}
                    onChange={(e) => setFormData({ ...formData, q14a_mother_tongue: sanitizeName(e.target.value) })}
                    placeholder="उदा. हिन्दी, ब्रजभाषा, उर्दू आदि"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base font-bold bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                      14(ख) अन्य ज्ञात भाषा 1
                    </label>
                    <input
                      type="text"
                      value={formData.q14b_other_lang1 || ''}
                      onChange={(e) => {
                        const val = sanitizeName(e.target.value);
                        setFormData((prev) => ({
                          ...prev,
                          q14b_other_lang1: val,
                          q14c_other_lang2: val.trim() ? prev.q14c_other_lang2 : ''
                        }));
                      }}
                      placeholder="उदा. अंग्रेजी"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                      14(ग) अन्य ज्ञात भाषा 2
                    </label>
                    <input
                      type="text"
                      disabled={!formData.q14b_other_lang1 || !formData.q14b_other_lang1.trim()}
                      value={formData.q14c_other_lang2 || ''}
                      onChange={(e) => setFormData({ ...formData, q14c_other_lang2: sanitizeName(e.target.value) })}
                      placeholder={formData.q14b_other_lang1?.trim() ? 'उदा. संस्कृत / उर्दू' : 'पहले भाषा 1 दर्ज करें'}
                      className={`w-full px-3 py-2 border rounded-xl text-sm ${
                        formData.q14b_other_lang1?.trim()
                          ? 'border-slate-300 bg-white'
                          : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    />
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: साक्षरता एवं शिक्षा (प्र. 15 से 17) */}
          {activeTab === 2 && (
            <div className="space-y-3.5">
              {age < 7 ? (
                <div className="bg-slate-100 p-4 rounded-xl border border-slate-200 text-center text-slate-700">
                  <p className="font-bold text-xs">आयु 7 वर्ष से कम है ({age} वर्ष)</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    जनगणना नियमावली अनुसार 7 वर्ष से कम आयु के बच्चों हेतु साक्षरता एवं शिक्षा लागू नहीं होती।
                  </p>
                </div>
              ) : (
                <>
                  {/* Q.15 साक्षरता */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2">
                    <label className="block text-xs sm:text-sm font-bold text-slate-900">
                      प्र. 15(क) साक्षरता की स्थिति (7 वर्ष +)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormData({
                          ...formData,
                          q15a_literacy: 1,
                          q16_education_status: formData.q16_education_status === 9 ? 2 : formData.q16_education_status
                        })}
                        className={`py-2 rounded-lg font-bold text-xs border ${
                          formData.q15a_literacy === 1
                            ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        1 - साक्षर
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({
                          ...formData,
                          q15a_literacy: 2,
                          q15b_digital_literate: 2,
                          q16_education_status: 9, // 9 - कभी नहीं पढ़े
                          q17a_highest_education: 0
                        })}
                        className={`py-2 rounded-lg font-bold text-xs border ${
                          formData.q15a_literacy === 2
                            ? 'bg-amber-400 text-slate-900 border-amber-500 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        2 - निरक्षर
                      </button>
                    </div>

                    {formData.q15a_literacy === 1 && (
                      <div className="pt-2 border-t border-slate-100">
                        <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1">
                          प्र. 15(ख) क्या डिजिटल रूप से साक्षर हैं? (मोबाइल/कंप्यूटर संचालन)
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, q15b_digital_literate: 1 })}
                            className={`py-1.5 rounded-lg font-bold text-xs border ${
                              formData.q15b_digital_literate === 1
                                ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            1 - हाँ
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, q15b_digital_literate: 2 })}
                            className={`py-1.5 rounded-lg font-bold text-xs border ${
                              formData.q15b_digital_literate === 2
                                ? 'bg-slate-700 text-white border-slate-800'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            2 - नहीं
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Q.16 शिक्षा संस्थान */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-1">
                    <label className="block text-xs sm:text-sm font-bold text-slate-900">
                      प्र. 16 शैक्षणिक संस्थान में शिक्षा ग्रहण की स्थिति
                    </label>
                    <div className="relative">
                      <select
                        value={formData.q16_education_status}
                        onChange={(e) => setFormData({ ...formData, q16_education_status: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-sm sm:text-base focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                      >
                        <optgroup label="अगर पढ़ते हैं (वर्तमान में अध्ययनरत)">
                          {EDUCATION_STATUS_CODES.filter((ed) => ed.group === 'attending').map((ed) => (
                            <option key={ed.code} value={ed.code}>
                              {ed.label}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="अगर नहीं पढ़ते हैं">
                          {EDUCATION_STATUS_CODES.filter((ed) => ed.group === 'not_attending').map((ed) => (
                            <option key={ed.code} value={ed.code}>
                              {ed.label}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                    </div>
                    {formData.q15a_literacy === 2 && (
                      <p className="text-[11px] text-amber-800 font-semibold bg-amber-50 p-2 rounded-lg border border-amber-200 flex items-center gap-1.5 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>निरक्षर होने के कारण शैक्षणिक संस्थान स्वतः '9 - कभी नहीं पढ़े' सेट है।</span>
                      </p>
                    )}
                  </div>

                  {/* Q.17 उच्चतम शिक्षा स्तर */}
                  {formData.q15a_literacy === 1 && (
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2.5">
                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                          प्र. 17(क) उच्चतम शिक्षा स्तर (उत्तीर्ण)
                        </label>
                        <div className="relative">
                          <select
                            value={formData.q17a_highest_education}
                            onChange={(e) => setFormData({ ...formData, q17a_highest_education: Number(e.target.value) })}
                            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-sm sm:text-base focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                          >
                            {EDUCATION_LEVEL_CODES.map((el) => (
                              <option key={el.code} value={el.code}>
                                {el.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                        </div>
                      </div>

                      {/* Q.17(ख) विषय */}
                      {isClass11Plus && (
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                            प्र. 17(ख) विषय (कक्षा 11+ हेतु)
                          </label>
                          <div className="relative">
                            <select
                              value={formData.q17b_subject}
                              onChange={(e) => setFormData({ ...formData, q17b_subject: Number(e.target.value) })}
                              className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-sm sm:text-base focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                            >
                              <option value="">विषय चुनें</option>
                              {EDUCATION_SUBJECT_CODES.map((sub) => (
                                <option key={sub.code} value={sub.code}>
                                  {sub.label}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 3: कार्य एवं आर्थिक गतिविधि (प्र. 18 से 25 - Matching Official Census Flowchart) */}
          {activeTab === 3 && (
            <div className="space-y-3.5">
              {age < 7 ? (
                <div className="bg-slate-100 p-4 rounded-xl border border-slate-200 text-center text-slate-700">
                  <p className="font-bold text-xs">आयु 7 वर्ष से कम है</p>
                  <p className="text-xs text-slate-500 mt-0.5">बच्चों पर कार्य संबंधी प्रश्न लागू नहीं हैं।</p>
                </div>
              ) : (
                <>
                  {/* 1-टैप त्वरित कार्य प्रोफाइल (Speed Booster) */}
                  <div className="bg-gradient-to-r from-blue-50/90 via-slate-50 to-indigo-50/90 p-3 rounded-xl border border-blue-200/90 shadow-2xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#0B3B60] uppercase tracking-wide flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        1-टैप त्वरित कार्य प्रोफाइल (Speed Booster)
                      </span>
                      <span className="text-[10px] text-slate-500">प्र. 18-24 एक क्लिक में सेट करें</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q18_work_last_year: 1, // Main worker
                          q19_economic_activity: 1, // काश्तकार
                          q20_occupation: '',
                          q21_industry: '',
                          q22_worker_class: null,
                          q23_non_economic_activity: null,
                          q24_seeking_work: null
                        }))}
                        className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 border border-emerald-300 hover:border-emerald-500 rounded-lg text-xs font-bold text-emerald-950 shadow-2xs active:scale-95 transition-all flex items-center gap-1"
                      >
                        <span>🌾 किसान / काश्तकार</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q18_work_last_year: 1, // Main worker
                          q19_economic_activity: 2, // कृषि श्रमिक
                          q20_occupation: '',
                          q21_industry: '',
                          q22_worker_class: null,
                          q23_non_economic_activity: null,
                          q24_seeking_work: null
                        }))}
                        className="px-2.5 py-1.5 bg-white hover:bg-green-50 border border-green-300 hover:border-green-500 rounded-lg text-xs font-bold text-green-950 shadow-2xs active:scale-95 transition-all flex items-center gap-1"
                      >
                        <span>🚜 खेतीहर मजदूर</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q18_work_last_year: 4, // Non-worker
                          q19_economic_activity: null,
                          q20_occupation: '',
                          q21_industry: '',
                          q22_worker_class: null,
                          q23_non_economic_activity: 2, // गृह कार्य
                          q24_seeking_work: 3 // नहीं
                        }))}
                        className="px-2.5 py-1.5 bg-white hover:bg-indigo-50 border border-indigo-300 hover:border-indigo-500 rounded-lg text-xs font-bold text-indigo-950 shadow-2xs active:scale-95 transition-all flex items-center gap-1"
                      >
                        <span>🏠 गृहणी (गृह कार्य)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q18_work_last_year: 4, // Non-worker
                          q19_economic_activity: null,
                          q20_occupation: '',
                          q21_industry: '',
                          q22_worker_class: null,
                          q23_non_economic_activity: 1, // विद्यार्थी
                          q24_seeking_work: 3 // नहीं
                        }))}
                        className="px-2.5 py-1.5 bg-white hover:bg-blue-50 border border-blue-300 hover:border-blue-500 rounded-lg text-xs font-bold text-blue-950 shadow-2xs active:scale-95 transition-all flex items-center gap-1"
                      >
                        <span>📚 विद्यार्थी (छात्र)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q18_work_last_year: 4, // Non-worker
                          q19_economic_activity: null,
                          q20_occupation: '',
                          q21_industry: '',
                          q22_worker_class: null,
                          q23_non_economic_activity: 3, // आश्रित
                          q24_seeking_work: 3 // नहीं
                        }))}
                        className="px-2.5 py-1.5 bg-white hover:bg-amber-50 border border-amber-300 hover:border-amber-500 rounded-lg text-xs font-bold text-amber-950 shadow-2xs active:scale-95 transition-all flex items-center gap-1"
                      >
                        <span>👶 आश्रित / बुजुर्ग</span>
                      </button>
                    </div>
                  </div>

                  {/* Q.18 क्या आपने पिछले वर्ष के दौरान कभी कार्य किया? */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2">
                    <label className="block text-xs sm:text-sm font-bold text-slate-900">
                      प्र. 18 क्या आपने पिछले वर्ष के दौरान कभी कार्य किया?
                    </label>
                    <div className="relative">
                      <select
                        value={formData.q18_work_last_year}
                        onChange={(e) => setFormData({ ...formData, q18_work_last_year: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-xs sm:text-sm focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                      >
                        {WORK_LAST_YEAR_CODES.map((w) => (
                          <option key={w.code} value={w.code}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                    </div>

                    {/* Classification Info Badge */}
                    <div className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                      isMainWorker
                        ? 'bg-blue-50 text-[#0B3B60] border border-blue-200'
                        : isMarginalWorker
                        ? 'bg-amber-50 text-amber-900 border border-amber-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}>
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isMainWorker && 'दीर्घकालिक कर्मी (Main Worker) • प्र. 19-22 आर्थिक गतिविधि व कार्य विवरण'}
                        {workCategory === 2 && 'अल्पकालिक कर्मी (Marginal Worker 3-6 माह) • आर्थिक गतिविधि के साथ शेष समय की गैर-आर्थिक गतिविधि भी अनिवार्य'}
                        {workCategory === 3 && 'अर्ध-अल्पकालिक कर्मी (Marginal Worker < 3 माह) • आर्थिक गतिविधि के साथ शेष समय की गैर-आर्थिक गतिविधि भी अनिवार्य'}
                        {isNonWorker && 'गैर-कर्मी (Non-Worker) • प्र. 23 गैर-आर्थिक गतिविधि एवं प्र. 24 कार्य उपलब्धता'}
                      </span>
                    </div>
                  </div>

                  {/* ── BRANCH 1: आर्थिक गतिविधि (सभी कर्मियों कोड 1, 2, 3 हेतु) ── */}
                  {isWorker && (
                    <div className="space-y-3.5 bg-slate-50/70 p-3 sm:p-3.5 rounded-2xl border border-slate-200">
                      <div className="border-b border-slate-200 pb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
                          आर्थिक गतिविधि व कार्य विवरण (प्र. 19 से 22, 25)
                        </span>
                        <span className="text-[10px] bg-[#0B3B60] text-white px-2 py-0.5 rounded-full font-bold">
                          कर्मी कोड {workCategory}
                        </span>
                      </div>

                      {/* Q.19 आर्थिक गतिविधि की श्रेणी */}
                      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs space-y-1">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          प्र. 19 आर्थिक गतिविधि की श्रेणी
                        </label>
                        <div className="relative">
                          <select
                            value={formData.q19_economic_activity}
                            onChange={(e) => setFormData({ ...formData, q19_economic_activity: Number(e.target.value) })}
                            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-xs sm:text-sm focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                          >
                            {ECONOMIC_ACTIVITY_CODES.map((ea) => (
                              <option key={ea.code} value={ea.code}>
                                {ea.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                        </div>
                      </div>

                      {/* ── FLOWCHART ARROW: प्र. 20, 21, 22 केवल गैर-कृषि कोड 3 से 8 हेतु ── */}
                      {isNonAgriEconomicActivity ? (
                        <div className="space-y-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
                          <div className="border-b border-slate-100 pb-1">
                            <span className="text-[11px] font-bold text-slate-600">
                              गैर-कृषि कार्य विवरण (प्र. 20, 21, 22)
                            </span>
                          </div>

                          {/* Q.20 & Q.21 */}
                          <div className="space-y-2">
                            <div>
                              <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-0.5">
                                प्र. 20 व्यवसाय (वास्तविक कार्य का स्वरूप)
                              </label>
                              <input
                                type="text"
                                value={formData.q20_occupation}
                                onChange={(e) => setFormData({ ...formData, q20_occupation: sanitizeText(e.target.value) })}
                                placeholder="उदा. राजमिस्त्री, दुकानदार, शिक्षक, बुनकर, बढ़ई"
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs sm:text-sm bg-white font-medium"
                              />
                            </div>
                            <div>
                              <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-0.5">
                                प्र. 21 उद्योग, व्यापार या सेवा की प्रकृति
                              </label>
                              <input
                                type="text"
                                value={formData.q21_industry}
                                onChange={(e) => setFormData({ ...formData, q21_industry: sanitizeText(e.target.value) })}
                                placeholder="उदा. कपड़ा निर्माण, ईंट भट्ठा, फुटकर दुकान, निजी विद्यालय"
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs sm:text-sm bg-white font-medium"
                              />
                            </div>
                          </div>

                          {/* Q.22 कर्मी का वर्ग */}
                          <div className="space-y-1">
                            <label className="block text-xs sm:text-sm font-bold text-slate-900">
                              प्र. 22 कर्मी का वर्ग
                            </label>
                            <div className="relative">
                              <select
                                value={formData.q22_worker_class}
                                onChange={(e) => setFormData({ ...formData, q22_worker_class: Number(e.target.value) })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-xs sm:text-sm"
                              >
                                {WORKER_CLASS_CODES.map((wc) => (
                                  <option key={wc.code} value={wc.code}>
                                    {wc.label}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            {economicActivity === 1 ? 'कृषक (काश्तकार)' : 'कृषि श्रमिक (खेतीहर मजदूर)'} हेतु व्यवसाय, उद्योग व वर्ग स्वतः निर्धारित हैं (प्र. 20, 21, 22 लागू नहीं)।
                          </span>
                        </div>
                      )}

                      {/* Q.25 कार्यस्थल तक यात्रा — केवल अन्य कर्मी (कोड 4-8) हेतु */}
                      {isOtherWorker ? (
                        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <label className="block text-xs sm:text-sm font-bold text-slate-900">
                              प्र. 25 कार्यस्थल तक यात्रा का विवरण (अन्य कर्मी हेतु)
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  q25a_travel_distance_km: '0',
                                  q25b_travel_time_min: '0',
                                  q25c_travel_mode: 1
                                }));
                                if (errors.q25_travel) setErrors((prev) => ({ ...prev, q25_travel: undefined }));
                              }}
                              className="text-[10px] font-bold text-[#0B3B60] bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md active:scale-95 transition-all"
                            >
                              0 किमी • पैदल सेट करें
                            </button>
                          </div>

                          {/* 25(क) दूरी व समय (hh:mm) */}
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                                25(क) दूरी (किमी)
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={formData.q25a_travel_distance_km ?? ''}
                                onChange={(e) => {
                                  const distVal = sanitizeNumeric(e.target.value);
                                  setFormData((prev) => ({
                                    ...prev,
                                    q25a_travel_distance_km: distVal,
                                    q25c_travel_mode: distVal !== '' ? (prev.q25c_travel_mode || 1) : 0
                                  }));
                                  if (errors.q25_travel) setErrors((prev) => ({ ...prev, q25_travel: undefined }));
                                }}
                                placeholder="0, 5..."
                                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold font-mono"
                              />
                            </div>
                            {(() => {
                              const rawMin = formData.q25b_travel_time_min;
                              const hasMin = rawMin !== '' && rawMin !== null && rawMin !== undefined && !isNaN(Number(rawMin));
                              const totalMin = hasMin ? Math.max(0, Number(rawMin)) : 0;
                              const hrs = hasMin ? Math.floor(totalMin / 60) : '';
                              const mins = hasMin ? (totalMin % 60) : '';
                              return (
                                <>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                                      समय (घंटे hh)
                                    </label>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={2}
                                      value={hrs}
                                      onChange={(e) => {
                                        const h = Math.min(23, parseInt(sanitizeNumeric(e.target.value) || '0', 10));
                                        const m = hasMin ? (totalMin % 60) : 0;
                                        setFormData((prev) => ({ ...prev, q25b_travel_time_min: String(h * 60 + m) }));
                                        if (errors.q25_travel) setErrors((prev) => ({ ...prev, q25_travel: undefined }));
                                      }}
                                      placeholder="00"
                                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                                      समय (मिनट mm)
                                    </label>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={2}
                                      value={mins}
                                      onChange={(e) => {
                                        const m = Math.min(59, parseInt(sanitizeNumeric(e.target.value) || '0', 10));
                                        const h = hasMin ? Math.floor(totalMin / 60) : 0;
                                        setFormData((prev) => ({ ...prev, q25b_travel_time_min: String(h * 60 + m) }));
                                        if (errors.q25_travel) setErrors((prev) => ({ ...prev, q25_travel: undefined }));
                                      }}
                                      placeholder="00"
                                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold font-mono"
                                    />
                                  </div>
                                </>
                              );
                            })()}
                          </div>

                          {/* 25(ख) यात्रा का साधन (दूरी भरने के बाद सक्रिय, 0 किमी पर भी अनिवार्य) */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-800 mb-1">
                              प्र. 25(ख) कार्यस्थल तक यात्रा का साधन
                              {(formData.q25a_travel_distance_km === '' || formData.q25a_travel_distance_km === null || formData.q25a_travel_distance_km === undefined) && (
                                <span className="text-[10px] text-amber-700 font-normal ml-1">(पहले ऊपर दूरी लिखें)</span>
                              )}
                            </label>
                            <div className="relative">
                              <select
                                value={formData.q25c_travel_mode ?? ''}
                                disabled={formData.q25a_travel_distance_km === '' || formData.q25a_travel_distance_km === null || formData.q25a_travel_distance_km === undefined}
                                onChange={(e) => {
                                  setFormData({ ...formData, q25c_travel_mode: e.target.value === '' ? '' : Number(e.target.value) });
                                  if (errors.q25_travel) setErrors((prev) => ({ ...prev, q25_travel: undefined }));
                                }}
                                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-xs sm:text-sm disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                              >
                                <option value="">-- यात्रा का साधन चुनें --</option>
                                {COMMUTE_MODE_CODES
                                  .filter((cm) => cm.code >= 1 || Number(formData.q25c_travel_mode) === 0)
                                  .map((cm) => (
                                    <option key={cm.code} value={cm.code}>
                                      {cm.label}
                                    </option>
                                  ))}
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                            </div>
                          </div>

                          {errors.q25_travel && (
                            <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{errors.q25_travel}</span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-[11px] text-slate-600">
                          आधिकारिक नियम: <strong>प्र. 25 (कार्यस्थल तक यात्रा)</strong> केवल "अन्य कर्मी (कोड 4–8)" के लिए लागू है (काश्तकार, खेतिहर मजदूर व पारिवारिक उद्योग कर्मी हेतु नहीं)।
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── BRANCH 2: गैर-आर्थिक गतिविधि व कार्य उपलब्धता (कोड 2, 3 एवं 4 हेतु) ── */}
                  {requiresNonEconomicActivity && (
                    <div className={`space-y-3 p-3.5 rounded-2xl border ${
                      isMarginalWorker
                        ? 'bg-amber-50/70 border-amber-300 shadow-xs'
                        : 'bg-white border-slate-200/90 shadow-sm'
                    }`}>
                      <div className="border-b border-amber-200/60 pb-1.5 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${isMarginalWorker ? 'bg-amber-500' : 'bg-[#0B3B60]'}`} />
                          {isMarginalWorker
                            ? 'शेष वर्ष की गैर-आर्थिक गतिविधि व कार्य उपलब्धता (प्र. 23 व 24)'
                            : 'गैर-आर्थिक गतिविधि एवं कार्य उपलब्धता (प्र. 23 व 24)'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                          {isMarginalWorker ? 'अल्पकालिक कर्मी हेतु' : 'गैर-कर्मी हेतु'}
                        </span>
                      </div>

                      {/* Q.23 गैर-आर्थिक गतिविधि */}
                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          प्र. 23 गैर-आर्थिक गतिविधि
                        </label>
                        <div className="relative">
                          <select
                            value={formData.q23_non_economic_activity}
                            onChange={(e) => setFormData({ ...formData, q23_non_economic_activity: Number(e.target.value) })}
                            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-xs sm:text-sm focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                          >
                            {NON_ECONOMIC_ACTIVITY_CODES.map((ne) => (
                              <option key={ne.code} value={ne.code}>
                                {ne.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                        </div>
                      </div>

                      {/* Q.24 काम की तलाश में या काम के लिए उपलब्ध */}
                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          प्र. 24 काम की खोज में अथवा काम के लिए उपलब्ध <span className="text-red-600">*</span>
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { code: 1, label: '1 - पूर्णकालिक' },
                            { code: 2, label: '2 - अंशकालिक' },
                            { code: 3, label: '3 - नहीं' }
                          ].map((item) => (
                            <button
                              key={item.code}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, q24_seeking_work: item.code });
                                if (errors.q24_seeking_work) setErrors((prev) => ({ ...prev, q24_seeking_work: undefined }));
                              }}
                              className={`py-2 rounded-lg font-bold text-xs border transition-all ${
                                formData.q24_seeking_work === item.code
                                  ? 'bg-[#0B3B60] text-white border-[#072F5F] shadow-xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                        {errors.q24_seeking_work && (
                          <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.q24_seeking_work}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 4: जन्म, प्रवास एवं पता (प्र. 26 से 30) */}
          {activeTab === 4 && (
            <div className="space-y-3.5">
              {/* Quick Preset Banner for Local Resident */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-3 rounded-xl flex items-center justify-between gap-2 shadow-xs">
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#0B3B60]">
                    ✓ जन्म से {currentVillageName ? `इसी गांव (${currentVillageName})` : 'इसी गांव/स्थान'} पर स्थायी निवासी
                  </p>
                  <p className="text-[11px] text-slate-600">
                    प्र. 26 व 27 '{currentVillageName || 'यहीं'}', प्रवास लागू नहीं, व पता स्वतः सेट करें
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const vName = currentVillageName || 'इसी गांव में';
                    setFormData((prev) => ({
                      ...prev,
                      q26_birth_place_type: 'here',
                      q26_birth_state: currentStateName,
                      q26_birth_district: currentDistrictName,
                      q26_birth_village: vName,
                      q26_birth_place_details: formatBirthplace(currentStateName, currentDistrictName, vName),
                      q27_last_residence_type: 'here',
                      q27_last_residence_state: currentStateName,
                      q27_last_residence_district: currentDistrictName,
                      q27_last_residence_village: vName,
                      q27_last_residence_details: formatBirthplace(currentStateName, currentDistrictName, vName),
                      q28_migration_reason: '',
                      q29_residence_duration_years: '',
                      q30_permanent_address_same: true,
                      q30_permanent_address: headMember?.q30_permanent_address || prev.q30_permanent_address || ''
                    }));
                  }}
                  className="px-3.5 py-1.5 bg-[#0B3B60] hover:bg-[#072F5F] text-white rounded-lg text-xs font-bold shrink-0 shadow-xs active:scale-95 transition-all"
                >
                  1-टैप सेट करें
                </button>
              </div>

              {/* Q.26 जन्म स्थान */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-900">
                  प्र. 26 जन्म स्थान (राज्य / जिला / गाँव)
                </label>

                {/* पिता का जन्म स्थान (मायका) 1-टैप सजेशन बैनर */}
                {(formData.q11_father_birth_village || formData.q11_father_birthplace) && (
                  <div className="bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border border-purple-200 p-2.5 rounded-xl flex items-center justify-between gap-2 shadow-2xs">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>पिता का जन्म स्थान (मायका) से 1-टैप भरें</span>
                      </p>
                      <p className="text-[11px] text-purple-700 truncate mt-0.5 font-medium">
                        {formData.q11_father_birth_village ? `${formData.q11_father_birth_village}, ` : ''}
                        {formData.q11_father_birth_district || ''} ({formData.q11_father_birth_state || 'उत्तर प्रदेश'})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyFatherBirthplaceToQ26}
                      className="px-2.5 py-1.5 bg-purple-700 hover:bg-purple-800 active:scale-95 text-white rounded-lg text-xs font-bold shrink-0 shadow-xs transition-all"
                    >
                      लागू करें ✓
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { code: 'here', label: currentVillageName ? `1 - इसी गांव में (${currentVillageName})` : '1 - इसी गांव में' },
                    { code: 'india', label: '2 - भारत में अन्यत्र' },
                    { code: 'outside', label: '3 - भारत के बाहर' }
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setFormData((prev) => {
                        if (item.code === 'outside') {
                          return {
                            ...prev,
                            q26_birth_place_type: 'outside',
                            q26_birth_state: 'भारत के बाहर (Outside India)',
                            q26_birth_district: prev.q26_birth_state === 'भारत के बाहर (Outside India)' ? (prev.q26_birth_district || 'नेपाल') : 'नेपाल',
                            q26_birth_village: '',
                            q26_birth_place_details: formatBirthplace('भारत के बाहर (Outside India)', prev.q26_birth_state === 'भारत के बाहर (Outside India)' ? (prev.q26_birth_district || 'नेपाल') : 'नेपाल', '')
                          };
                        }
                        if (item.code === 'india') {
                          const st = prev.q26_birth_state === 'भारत के बाहर (Outside India)' ? currentStateName : (prev.q26_birth_state || currentStateName);
                          const dist = prev.q26_birth_state === 'भारत के बाहर (Outside India)' ? (getDistrictsForState(st)[0] || currentDistrictName) : (prev.q26_birth_district || currentDistrictName);
                          return {
                            ...prev,
                            q26_birth_place_type: 'india',
                            q26_birth_state: st,
                            q26_birth_district: dist,
                            q26_birth_place_details: formatBirthplace(st, dist, prev.q26_birth_village)
                          };
                        }
                        const vName = currentVillageName || 'इसी गांव में';
                        return {
                          ...prev,
                          q26_birth_place_type: 'here',
                          q26_birth_state: currentStateName,
                          q26_birth_district: currentDistrictName,
                          q26_birth_village: vName,
                          q26_birth_place_details: formatBirthplace(currentStateName, currentDistrictName, vName)
                        };
                      })}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold min-h-[42px] border ${
                        formData.q26_birth_place_type === item.code
                          ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {formData.q26_birth_place_type === 'here' && (
                  <div className="pt-1.5 flex items-center justify-between bg-emerald-50/70 border border-emerald-200 p-2.5 rounded-xl text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-bold text-emerald-950 truncate">
                        जन्म स्थान: <span className="underline decoration-emerald-400 font-extrabold">{formData.q26_birth_village || currentVillageName || 'स्थानीय गाँव'}</span>, {formData.q26_birth_district || currentDistrictName} ({formData.q26_birth_state || currentStateName})
                      </span>
                    </div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md shrink-0">
                      गणना स्थल
                    </span>
                  </div>
                )}

                {formData.q26_birth_place_type === 'outside' && (
                  <div className="pt-2 border-t border-slate-200 space-y-2 bg-slate-50/70 p-2.5 rounded-xl">
                    {renderCountrySelector(formData.q26_birth_district, (country) => {
                      setFormData((prev) => ({
                        ...prev,
                        q26_birth_place_type: 'outside',
                        q26_birth_state: 'भारत के बाहर (Outside India)',
                        q26_birth_district: country,
                        q26_birth_village: '',
                        q26_birth_place_details: formatBirthplace('भारत के बाहर (Outside India)', country, '')
                      }));
                    })}
                  </div>
                )}

                {formData.q26_birth_place_type === 'india' && (
                  <div className="pt-2 border-t border-slate-200 space-y-2.5 bg-slate-50/70 p-2.5 rounded-xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* राज्य */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                          1. राज्य (State)
                        </label>
                        <SearchableSelect
                          options={INDIAN_STATES}
                          value={formData.q26_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)'}
                          onChange={(newState) => {
                            const availableDistricts = getDistrictsForState(newState);
                            const newDistrict = availableDistricts[0] || '';
                            setFormData({
                              ...formData,
                              q26_birth_state: newState,
                              q26_birth_district: newDistrict,
                              q26_birth_place_details: formatBirthplace(newState, newDistrict, formData.q26_birth_village)
                            });
                          }}
                          placeholder="-- राज्य चुनें --"
                          searchPlaceholder="राज्य खोजें (UP, Rajasthan...)..."
                        />
                      </div>

                      {/* जिला (राज्य के अनुसार फ़िल्टर) */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                          2. जिला (District - राज्य आधारित)
                        </label>
                        <SearchableSelect
                          options={getDistrictsForState(formData.q26_birth_state || 'उत्तर प्रदेश (Uttar Pradesh)')}
                          value={formData.q26_birth_district || ''}
                          onChange={(newDistrict) => {
                            setFormData({
                              ...formData,
                              q26_birth_district: newDistrict,
                              q26_birth_place_details: formatBirthplace(formData.q26_birth_state, newDistrict, formData.q26_birth_village)
                            });
                          }}
                          placeholder="-- जिला चुनें --"
                          searchPlaceholder="जिला खोजें (Mathura, Alwar...)..."
                        />
                      </div>
                    </div>

                    {/* गाँव / कस्बा / तहसील */}
                    <div>
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="block text-[11px] font-bold text-slate-700">
                          3. गाँव / कस्बा / तहसील (Village / Town)
                        </label>
                        {formData.q26_birth_place_details && (
                          <span className="text-[10px] text-[#0B3B60] font-bold bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded truncate max-w-[200px]">
                            {formData.q26_birth_place_details}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={formData.q26_birth_village || ''}
                        onChange={(e) => handleBirthVillageChange(sanitizeText(e.target.value))}
                        placeholder="उदा. सादाबाद, राया, बरसाना, छाता, गोवर्धन"
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-800 font-medium"
                      />

                      {/* Sync to Q.27 Toggle */}
                      <div className="pt-1.5 mt-1 border-t border-slate-200/60 flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={syncBirthToResidence}
                            onChange={(e) => setSyncBirthToResidence(e.target.checked)}
                            className="w-3.5 h-3.5 text-[#0B3B60] rounded border-slate-300 focus:ring-[#0B3B60]"
                          />
                          <span className="text-[11px] font-bold text-slate-800">
                            ⚡ पूर्व निवास (प्र. 27) भी यही गाँव स्वतः रखें
                          </span>
                        </label>
                        {isBahu && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-extrabold shrink-0">
                            पुत्रवधू हेतु
                          </span>
                        )}
                      </div>

                      {/* Recent Villages Chips */}
                      {recentVillages.length > 0 && (
                        <div className="mt-1.5">
                          <span className="text-[10px] font-bold text-amber-900 flex items-center gap-1 mb-0.5">
                            ★ हाल ही में प्रयुक्त गाँव (1-टैप):
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {recentVillages.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => handleBirthVillageChange(chip)}
                                className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-md transition-colors"
                              >
                                ★ {chip}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Mathura Village suggestion chips */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {currentVillageName && (
                          <button
                            type="button"
                            onClick={() => handleBirthVillageChange(currentVillageName)}
                            className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 border border-blue-300 hover:bg-blue-100 text-[#0B3B60] rounded-md transition-colors"
                          >
                            📍 {currentVillageName} (वर्तमान गांव)
                          </button>
                        )}
                        {LOCAL_VILLAGE_SUGGESTIONS.filter((chip) => !chip.includes('Here') && chip !== currentVillageName).slice(0, 7).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => handleBirthVillageChange(chip)}
                            className="px-2 py-0.5 text-[10px] font-semibold bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-700 rounded-md transition-colors"
                          >
                            + {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Q.27 पूर्व निवास स्थान */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 27 पूर्व निवास स्थान (Last Residence)
                  </label>
                  {isBahu && (
                    <span className="text-[10px] bg-indigo-50 border border-indigo-200 text-[#0B3B60] px-2 py-0.5 rounded-full font-bold">
                      पुत्रवधू / ससुराल प्रवास
                    </span>
                  )}
                </div>

                {/* 1-टैप जन्म स्थान ➔ पूर्व निवास कॉपी बैनर */}
                {formData.q26_birth_place_type !== 'here' && (
                  <div className="bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-200 p-2.5 rounded-xl flex items-center justify-between gap-2 shadow-2xs">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B3B60] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>जन्म स्थान ही पूर्व निवास है (विवाह उपरांत प्रवास)</span>
                      </p>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5 font-medium">
                        {formData.q26_birth_village ? `${formData.q26_birth_village}, ` : ''}{formData.q26_birth_district || ''}, {formData.q26_birth_state || ''}
                        {durationSinceMarriage !== '' ? ` • कारण: विवाह (4) • अवधि: ${durationSinceMarriage} वर्ष` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyBirthplaceToLastResidence}
                      className="px-2.5 py-1.5 bg-[#0B3B60] hover:bg-[#072F5F] text-white rounded-lg text-xs font-bold shrink-0 shadow-xs active:scale-95 transition-all"
                    >
                      1-टैप सेट करें ✓
                    </button>
                  </div>
                )}

                {/* 1-टैप पिता का जन्म स्थान (मायका) ➔ पूर्व निवास कॉपी बैनर */}
                {(formData.q11_father_birth_village || formData.q11_father_birthplace) && (
                  <div className="bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border border-purple-200 p-2.5 rounded-xl flex items-center justify-between gap-2 shadow-2xs">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>पिता का गाँव ही पूर्व निवास (मायका प्रवास)</span>
                      </p>
                      <p className="text-[11px] text-purple-700 truncate mt-0.5 font-medium">
                        {formData.q11_father_birth_village ? `${formData.q11_father_birth_village}, ` : ''}
                        {formData.q11_father_birth_district || ''} ({formData.q11_father_birth_state || 'उत्तर प्रदेश'})
                        {durationSinceMarriage !== '' ? ` • कारण: विवाह (4) • अवधि: ${durationSinceMarriage} वर्ष` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyFatherBirthplaceToQ27}
                      className="px-2.5 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-bold shrink-0 shadow-xs active:scale-95 transition-all"
                    >
                      1-टैप सेट करें ✓
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {[
                    { code: 'here', label: currentVillageName ? `1 - जन्म से यहीं (${currentVillageName})` : '1 - जन्म से यहीं' },
                    { code: 'rural', label: '2 - अन्य ग्रामीण' },
                    { code: 'urban', label: '3 - अन्य शहरी' },
                    { code: 'outside', label: '4 - भारत के बाहर' }
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => {
                          const next = { ...prev, q27_last_residence_type: item.code };
                          if (item.code === 'here') {
                            const vName = currentVillageName || 'इसी गांव में';
                            next.q27_last_residence_state = currentStateName;
                            next.q27_last_residence_district = currentDistrictName;
                            next.q27_last_residence_village = vName;
                            next.q27_last_residence_details = formatBirthplace(currentStateName, currentDistrictName, vName);
                            next.q28_migration_reason = '';
                            next.q29_residence_duration_years = '';
                          }
                          if (item.code === 'rural') next.q27b_rural_urban = 1;
                          if (item.code === 'urban') next.q27b_rural_urban = 2;
                          if (item.code === 'outside') {
                            const c = prev.q27_last_residence_state === 'भारत के बाहर (Outside India)' ? (prev.q27_last_residence_district || 'नेपाल') : 'नेपाल';
                            next.q27_last_residence_state = 'भारत के बाहर (Outside India)';
                            next.q27_last_residence_district = c;
                            next.q27_last_residence_village = '';
                            next.q27_last_residence_details = formatBirthplace('भारत के बाहर (Outside India)', c, '');
                          } else if (item.code !== 'here' && prev.q27_last_residence_state === 'भारत के बाहर (Outside India)') {
                            next.q27_last_residence_state = currentStateName;
                            next.q27_last_residence_district = currentDistrictName;
                            next.q27_last_residence_details = formatBirthplace(currentStateName, currentDistrictName, prev.q27_last_residence_village);
                          }
                          if (item.code !== 'here') {
                            if (!next.q28_migration_reason && (isBahu || isMarriedFemale)) {
                              next.q28_migration_reason = 4; // विवाह
                            }
                            const calcDur = getCalculatedResidenceDuration(next, marriageYear);
                            if (calcDur !== null && (next.q29_residence_duration_years === '' || next.q29_residence_duration_years === undefined || next.q29_residence_duration_years === null)) {
                              next.q29_residence_duration_years = String(calcDur);
                            }
                          }
                          return next;
                        });
                      }}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold min-h-[42px] border ${
                        formData.q27_last_residence_type === item.code
                          ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {formData.q27_last_residence_type === 'here' && (
                  <div className="pt-1.5 flex items-center justify-between bg-emerald-50/70 border border-emerald-200 p-2.5 rounded-xl text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-bold text-emerald-950 truncate">
                        पूर्व निवास: <span className="underline decoration-emerald-400 font-extrabold">{formData.q27_last_residence_village || currentVillageName || 'स्थानीय गाँव'}</span> (जन्म से यहीं स्थायी निवासी, कोई पूर्व प्रवास नहीं)
                      </span>
                    </div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md shrink-0">
                      स्थानीय निवासी
                    </span>
                  </div>
                )}

                {formData.q27_last_residence_type !== 'here' && (
                  <div className="pt-2 border-t border-slate-200 space-y-2.5 bg-slate-50/70 p-2.5 rounded-xl">
                    {formData.q27_last_residence_type === 'outside' ? (
                      renderCountrySelector(formData.q27_last_residence_district, (country) => {
                        setFormData((prev) => ({
                          ...prev,
                          q27_last_residence_type: 'outside',
                          q27_last_residence_state: 'भारत के बाहर (Outside India)',
                          q27_last_residence_district: country,
                          q27_last_residence_village: '',
                          q27_last_residence_details: formatBirthplace('भारत के बाहर (Outside India)', country, '')
                        }));
                      })
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {/* पूर्व निवास राज्य */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                            1. पूर्व निवास राज्य
                          </label>
                          <SearchableSelect
                            options={INDIAN_STATES}
                            value={formData.q27_last_residence_state || 'उत्तर प्रदेश (Uttar Pradesh)'}
                            onChange={(newState) => {
                              const availableDistricts = getDistrictsForState(newState);
                              const newDistrict = availableDistricts[0] || '';
                              setFormData({
                                ...formData,
                                q27_last_residence_state: newState,
                                q27_last_residence_district: newDistrict,
                                q27_last_residence_details: formatBirthplace(newState, newDistrict, formData.q27_last_residence_village)
                              });
                            }}
                            placeholder="-- राज्य चुनें --"
                            searchPlaceholder="राज्य खोजें (UP, Rajasthan...)..."
                          />
                        </div>

                        {/* पूर्व निवास जिला */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                            2. पूर्व निवास जिला (राज्य आधारित)
                          </label>
                          <SearchableSelect
                            options={getDistrictsForState(formData.q27_last_residence_state || 'उत्तर प्रदेश (Uttar Pradesh)')}
                            value={formData.q27_last_residence_district || ''}
                            onChange={(newDistrict) => {
                              setFormData({
                                ...formData,
                                q27_last_residence_district: newDistrict,
                                q27_last_residence_details: formatBirthplace(formData.q27_last_residence_state, newDistrict, formData.q27_last_residence_village)
                              });
                            }}
                            placeholder="-- जिला चुनें --"
                            searchPlaceholder="जिला खोजें (Mathura, Alwar...)..."
                          />
                        </div>
                      </div>
                    )}

                    {/* गाँव / कस्बा */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                        3. गाँव / कस्बा / तहसील
                      </label>
                      <input
                        type="text"
                        value={formData.q27_last_residence_village || ''}
                        onChange={(e) => {
                          const vName = sanitizeText(e.target.value);
                          setFormData({
                            ...formData,
                            q27_last_residence_village: vName,
                            q27_last_residence_details: formatBirthplace(formData.q27_last_residence_state, formData.q27_last_residence_district, vName)
                          });
                        }}
                        placeholder="उदा. आगरा, अलीगढ़, हाथरस, मथुरा"
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-800 font-medium"
                      />

                      {/* Suggestion Chips */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {formData.q26_birth_village && (
                          <button
                            type="button"
                            onClick={() => {
                              const vName = formData.q26_birth_village;
                              setFormData((prev) => ({
                                ...prev,
                                q27_last_residence_village: vName,
                                q27_last_residence_details: formatBirthplace(prev.q27_last_residence_state, prev.q27_last_residence_district, vName)
                              }));
                            }}
                            className="px-2 py-0.5 text-[10px] font-bold bg-sky-100 hover:bg-sky-200 border border-sky-300 text-[#0B3B60] rounded-md transition-colors"
                          >
                            ★ जन्म स्थान वाला: {formData.q26_birth_village}
                          </button>
                        )}
                        {recentVillages.filter(v => v !== formData.q26_birth_village).slice(0, 4).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                q27_last_residence_village: chip,
                                q27_last_residence_details: formatBirthplace(prev.q27_last_residence_state, prev.q27_last_residence_district, chip)
                              }));
                            }}
                            className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-md transition-colors"
                          >
                            ★ {chip}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                        27(ख) पूर्व निवास के समय वह क्षेत्र था:
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, q27b_rural_urban: 1 })}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                            (formData.q27b_rural_urban || 1) === 1
                              ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          1 - ग्रामीण
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, q27b_rural_urban: 2 })}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                            formData.q27b_rural_urban === 2
                              ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          2 - शहरी
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          प्र. 28 स्थान परिवर्तन का कारण
                        </label>
                        {(isBahu || isMarriedFemale) && (
                          <span className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            विवाह (कोड 4) अनुशंसित
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <select
                          value={formData.q28_migration_reason || ((isBahu || (isMarriedFemale && formData.q27_last_residence_type !== 'here')) ? 4 : '')}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setFormData((prev) => {
                              const next = { ...prev, q28_migration_reason: val };
                              if (val === 4) {
                                const calcDur = getCalculatedResidenceDuration(next, marriageYear);
                                if (calcDur !== null) {
                                  next.q29_residence_duration_years = String(calcDur);
                                }
                              }
                              return next;
                            });
                          }}
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 bg-white appearance-none pr-8 text-sm sm:text-base focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                        >
                          <option value="">कारण चुनें</option>
                          {MIGRATION_REASON_CODES
                            .filter((mr) => Number(formData.q5_marital_status) >= 2 || mr.code !== 4 || Number(formData.q28_migration_reason) === 4)
                            .map((mr) => (
                            <option key={mr.code} value={mr.code}>
                              {mr.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs sm:text-sm font-bold text-slate-900">
                          प्र. 29 यहाँ रहने की अवधि (पूर्ण वर्ष)
                        </label>
                        {calcDuration !== null && (
                          <span className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-emerald-600" />
                            विवाह अनुसार स्वतः गणना: {calcDuration} वर्ष
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formData.q29_residence_duration_years !== '' && formData.q29_residence_duration_years !== undefined
                            ? formData.q29_residence_duration_years 
                            : (calcDuration !== null ? String(calcDuration) : '')}
                          onChange={(e) => setFormData({ ...formData, q29_residence_duration_years: sanitizeNumeric(e.target.value) })}
                          placeholder="वर्ष (1 से कम = 0)"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm bg-white font-bold pr-28 focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60]"
                        />
                        {calcDuration !== null && String(formData.q29_residence_duration_years) !== String(calcDuration) && (
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, q29_residence_duration_years: String(calcDuration) }))}
                            className="absolute right-2 top-2 text-[10px] font-bold text-[#0B3B60] bg-blue-50 border border-blue-200 hover:bg-blue-100 px-2 py-0.5 rounded-md transition-all active:scale-95"
                          >
                            विवाह अनुसार ({calcDuration} वर्ष)
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        (नोट: विवाह उपरांत ससुराल में रहने की कुल पूर्ण वर्ष अवधि। यदि 1 वर्ष से कम हुआ है तो 0 लिखें)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Q.30 स्थायी निवास का पता */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2.5">
                <span className="text-xs sm:text-sm font-bold text-slate-900 block">प्र. 30 स्थायी निवास स्थान का पता</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.q30_permanent_address_same}
                    onChange={(e) => setFormData({ ...formData, q30_permanent_address_same: e.target.checked })}
                    className="w-4 h-4 rounded text-[#0B3B60] focus:ring-[#0B3B60]"
                  />
                  <span className="text-xs font-semibold text-slate-700">परिवार के मुखिया के समान पता</span>
                </label>

                {!formData.q30_permanent_address_same && (
                  <div className="space-y-2.5 pt-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-0.5">राज्य / देश जोड़ें</label>
                        <SearchableSelect
                          options={['भारत के बाहर (Outside India)', ...INDIAN_STATES]}
                          value={INDIAN_STATES.find((s) => (formData.q30_permanent_address || '').includes(s)) || ((formData.q30_permanent_address || '').includes('भारत के बाहर') ? 'भारत के बाहर (Outside India)' : 'उत्तर प्रदेश (Uttar Pradesh)')}
                          onChange={(selState) => {
                            const cur = formData.q30_permanent_address || '';
                            const baseAddr = cur.split(',')[0]?.trim();
                            if (selState === 'भारत के बाहर (Outside India)') {
                              setFormData({ ...formData, q30_permanent_address: formatBirthplace(selState, 'नेपाल', baseAddr) });
                            } else {
                              const defDist = getDistrictsForState(selState)[0] || '';
                              setFormData({ ...formData, q30_permanent_address: formatBirthplace(selState, defDist, baseAddr) });
                            }
                          }}
                          placeholder="-- राज्य चुनें --"
                          searchPlaceholder="राज्य खोजें या भारत के बाहर..."
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-0.5">जिला / देश जोड़ें</label>
                        {(formData.q30_permanent_address || '').includes('भारत के बाहर') ? (
                          <SearchableSelect
                            options={OUTSIDE_INDIA_COUNTRY_CODES}
                            value={OUTSIDE_INDIA_COUNTRY_CODES.find((c) => (formData.q30_permanent_address || '').includes(c)) || 'नेपाल'}
                            onChange={(selCountry) => {
                              setFormData({ ...formData, q30_permanent_address: formatBirthplace('भारत के बाहर (Outside India)', selCountry, '') });
                            }}
                            placeholder="-- देश चुनें --"
                            searchPlaceholder="देश खोजें..."
                          />
                        ) : (
                          <SearchableSelect
                            options={getDistrictsForState(INDIAN_STATES.find((s) => (formData.q30_permanent_address || '').includes(s)) || 'उत्तर प्रदेश (Uttar Pradesh)')}
                            value={(() => {
                              const st = INDIAN_STATES.find((s) => (formData.q30_permanent_address || '').includes(s)) || 'उत्तर प्रदेश (Uttar Pradesh)';
                              return getDistrictsForState(st).find((d) => (formData.q30_permanent_address || '').includes(d)) || '';
                            })()}
                            onChange={(selDist) => {
                              const st = INDIAN_STATES.find((s) => (formData.q30_permanent_address || '').includes(s)) || 'उत्तर प्रदेश (Uttar Pradesh)';
                              const curParts = (formData.q30_permanent_address || '').split(',').map((p) => p.trim()).filter((p) => p && p !== st && !getDistrictsForState(st).includes(p));
                              setFormData({ ...formData, q30_permanent_address: formatBirthplace(st, selDist, curParts.join(', ')) });
                            }}
                            placeholder="-- जिला चुनें --"
                            searchPlaceholder="जिला खोजें..."
                          />
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-0.5">पूर्ण पता (मकान / गाँव / जिला / राज्य)</label>
                      <textarea
                        rows={2}
                        value={formData.q30_permanent_address}
                        onChange={(e) => setFormData({ ...formData, q30_permanent_address: sanitizeText(e.target.value) })}
                        placeholder="गाँव/मोहल्ला, जिला, राज्य लिखें या ऊपर से चुनें"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm bg-white font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: प्रजनन विवरण (प्र. 31 से 33) */}
          {isFemale && isMarriedOrEver && activeTab === (tabs.findIndex(t => t.id === 'fertility')) && (
            <div className="space-y-3.5 bg-amber-50/70 p-3.5 rounded-xl border border-amber-200 shadow-sm">
              <div className="text-xs sm:text-sm font-bold text-slate-900 border-b border-amber-300 pb-1 flex items-center justify-between">
                <span>प्रजनन संबंधी विवरण (केवल कभी-विवाहित महिलाओं हेतु)</span>
              </div>

              {/* Fast 1-Tap Action Helpers */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({
                    ...prev,
                    q31_children_ever_born_female: 0,
                    q31_children_ever_born_male: 0,
                    q32_children_surviving_female: 0,
                    q32_children_surviving_male: 0,
                    q33_children_born_last_year_female: 0,
                    q33_children_born_last_year_male: 0
                  }))}
                  className="py-2 px-2.5 bg-white hover:bg-slate-50 border border-amber-300 rounded-xl text-xs font-bold text-amber-950 shadow-xs active:scale-95 transition-all text-center flex items-center justify-center gap-1"
                >
                  <span>🚫 0 संतान (कोई नहीं)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({
                    ...prev,
                    q31_children_ever_born_female: Number(prev.q32_children_surviving_female) || 0,
                    q31_children_ever_born_male: Number(prev.q32_children_surviving_male) || 0,
                    q33_children_born_last_year_female: prev.q33_children_born_last_year_female || 0,
                    q33_children_born_last_year_male: prev.q33_children_born_last_year_male || 0
                  }))}
                  className="py-2 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all text-center flex items-center justify-center gap-1"
                >
                  <span>✓ सभी जीवित हैं (Q.31 से कॉपी)</span>
                </button>
              </div>

              {/* Q.31 वर्तमान में जीवित संतानें (Matching Official Schedule Col 31) */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 31 वर्तमान में जीवित संतानें (Surviving Children)
                  </label>
                  <span className="text-[10px] text-slate-500 font-medium">अनुसूची स्तम्भ 31</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-600 font-semibold">पुत्री (कन्याएँ)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.q32_children_surviving_female}
                      onChange={(e) => setFormData({ ...formData, q32_children_surviving_female: sanitizeNumeric(e.target.value) })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 font-semibold">पुत्र (बालक)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.q32_children_surviving_male}
                      onChange={(e) => setFormData({ ...formData, q32_children_surviving_male: sanitizeNumeric(e.target.value) })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                    />
                  </div>
                </div>
                {errors.q32_children_surviving && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">{errors.q32_children_surviving}</p>
                )}
              </div>

              {/* Q.32 कभी जीवित जन्मी कुल संतानें (Matching Official Schedule Col 32) */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 32 कभी जीवित जन्मी कुल संतानें (Children Ever Born Alive)
                  </label>
                  <span className="text-[10px] text-slate-500 font-medium">अनुसूची स्तम्भ 32</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-600 font-semibold">पुत्री (कन्याएँ)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.q31_children_ever_born_female}
                      onChange={(e) => setFormData({ ...formData, q31_children_ever_born_female: sanitizeNumeric(e.target.value) })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 font-semibold">पुत्र (बालक)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.q31_children_ever_born_male}
                      onChange={(e) => setFormData({ ...formData, q31_children_ever_born_male: sanitizeNumeric(e.target.value) })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Q.33 पिछले 1 वर्ष में जन्मी संतानें (केवल वर्तमान में विवाहित महिला हेतु) */}
              <div className={`p-3 rounded-lg border shadow-sm space-y-1.5 ${
                Number(formData.q5_marital_status) === 2
                  ? 'bg-white border-slate-200'
                  : 'bg-slate-100 border-slate-200 opacity-85'
              }`}>
                <div className="flex items-center justify-between">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 33 पिछले 1 वर्ष में जीवित जन्मी संतानें
                  </label>
                  <span className="text-[10px] text-slate-500 font-medium">अनुसूची स्तम्भ 33</span>
                </div>
                {Number(formData.q5_marital_status) === 2 ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-600 font-semibold">पुत्री</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formData.q33_children_born_last_year_female}
                        onChange={(e) => setFormData({ ...formData, q33_children_born_last_year_female: sanitizeNumeric(e.target.value) })}
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 font-semibold">पुत्र</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formData.q33_children_born_last_year_male}
                        onChange={(e) => setFormData({ ...formData, q33_children_born_last_year_male: sanitizeNumeric(e.target.value) })}
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-600 font-medium">
                    आधिकारिक नियम: यह प्रश्न केवल वर्तमान में विवाहित महिलाओं (कोड 2) के लिए लागू है। (विधवा/तलाकशुदा/अलग पर लागू नहीं)
                  </p>
                )}
                {errors.q33_children_born_last_year && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">{errors.q33_children_born_last_year}</p>
                )}
              </div>
            </div>
          )}

          {/* TAB: पहचान पत्र व बैंक (प्र. 34 से 40) */}
          {activeTab === tabs.length - 1 && (
            <div className="space-y-3.5">
              {/* Q.34 कोविड टीका & Q.35 बैंक खाता */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                      प्र. 34(क) कोविड-19 टीकाकरण
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q34a_covid_vaccinated: 1,
                          q34b_covid_vaccine_place: prev.q34b_covid_vaccine_place || 'मथुरा (Mathura), उत्तर प्रदेश (Uttar Pradesh)'
                        }))}
                        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[42px] border ${
                          formData.q34a_covid_vaccinated === 1
                            ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        1-हाँ
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, q34a_covid_vaccinated: 2, q34b_covid_vaccine_place: '' })}
                        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[42px] border ${
                          formData.q34a_covid_vaccinated === 2
                            ? 'bg-slate-700 text-white border-slate-800'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        2-नहीं
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                      प्र. 35 बैंक खाते (0 से 9)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={formData.q35_bank_accounts_count}
                      onChange={(e) => {
                        setFormData({ ...formData, q35_bank_accounts_count: sanitizeNumeric(e.target.value).slice(0, 1) });
                        if (errors.q35_bank_accounts_count) setErrors((prev) => ({ ...prev, q35_bank_accounts_count: undefined }));
                      }}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base font-bold bg-white"
                    />
                    {errors.q35_bank_accounts_count && (
                      <p className="text-[11px] text-red-600 font-semibold mt-1">{errors.q35_bank_accounts_count}</p>
                    )}
                  </div>
                </div>

                {formData.q34a_covid_vaccinated === 1 && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <label className="block text-xs font-bold text-slate-800">
                        प्र. 34(ख) कोविड टीकाकरण स्थान (भारत में / बाहर)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const isOutside = (formData.q34b_covid_vaccine_place || '').includes('भारत के बाहर');
                          setFormData({
                            ...formData,
                            q34b_covid_vaccine_place: isOutside
                              ? 'मथुरा (Mathura), उत्तर प्रदेश (Uttar Pradesh)'
                              : 'नेपाल, भारत के बाहर (Outside India)'
                          });
                        }}
                        className="text-[11px] font-bold text-[#0B3B60] underline"
                      >
                        {(formData.q34b_covid_vaccine_place || '').includes('भारत के बाहर') ? 'भारत में चुनें' : 'भारत के बाहर लगा?'}
                      </button>
                    </div>
                    {(formData.q34b_covid_vaccine_place || '').includes('भारत के बाहर') ? (
                      renderCountrySelector(
                        (formData.q34b_covid_vaccine_place || '').split(',')[0]?.trim() || 'नेपाल',
                        (country) => setFormData({
                          ...formData,
                          q34b_covid_vaccine_place: formatBirthplace('भारत के बाहर (Outside India)', country, '')
                        })
                      )
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <SearchableSelect
                          options={INDIAN_STATES}
                          value={INDIAN_STATES.find((s) => (formData.q34b_covid_vaccine_place || '').includes(s)) || 'उत्तर प्रदेश (Uttar Pradesh)'}
                          onChange={(selState) => {
                            const dist = getDistrictsForState(selState)[0] || '';
                            setFormData({ ...formData, q34b_covid_vaccine_place: `${dist}, ${selState}` });
                          }}
                          placeholder="-- राज्य चुनें --"
                          searchPlaceholder="राज्य खोजें..."
                        />
                        <SearchableSelect
                          options={getDistrictsForState(INDIAN_STATES.find((s) => (formData.q34b_covid_vaccine_place || '').includes(s)) || 'उत्तर प्रदेश (Uttar Pradesh)')}
                          value={(() => {
                            const st = INDIAN_STATES.find((s) => (formData.q34b_covid_vaccine_place || '').includes(s)) || 'उत्तर प्रदेश (Uttar Pradesh)';
                            return getDistrictsForState(st).find((d) => (formData.q34b_covid_vaccine_place || '').includes(d)) || '';
                          })()}
                          onChange={(selDist) => {
                            const st = INDIAN_STATES.find((s) => (formData.q34b_covid_vaccine_place || '').includes(s)) || 'उत्तर प्रदेश (Uttar Pradesh)';
                            setFormData({ ...formData, q34b_covid_vaccine_place: `${selDist}, ${st}` });
                          }}
                          placeholder="-- जिला चुनें --"
                          searchPlaceholder="जिला खोजें..."
                        />
                      </div>
                    )}
                    <input
                      type="text"
                      value={formData.q34b_covid_vaccine_place || ''}
                      onChange={(e) => setFormData({ ...formData, q34b_covid_vaccine_place: sanitizeText(e.target.value) })}
                      placeholder="उदा. मथुरा (Mathura), उत्तर प्रदेश (Uttar Pradesh)"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-medium"
                    />
                  </div>
                )}
              </div>

              {/* Q.36 मोबाइल नंबर */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 36 मोबाइल नंबर (10 अंक)
                  </label>
                  {formData.serial_no === 1 && (
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        q36_mobile_number: prev.q36_mobile_number === 'नहीं' ? '' : 'नहीं'
                      }))}
                      className="text-xs text-slate-700 font-bold underline hover:text-black"
                    >
                      {formData.q36_mobile_number === 'नहीं' ? '+ मोबाइल नंबर दर्ज करें' : 'मोबाइल उपलब्ध नहीं'}
                    </button>
                  )}
                </div>

                {formData.serial_no > 1 && useHeadMobile ? (
                  <div className="flex items-center justify-between p-3 bg-blue-50/80 border border-blue-200 rounded-xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-[#0B3B60] shrink-0 font-bold text-sm">
                        📱
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-[#0B3B60]">
                            मुखिया का मोबाइल नंबर स्वतः लागू:
                          </span>
                          <span className="font-mono text-sm font-black text-slate-900 bg-white px-2 py-0.5 rounded border border-blue-200 shadow-2xs">
                            {headMobile || formData.q36_mobile_number || 'मुखिया का नंबर स्वतः सिंक'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                          ✓ परिवार के सभी सदस्यों हेतु समान नंबर (इनपुट बॉक्स हटाने व स्वतः सिंक का नियम लागू)।
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUseHeadMobile(false);
                        setFormData((prev) => ({ ...prev, q36_mobile_number: '' }));
                      }}
                      className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-blue-300 text-[#0B3B60] text-xs font-bold rounded-lg shadow-2xs active:scale-95 transition-all shrink-0 ml-2"
                    >
                      अलग नंबर दर्ज करें
                    </button>
                  </div>
                ) : (
                  <>
                    {formData.serial_no > 1 && (
                      <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200 mb-1">
                        <span className="text-[11px] text-slate-600 font-medium">इस सदस्य का अलग व्यक्तिगत मोबाइल नंबर दर्ज करें:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setUseHeadMobile(true);
                            setFormData((prev) => ({ ...prev, q36_mobile_number: headMobile }));
                            if (errors.q36_mobile_number) setErrors((prev) => ({ ...prev, q36_mobile_number: undefined }));
                          }}
                          className="text-[11px] text-[#0B3B60] font-bold underline hover:text-blue-900"
                        >
                          मुखिया का नंबर ही रखें (स्वतः सिंक)
                        </button>
                      </div>
                    )}
                    {formData.q36_mobile_number === 'नहीं' ? (
                      <div className="flex items-center justify-between p-2.5 bg-slate-100 border border-slate-300 rounded-xl">
                        <span className="text-xs font-bold text-slate-700">
                          मोबाइल नंबर उपलब्ध नहीं है (<strong className="text-slate-900">'नहीं'</strong> दर्ज होगा)
                        </span>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, q36_mobile_number: '' }))}
                          className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-[#0B3B60]"
                        >
                          + नंबर दर्ज करें
                        </button>
                      </div>
                    ) : (
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={formData.q36_mobile_number}
                        onChange={(e) => handleMobileChange(e.target.value)}
                        placeholder="10 अंकों का मोबाइल नंबर दर्ज करें"
                        className={`w-full px-3 py-2 border rounded-lg text-sm font-mono tracking-wider font-bold bg-white focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60] ${
                          errors.q36_mobile_number ? 'border-red-500 bg-red-50' : 'border-slate-300'
                        }`}
                      />
                    )}
                  </>
                )}

                {(() => {
                  if (formData.serial_no > 1 && useHeadMobile) return null;
                  const dupMem = findDuplicateHouseholdMobile(formData.q36_mobile_number, householdMembers, formData.serial_no);
                  if (!dupMem) return null;
                  return (
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-[11px] text-amber-900 font-semibold flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        सूचना: यह मोबाइल नंबर परिवार में पहले से <strong>क्र. {dupMem.serial_no} ({dupMem.q1_name})</strong> के साथ दर्ज है।
                      </span>
                    </div>
                  );
                })()}

                <p className="text-xs text-slate-500">
                  आधिकारिक निर्देश: प्रगणक द्वारा सत्यापन हेतु सक्रिय 10-अंकीय मोबाइल नंबर।
                </p>
                {errors.q36_mobile_number && (
                  <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.q36_mobile_number}</span>
                  </p>
                )}
              </div>

              {/* Q.37 आधार नंबर */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2 w-full max-w-full overflow-hidden">
                <div className="flex items-center justify-between flex-wrap gap-1.5">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900">
                    प्र. 37 आधार संख्या (12 अंक)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        q37_aadhaar_number: prev.q37_aadhaar_number === 'हाँ (नंबर उपलब्ध नहीं)' ? '' : 'हाँ (नंबर उपलब्ध नहीं)'
                      }))}
                      className="text-[11px] text-amber-800 font-bold underline hover:text-amber-950"
                    >
                      {formData.q37_aadhaar_number === 'हाँ (नंबर उपलब्ध नहीं)' ? '+ नंबर दर्ज करें' : 'हाँ (नंबर अभी पास नहीं)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        q37_aadhaar_number: prev.q37_aadhaar_number === 'नहीं' ? '' : 'नहीं'
                      }))}
                      className="text-[11px] text-[#0B3B60] font-bold underline hover:text-blue-900"
                    >
                      {formData.q37_aadhaar_number === 'नहीं' ? '+ नंबर दर्ज करें' : 'आधार उपलब्ध नहीं'}
                    </button>
                  </div>
                </div>

                <AadhaarDigitInput
                  value={formData.q37_aadhaar_number || ''}
                  onChange={(val) => {
                    setFormData((prev) => ({ ...prev, q37_aadhaar_number: val }));
                    if (errors.q37_aadhaar_number) setErrors((prev) => ({ ...prev, q37_aadhaar_number: undefined }));
                  }}
                  scannedLast4={scannedLast4}
                  error={errors.q37_aadhaar_number}
                />
                {errors.q37_aadhaar_number && (
                  <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.q37_aadhaar_number}</span>
                  </p>
                )}
              </div>

              {/* Q.38 वोटर आईडी (18+ वर्ष) */}
              {age >= 18 ? (
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-1.5">
                    <label className="block text-xs sm:text-sm font-bold text-slate-900">
                      प्र. 38 मतदाता पहचान पत्र (EPIC नंबर - 18 वर्ष+)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q38_voter_id_epic: prev.q38_voter_id_epic === 'हाँ (नंबर उपलब्ध नहीं)' ? '' : 'हाँ (नंबर उपलब्ध नहीं)'
                        }))}
                        className="text-[11px] text-amber-800 font-bold underline hover:text-amber-950"
                      >
                        {formData.q38_voter_id_epic === 'हाँ (नंबर उपलब्ध नहीं)' ? '+ EPIC दर्ज करें' : 'हाँ (नंबर अभी पास नहीं)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q38_voter_id_epic: prev.q38_voter_id_epic === 'नहीं' ? '' : 'नहीं'
                        }))}
                        className="text-[11px] text-[#0B3B60] font-bold underline hover:text-blue-900"
                      >
                        {formData.q38_voter_id_epic === 'नहीं' ? '+ EPIC दर्ज करें' : 'वोटर आईडी उपलब्ध नहीं'}
                      </button>
                    </div>
                  </div>

                  {(formData.q38_voter_id_epic === 'नहीं' || formData.q38_voter_id_epic === 'हाँ (नंबर उपलब्ध नहीं)') ? (
                    <div className={`flex items-center justify-between p-3 border rounded-xl ${
                      formData.q38_voter_id_epic === 'हाँ (नंबर उपलब्ध नहीं)' ? 'bg-amber-50 border-amber-300' : 'bg-slate-100 border-slate-300'
                    }`}>
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${
                          formData.q38_voter_id_epic === 'हाँ (नंबर उपलब्ध नहीं)' ? 'bg-amber-500' : 'bg-slate-400'
                        }`} />
                        <span className="text-xs sm:text-sm font-bold text-slate-700">
                          {formData.q38_voter_id_epic === 'हाँ (नंबर उपलब्ध नहीं)'
                            ? <>वोटर आईडी बना है (<strong className="text-amber-900">'हाँ'</strong>), पर EPIC नंबर अभी उपलब्ध नहीं है</>
                            : <>मतदाता पहचान पत्र (EPIC) उपलब्ध नहीं है (प्रपत्र में <strong className="text-slate-900">'नहीं'</strong> दर्ज होगा)</>}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, q38_voter_id_epic: '' }))}
                        className="px-3 py-1 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-[#0B3B60] shadow-xs active:scale-95 transition-all shrink-0 ml-2"
                      >
                        + EPIC दर्ज करें
                      </button>
                    </div>
                  ) : (
                    <input
                      type="text"
                      maxLength={20}
                      value={formData.q38_voter_id_epic || ''}
                      onChange={(e) => handleVoterIdChange(e.target.value)}
                      placeholder="EPIC नंबर दर्ज करें (उदा. ABC1234567)"
                      className={`w-full px-3 py-2.5 border rounded-xl text-xs sm:text-sm font-mono uppercase font-bold bg-white focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60] ${
                        errors.q38_voter_id_epic ? 'border-red-500 bg-red-50' : 'border-slate-300'
                      }`}
                    />
                  )}
                  {errors.q38_voter_id_epic && (
                    <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.q38_voter_id_epic}</span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold flex items-center gap-1.5">
                    <span>🔒</span>
                    <span>प्र. 38 मतदाता पहचान पत्र (Voter ID): 18 वर्ष से कम आयु — स्वतः 'नहीं' (लागू नहीं)</span>
                  </span>
                  <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded">
                    आयु &lt; 18
                  </span>
                </div>
              )}

              {/* Q.39 भारतीय पासपोर्ट (18+ वर्ष) */}
              {age >= 18 ? (
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-1.5">
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-900">
                        प्र. 39 भारतीय पासपोर्ट (हो तो संख्या दर्ज करें - 18 वर्ष+)
                      </label>
                      <p className="text-[11px] text-slate-500">
                        आधिकारिक जनगणना निर्देश: यदि व्यक्ति के पास वैध भारतीय पासपोर्ट उपलब्ध है तो 8-वर्णों की संख्या दर्ज करें।
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q39_passport_number: prev.q39_passport_number === 'हाँ (नंबर उपलब्ध नहीं)' ? '' : 'हाँ (नंबर उपलब्ध नहीं)'
                        }))}
                        className="text-[11px] text-amber-800 font-bold underline hover:text-amber-950"
                      >
                        {formData.q39_passport_number === 'हाँ (नंबर उपलब्ध नहीं)' ? '+ पासपोर्ट दर्ज करें' : 'हाँ (नंबर अभी पास नहीं)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          q39_passport_number: prev.q39_passport_number === 'नहीं' ? '' : 'नहीं'
                        }))}
                        className="text-[11px] text-[#0B3B60] font-bold underline hover:text-blue-900"
                      >
                        {formData.q39_passport_number === 'नहीं' ? '+ पासपोर्ट दर्ज करें' : 'पासपोर्ट उपलब्ध नहीं'}
                      </button>
                    </div>
                  </div>

                  {(formData.q39_passport_number === 'नहीं' || formData.q39_passport_number === 'हाँ (नंबर उपलब्ध नहीं)') ? (
                    <div className={`flex items-center justify-between p-3 border rounded-xl ${
                      formData.q39_passport_number === 'हाँ (नंबर उपलब्ध नहीं)' ? 'bg-amber-50 border-amber-300' : 'bg-slate-100 border-slate-300'
                    }`}>
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${
                          formData.q39_passport_number === 'हाँ (नंबर उपलब्ध नहीं)' ? 'bg-amber-500' : 'bg-slate-400'
                        }`} />
                        <span className="text-xs sm:text-sm font-bold text-slate-700">
                          {formData.q39_passport_number === 'हाँ (नंबर उपलब्ध नहीं)'
                            ? <>पासपोर्ट बना है (<strong className="text-amber-900">'हाँ'</strong>), पर संख्या अभी उपलब्ध नहीं है</>
                            : <>पासपोर्ट उपलब्ध नहीं है (प्रपत्र में <strong className="text-slate-900">'नहीं'</strong> दर्ज होगा)</>}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, q39_passport_number: '' }))}
                        className="px-3 py-1 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-[#0B3B60] shadow-xs active:scale-95 transition-all shrink-0 ml-2"
                      >
                        + संख्या दर्ज करें
                      </button>
                    </div>
                  ) : (
                    <input
                      type="text"
                      maxLength={8}
                      value={formData.q39_passport_number || ''}
                      onChange={(e) => handlePassportChange(e.target.value)}
                      placeholder="उदा. Z1234567 (1 अक्षर + 7 अंक)"
                      className={`w-full px-3 py-2.5 border rounded-xl text-xs sm:text-sm font-mono uppercase font-black bg-white focus:ring-2 focus:ring-[#0B3B60]/20 focus:border-[#0B3B60] tracking-widest ${
                        errors.q39_passport_number ? 'border-red-500 bg-red-50' : 'border-slate-300'
                      }`}
                    />
                  )}

                  {errors.q39_passport_number && (
                    <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.q39_passport_number}</span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold flex items-center gap-1.5">
                    <span>🔒</span>
                    <span>प्र. 39 भारतीय पासपोर्ट: 18 वर्ष से कम आयु — स्वतः 'नहीं' (लागू नहीं)</span>
                  </span>
                  <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded">
                    आयु &lt; 18
                  </span>
                </div>
              )}

              {/* Q.40 ड्राइविंग लाइसेंस (18+ वर्ष) */}
              {age >= 18 ? (
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm">
                  <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1.5">
                    प्र. 40 ड्राइविंग लाइसेंस (18 वर्ष+)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, q40_driving_license: 1 })}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[42px] border ${
                        formData.q40_driving_license === 1
                          ? 'bg-[#0B3B60] text-white border-[#072F5F]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      1 - हाँ
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, q40_driving_license: 2 })}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold min-h-[42px] border ${
                        formData.q40_driving_license === 2
                          ? 'bg-slate-700 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      2 - नहीं
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold flex items-center gap-1.5">
                    <span>🔒</span>
                    <span>प्र. 40 ड्राइविंग लाइसेंस: 18 वर्ष से कम आयु — स्वतः '2 - नहीं' (लागू नहीं)</span>
                  </span>
                  <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded">
                    आयु &lt; 18
                  </span>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer Navigation & Save - Thumb-friendly Mobile Bar */}
        <div className="bg-white border-t border-slate-200 p-2.5 sm:p-3 shrink-0 flex items-center justify-between gap-2 shadow-lg">
          {activeTab > 0 ? (
            <button
              type="button"
              onClick={() => setActiveTab((prev) => prev - 1)}
              className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-bold text-xs sm:text-sm min-h-[44px] flex items-center gap-1 active:scale-95 transition-all shadow-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>पिछला</span>
            </button>
          ) : <div className="w-12" />}

          <span className="text-xs font-bold text-slate-500 font-mono hidden xs:inline">
            खंड {activeTab + 1} / {tabs.length}
          </span>

          <div className="flex items-center gap-2">
            {activeTab < tabs.length - 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab((prev) => prev + 1)}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#0B3B60] hover:bg-[#134D7E] text-white font-bold text-xs sm:text-sm min-h-[44px] flex items-center gap-1 active:scale-95 transition-all shadow-sm"
                >
                  <span>अगला खंड</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveMember}
                  title="अंतिम खंड से पहले भी सीधे सुरक्षित कर सकते हैं"
                  className="hidden sm:flex px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm min-h-[44px] items-center gap-1 active:scale-95 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>सुरक्षित करें</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSaveMember}
                className="px-5 sm:px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs sm:text-sm min-h-[44px] flex items-center gap-1.5 active:scale-95 shadow-md transition-all"
              >
                <Check className="w-4 h-4" />
                <span>सदस्य विवरणी सुरक्षित करें</span>
              </button>
            )}
          </div>
        </div>

      </div>

      {/* Aadhaar QR Scanner Viewfinder Modal */}
      <AadhaarQRScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
      />
    </div>
  );
}
