/**
 * Census & Demographic Survey - Data Validation and Input Sanitization Module
 * Standards aligned with Office of the Registrar General & Census Commissioner, India
 */

// --- 1. SANITIZATION HELPERS ---

/**
 * Strips HTML tags, script injections, and excessive whitespace
 */
export const sanitizeText = (input) => {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\0/g, '') // remove null byte U+0000
    .replace(/\\u0000/gi, '') // remove literal \u0000
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '') // strip control chars
    .replace(/<[^>]*>/g, '') // remove HTML tags
    .replace(/[<>"'`]/g, '') // strip potential injection chars
    .replace(/\s+/g, ' ')   // normalize spaces
    .trim();
};

/**
 * Allows only Devanagari (Hindi) letters, English alphabets, spaces, and dots
 * Disallows numbers, emojis, and special punctuation in names
 */
export const sanitizeName = (input) => {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\0/g, '') // remove null byte U+0000
    .replace(/\\u0000/gi, '') // remove literal \u0000
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '') // strip control chars
    .replace(/[^A-Za-z\u0900-\u097F\s.]/g, '')
    .replace(/\s+/g, ' ')
    .trimStart();
};

/**
 * Strict numeric sanitizer (digits only)
 */
export const sanitizeNumeric = (input) => {
  if (input === null || input === undefined) return '';
  return input.toString().replace(/\D/g, '');
};

/**
 * Alphanumeric sanitizer for house/building/voter IDs (letters, digits, slash, hyphen)
 */
export const sanitizeAlphanumeric = (input) => {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[^A-Za-z0-9\/\-\s]/g, '')
    .trim()
    .toUpperCase();
};

// --- 2. DATE OF BIRTH & AGE HELPERS ---

/**
 * Auto-formats numeric date typing into DD/MM/YYYY format
 * As the user types digits on the numeric keyboard: '15081995' -> '15/08/1995'
 */
export const formatDobInput = (val) => {
  if (!val) return '';
  if (val.includes('-')) {
    return val.replace(/[^\d\-\/]/g, '').slice(0, 10);
  }
  const digits = val.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
};

/**
 * Parses and validates DD/MM/YYYY as well as official partial DOB formats (--/MM/YYYY, --/--/YYYY, YYYY)
 * Returns { isValid, empty, isPartial, calculatedAge, isoDate, formattedDob, message }
 */
export const parseAndValidateDob = (dobString) => {
  if (!dobString || dobString.trim() === '') {
    return { isValid: true, empty: true, isPartial: false, calculatedAge: null };
  }

  const clean = dobString.trim();
  const currentYear = new Date().getFullYear();

  // Year-only partial format (e.g. "1950")
  if (/^\d{4}$/.test(clean)) {
    const year = parseInt(clean, 10);
    if (year < 1900 || year > currentYear) {
      return { isValid: false, message: `वर्ष 1900 से ${currentYear} के मध्य होना चाहिए` };
    }
    const approxAge = Math.max(0, currentYear - year);
    return {
      isValid: true,
      empty: false,
      isPartial: true,
      calculatedAge: approxAge,
      isoDate: null,
      formattedDob: `--/--/${year}`
    };
  }

  const parts = clean.includes('/') ? clean.split('/') : clean.split(/[\/\-\.]/);
  
  if (parts.length !== 3 || parts[2].length < 4 || !/^\d{4}$/.test(parts[2])) {
    return { isValid: false, message: 'जन्म तिथि DD/MM/YYYY या आंशिक (--/MM/YYYY या --/--/YYYY) प्रारूप में लिखें' };
  }

  const isDashPart = (p) => !p || /^-+$/.test(p) || /^x+$/i.test(p);
  const year = parseInt(parts[2], 10);
  if (isNaN(year) || year < 1900 || year > currentYear) {
    return { isValid: false, message: `वर्ष 1900 से ${currentYear} के मध्य होना चाहिए` };
  }

  const hasMonth = !isDashPart(parts[1]);
  const hasDay = !isDashPart(parts[0]);

  if (!hasMonth || !hasDay) {
    let month = null;
    if (hasMonth) {
      month = parseInt(parts[1], 10);
      if (isNaN(month) || month < 1 || month > 12) {
        return { isValid: false, message: 'महीना 01 से 12 के मध्य होना चाहिए' };
      }
    }
    if (hasDay) {
      const day = parseInt(parts[0], 10);
      if (isNaN(day) || day < 1 || day > 31) {
        return { isValid: false, message: 'दिन 01 से 31 के मध्य होना चाहिए' };
      }
    }
    const today = new Date();
    let approxAge = currentYear - year;
    if (month && month - 1 > today.getMonth()) {
      approxAge = Math.max(0, approxAge - 1);
    }
    if (approxAge < 0 || approxAge > 125) {
      return { isValid: false, message: 'आयु 0 से 125 वर्ष के मध्य होनी चाहिए' };
    }
    const dStr = hasDay ? String(parseInt(parts[0], 10)).padStart(2, '0') : '--';
    const mStr = hasMonth ? String(month).padStart(2, '0') : '--';
    return {
      isValid: true,
      empty: false,
      isPartial: true,
      calculatedAge: approxAge,
      isoDate: null,
      formattedDob: `${dStr}/${mStr}/${year}`
    };
  }

  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);

  if (isNaN(day) || isNaN(month) || isNaN(year)) {
    return { isValid: false, message: 'अमान्य जन्म तिथि' };
  }

  if (month < 1 || month > 12) {
    return { isValid: false, message: 'महीना 01 से 12 के मध्य होना चाहिए' };
  }

  // Days in month validation (accounting for leap years)
  const daysInMonth = new Date(year, month, 0).getDate();
  if (day < 1 || day > daysInMonth) {
    return { isValid: false, message: `${month}वें महीने में दिन 01 से ${daysInMonth} तक ही हो सकते हैं` };
  }

  const birthDate = new Date(year, month - 1, day);
  const today = new Date();

  if (birthDate > today) {
    return { isValid: false, message: 'जन्म तिथि आज की तारीख से आगे (भविष्य) की नहीं हो सकती' };
  }

  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  if (age < 0 || age > 125) {
    return { isValid: false, message: 'आयु 0 से 125 वर्ष के मध्य होनी चाहिए' };
  }

  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const formattedDob = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;

  return {
    isValid: true,
    empty: false,
    isPartial: false,
    calculatedAge: age,
    isoDate,
    formattedDob
  };
};

// --- 3. IDENTIFIERS VALIDATIONS ---

/**
 * Validates Indian Mobile Number (10 digits starting with 6, 7, 8, or 9)
 */
export const validateMobileNumber = (mobile) => {
  if (!mobile || mobile.trim() === '' || mobile.trim() === 'नहीं' || mobile.trim() === 'उपलब्ध नहीं') return { isValid: true }; // optional
  const clean = mobile.replace(/\D/g, '');
  if (clean.length !== 10) {
    return { isValid: false, message: 'मोबाइल नंबर ठीक 10 अंकों का होना चाहिए' };
  }
  if (!/^[6-9]\d{9}$/.test(clean)) {
    return { isValid: false, message: 'मान्य भारतीय मोबाइल नंबर 6, 7, 8 या 9 से शुरू होना चाहिए' };
  }
  return { isValid: true, cleanValue: clean };
};

/**
 * Checks whether a 10-digit mobile number is already assigned to another household member
 * (Official se.census.gov.in backend rejects duplicate mobile numbers within the same household)
 */
export const findDuplicateHouseholdMobile = (mobile, existingMembers = [], currentSerialNo = null) => {
  if (!mobile || mobile === 'नहीं' || mobile === 'उपलब्ध नहीं') return null;
  const clean = String(mobile).replace(/\D/g, '');
  if (clean.length !== 10) return null;
  return (existingMembers || []).find(
    (m) => m.serial_no !== currentSerialNo && String(m.q36_mobile_number || '').replace(/\D/g, '') === clean
  ) || null;
};

/**
 * Validates 12-digit Aadhaar Number (UIDAI standard: 12 digits, cannot start with 0 or 1)
 */
export const ID_NO_SENTINEL = 'नहीं';
export const ID_YES_NO_NUM_SENTINEL = 'हाँ (नंबर उपलब्ध नहीं)';

const isNonNumericIdSentinel = (val) => {
  const t = (val || '').trim();
  return !t || t === 'नहीं' || t === 'उपलब्ध नहीं' || t === 'हाँ (नंबर उपलब्ध नहीं)';
};

export const validateAadhaarNumber = (aadhaar) => {
  if (isNonNumericIdSentinel(aadhaar)) {
    return { isValid: true }; // optional/not available/has ID without number
  }
  const clean = aadhaar.replace(/\D/g, '');
  if (clean.length !== 12) {
    return { isValid: false, message: 'आधार नंबर पूरे 12 अंकों का होना चाहिए (या "नहीं" लिखें)' };
  }
  if (/^[01]/.test(clean)) {
    return { isValid: false, message: 'आधार नंबर 0 या 1 से शुरू नहीं हो सकता' };
  }
  // Check for dummy repetitions like 111111111111, 999999999999
  if (/^(\d)\1{11}$/.test(clean)) {
    return { isValid: false, message: 'अमान्य आधार नंबर (सभी अंक समान नहीं हो सकते)' };
  }
  return { isValid: true, cleanValue: clean };
};

/**
 * Validates Election Commission Voter ID (EPIC)
 */
export const validateVoterId = (epic) => {
  if (isNonNumericIdSentinel(epic)) return { isValid: true };
  const clean = sanitizeAlphanumeric(epic);
  if (clean.length < 5 || clean.length > 20) {
    return { isValid: false, message: 'मतदाता पहचान पत्र (EPIC) 5 से 20 वर्णों का होना चाहिए' };
  }
  return { isValid: true, cleanValue: clean };
};

/**
 * Validates Indian Passport Number (1 letter + 7 digits = 8 characters)
 */
export const validatePassportNumber = (passport) => {
  if (isNonNumericIdSentinel(passport)) {
    return { isValid: true };
  }
  const clean = sanitizeAlphanumeric(passport).toUpperCase();
  if (clean.length !== 8) {
    return {
      isValid: false,
      message: 'भारतीय पासपोर्ट पूरे 8 वर्णों (1 अक्षर व 7 अंक, उदा. M1234567) का होना चाहिए'
    };
  }
  if (!/^[A-Z][0-9]{7}$/.test(clean)) {
    return {
      isValid: false,
      message: 'पासपोर्ट प्रारूप अमान्य है: प्रथम वर्ण अक्षर तथा शेष 7 अंक होने चाहिए (उदा. Z1234567)'
    };
  }
  return { isValid: true, cleanValue: clean };
};

// --- 4. COMPREHENSIVE MEMBER VALIDATION ---

export const validateMemberRecord = (member, existingMembers = [], currentIndex = null) => {
  const errors = {};

  // Q.1 Name check
  const cleanName = sanitizeName(member.q1_name || '');
  if (!cleanName || cleanName.length < 2) {
    errors.q1_name = 'व्यक्ति का नाम कम से कम 2 अक्षरों का होना आवश्यक है';
  } else if (/^(NA|N\/A|TEST|DEMO|UNKNOWN|XYZ|NONE)$/i.test(cleanName)) {
    errors.q1_name = 'कृपया व्यक्ति का वास्तविक नाम दर्ज करें';
  }

  // Q.2 Relationship & Head-of-household consistency
  const relCode = Number(member.q2_relationship);
  const isMember1 = (currentIndex === 0 || (!currentIndex && member.serial_no === 1));

  if (isMember1 && relCode !== 1) {
    errors.q2_relationship = 'परिवार का प्रथम सदस्य (क्र. 1) अनिवार्यतः "मुखिया (01)" होना चाहिए';
  } else if (!isMember1 && relCode === 1) {
    errors.q2_relationship = 'एक परिवार में केवल एक ही "मुखिया (01)" हो सकता है';
  }

  // Q.3 Gender
  const gender = Number(member.q3_gender);
  if (![1, 2, 3].includes(gender)) {
    errors.q3_gender = 'कृपया मान्य लिंग चुनें';
  }

  // Q.4 Age & DOB validation
  const age = Number(member.q4b_age);
  if (member.q4b_age === '' || isNaN(age)) {
    errors.q4b_age = 'आयु दर्ज करना अनिवार्य है';
  } else if (age < 0 || age > 125) {
    errors.q4b_age = 'आयु 0 से 125 वर्ष के मध्य होनी चाहिए';
  }

  // If DOB provided, check validity
  if (member.q4a_dob && member.q4a_dob.trim() !== '') {
    const dobCheck = parseAndValidateDob(member.q4a_dob);
    if (!dobCheck.isValid) {
      errors.q4a_dob = dobCheck.message;
    }
  }

  // Q.5 & Q.6 Marital Status & Age at Marriage
  const maritalStatus = Number(member.q5_marital_status);
  if (maritalStatus >= 2) {
    // Ever-married
    const ageAtMarriage = Number(member.q6_age_at_marriage);
    if (!member.q6_age_at_marriage || isNaN(ageAtMarriage)) {
      errors.q6_age_at_marriage = 'विवाहित सदस्य हेतु विवाह के समय आयु दर्ज करना आवश्यक है';
    } else if (ageAtMarriage > age) {
      errors.q6_age_at_marriage = `विवाह के समय आयु (${ageAtMarriage}) वर्तमान आयु (${age}) से अधिक नहीं हो सकती`;
    } else if (ageAtMarriage < 5) {
      errors.q6_age_at_marriage = 'विवाह के समय आयु 5 वर्ष से कम नहीं हो सकती';
    }

    // Q.7 Spouse Serial Number Cross-check
    if (member.q7_spouse_serial_no && member.q7_spouse_serial_no !== '00') {
      const spouseSNo = Number(member.q7_spouse_serial_no);
      if (spouseSNo === member.serial_no) {
        errors.q7_spouse_serial_no = 'पति/पत्नी का क्र.सं. स्वयं का क्र.सं. नहीं हो सकता';
      }
    }
  }

  // Parent Serial Number Cross-checks (Q.11 & Q.12)
  if (member.q11_father_in_hh) {
    if (!member.q11_father_serial_no) {
      errors.q11_father_serial_no = 'कृपया परिवार में पिता का चयन करें या "परिवार से बाहर" चुनें';
    } else {
      const fatherSNo = Number(member.q11_father_serial_no);
      if (fatherSNo === member.serial_no) {
        errors.q11_father_serial_no = 'पिता का क्र.सं. स्वयं का क्र.सं. नहीं हो सकता';
      } else if (Array.isArray(existingMembers) && existingMembers.length > 0) {
        const father = existingMembers.find((f) => f.serial_no === fatherSNo);
        if (father) {
          if (Number(father.q3_gender) !== 1) {
            errors.q11_father_serial_no = 'पिता का लिंग केवल पुरुष (1) होना चाहिए';
          } else if (father.q4b_age && member.q4b_age && Number(father.q4b_age) < Number(member.q4b_age)) {
            errors.q11_father_serial_no = `पिता की आयु (${father.q4b_age}) संतान (${member.q4b_age}) से कम नहीं हो सकती`;
          } else if ((Number(member.q2_relationship) === 1 || Number(member.q2_relationship) === 13) && Number(father.q2_relationship) !== 12) {
            errors.q11_father_serial_no = 'मुखिया या भाई/बहन के पिता केवल "माता/पिता (12)" कोड वाले बुजुर्ग सदस्य हो सकते हैं (छोटा/बड़ा भाई या अन्य नहीं)';
          } else if (Number(member.q2_relationship) === 3 && Number(father.q2_relationship) === 3) {
            errors.q11_father_serial_no = 'संतान का पिता दूसरा भाई/बहन नहीं हो सकता';
          }
        }
      }
    }
  }

  if (member.q12_mother_in_hh) {
    if (!member.q12_mother_serial_no) {
      errors.q12_mother_serial_no = 'कृपया परिवार में माता का चयन करें या "परिवार से बाहर" चुनें';
    } else {
      const motherSNo = Number(member.q12_mother_serial_no);
      if (motherSNo === member.serial_no) {
        errors.q12_mother_serial_no = 'माता का क्र.सं. स्वयं का क्र.सं. नहीं हो सकता';
      } else if (Array.isArray(existingMembers) && existingMembers.length > 0) {
        const mother = existingMembers.find((mot) => mot.serial_no === motherSNo);
        if (mother) {
          if (Number(mother.q3_gender) !== 2) {
            errors.q12_mother_serial_no = 'माता का लिंग केवल महिला (2) होना चाहिए';
          } else if (mother.q4b_age && member.q4b_age && Number(mother.q4b_age) < Number(member.q4b_age)) {
            errors.q12_mother_serial_no = `माता की आयु (${mother.q4b_age}) संतान (${member.q4b_age}) से कम नहीं हो सकती`;
          } else if ((Number(member.q2_relationship) === 1 || Number(member.q2_relationship) === 13) && Number(mother.q2_relationship) !== 12) {
            errors.q12_mother_serial_no = 'मुखिया या भाई/बहन की माता केवल "माता/पिता (12)" कोड वाली बुजुर्ग सदस्य हो सकती हैं';
          } else if (Number(member.q2_relationship) === 3 && Number(mother.q2_relationship) === 3) {
            errors.q12_mother_serial_no = 'संतान की माता दूसरी बहन/भाई नहीं हो सकती';
          }
        }
      }
    }
  }

  // Fertility validation for Females (Q.31 - Q.33)
  if (gender === 2 && maritalStatus >= 2) {
    const bornFemale = Number(member.q31_children_ever_born_female) || 0;
    const bornMale = Number(member.q31_children_ever_born_male) || 0;
    const totalBorn = bornFemale + bornMale;

    const survFemale = Number(member.q32_children_surviving_female) || 0;
    const survMale = Number(member.q32_children_surviving_male) || 0;
    const totalSurv = survFemale + survMale;

    const lastYearFemale = Number(member.q33_children_born_last_year_female) || 0;
    const lastYearMale = Number(member.q33_children_born_last_year_male) || 0;
    const totalLastYear = lastYearFemale + lastYearMale;

    if (totalSurv > totalBorn) {
      errors.q32_children_surviving = `जीवित संतानों की संख्या (${totalSurv}) कभी कुल जन्मी संतानों (${totalBorn}) से अधिक नहीं हो सकती`;
    }

    if (totalLastYear > totalBorn) {
      errors.q33_children_born_last_year = `पिछले 1 वर्ष में जन्मी संतानें कुल संतानों से अधिक नहीं हो सकतीं`;
    }

    if (age < 12 && totalBorn > 0) {
      errors.q31_children_ever_born = `आयु 12 वर्ष से कम होने पर संतान संख्या दर्ज नहीं हो सकती`;
    }
  }

  // Q.13 Disability type required when Yes (1)
  if (Number(member.q13a_disabled) === 1 && (!Array.isArray(member.q13b_disability_types) || member.q13b_disability_types.length === 0)) {
    errors.q13b_disability_types = 'दिव्यांगता "1 - हाँ" चुनने पर कम से कम 1 प्रकार (अधिकतम 3) चुनें';
  }

  // Q.24 Seeking / Available for work required for Non-worker & Marginal workers (age 7+)
  const workCat = Number(member.q18_work_last_year);
  if (age >= 7 && workCat >= 2 && ![1, 2, 3].includes(Number(member.q24_seeking_work))) {
    errors.q24_seeking_work = 'कृपया प्र. 24 कार्य की खोज / उपलब्धता स्थिति चुनें';
  }

  // Q.25 Travel to workplace check for Other Workers (Q.19 codes 4-8)
  const ecAct = Number(member.q19_economic_activity);
  const hasTravelDist = member.q25a_travel_distance_km !== '' && member.q25a_travel_distance_km !== null && member.q25a_travel_distance_km !== undefined;
  if (age >= 7 && workCat <= 3 && ecAct >= 4 && hasTravelDist) {
    const modeNum = Number(member.q25c_travel_mode);
    const timeMin = member.q25b_travel_time_min;
    if (timeMin === '' || timeMin === null || timeMin === undefined || isNaN(Number(timeMin))) {
      errors.q25_travel = 'यात्रा दूरी दर्ज करने पर यात्रा समय (घंटे व मिनट) भरना अनिवार्य है';
    } else if (!modeNum || modeNum < 1) {
      errors.q25_travel = 'यात्रा दूरी दर्ज करने पर प्र. 25(ख) यात्रा का साधन (कोड 1-9) चुनना अनिवार्य है';
    }
  }

  // Q.35 Bank accounts (official portal allows 0 to 9)
  if (member.q35_bank_accounts_count !== '' && member.q35_bank_accounts_count !== null && member.q35_bank_accounts_count !== undefined) {
    const bankCount = Number(member.q35_bank_accounts_count);
    if (isNaN(bankCount) || bankCount < 0 || bankCount > 9) {
      errors.q35_bank_accounts_count = 'बैंक खातों की संख्या 0 से 9 के बीच होनी चाहिए';
    }
  }

  // Identifiers validations
  if (member.q36_mobile_number) {
    const mobCheck = validateMobileNumber(member.q36_mobile_number);
    if (!mobCheck.isValid) errors.q36_mobile_number = mobCheck.message;
  }

  if (member.q37_aadhaar_number) {
    const aadhaarCheck = validateAadhaarNumber(member.q37_aadhaar_number);
    if (!aadhaarCheck.isValid) errors.q37_aadhaar_number = aadhaarCheck.message;
  }

  if (age >= 18 && member.q38_voter_id_epic) {
    const epicCheck = validateVoterId(member.q38_voter_id_epic);
    if (!epicCheck.isValid) errors.q38_voter_id_epic = epicCheck.message;
  }

  // Passport: Can be held by citizens of ANY age (0-125 years) under Passports Act, 1967
  if (member.q39_passport_number) {
    const passCheck = validatePassportNumber(member.q39_passport_number);
    if (!passCheck.isValid) errors.q39_passport_number = passCheck.message;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};
