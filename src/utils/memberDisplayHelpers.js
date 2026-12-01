/**
 * Shared helpers for formatting full member, parent, and address details
 * across Register Book View, Panjika Compact Sheet, Proforma View, and PDF.
 */

/**
 * Joins unique non-empty place parts (village, district, state) into a clean string.
 */
export function formatFullPlace(village, district, state, fallback = '') {
  const parts = [];
  for (const item of [village, district, state]) {
    const clean = item ? String(item).trim() : '';
    if (clean && !parts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      parts.push(clean);
    }
  }
  if (parts.length > 0) {
    return parts.join(', ');
  }
  return fallback ? String(fallback).trim() : '';
}

/**
 * Extracts complete parent (father or mother) display details including
 * in-household serial number, name, alive status, DOB, religion, and full address (village, district, state).
 */
export function getParentDisplayInfo(member, role = 'father', allMembers = []) {
  const isFather = role === 'father';
  const inHh = Boolean(isFather ? member.q11_father_in_hh : member.q12_mother_in_hh);
  const serialNo = isFather ? member.q11_father_serial_no : member.q12_mother_serial_no;

  const linkedParent =
    inHh && serialNo && Array.isArray(allMembers)
      ? allMembers.find((m) => Number(m.serial_no) === Number(serialNo))
      : null;

  const rawName = isFather ? member.q11_father_name : member.q12_mother_name;
  const name = (rawName && String(rawName).trim()) || (linkedParent?.q1_name ? String(linkedParent.q1_name).trim() : '');

  const rawAlive = isFather ? member.q11_father_alive : member.q12_mother_alive;
  const aliveLabel = inHh
    ? 'जीवित'
    : rawAlive === true
    ? 'जीवित'
    : rawAlive === false
    ? 'दिवंगत'
    : '';

  const dob =
    (isFather ? member.q11_father_dob : member.q12_mother_dob) ||
    (linkedParent?.q4a_dob || '');

  const village = isFather ? member.q11_father_birth_village : member.q12_mother_birth_village;
  const district = isFather ? member.q11_father_birth_district : member.q12_mother_birth_district;
  const state = isFather ? member.q11_father_birth_state : member.q12_mother_birth_state;
  const fallbackPlace = isFather ? member.q11_father_birthplace : member.q12_mother_birthplace;

  let fullAddress = formatFullPlace(village, district, state, fallbackPlace);
  if (!fullAddress && linkedParent) {
    fullAddress = formatFullPlace(
      linkedParent.q26_birth_village,
      linkedParent.q26_birth_district,
      linkedParent.q26_birth_state,
      linkedParent.q26_birth_place_details
    );
  }

  const religion = isFather ? member.q11_father_religion : member.q12_mother_religion;

  return {
    inHh,
    serialNo,
    name,
    aliveLabel,
    dob,
    religion,
    fullAddress
  };
}

/**
 * Formats Q.26 Birth Place with full village, district, and state.
 */
export function getBirthplaceDisplay(member) {
  const isHere = member.q26_birth_place_type === 'here';
  const full = formatFullPlace(
    member.q26_birth_village,
    member.q26_birth_district,
    member.q26_birth_state,
    member.q26_birth_place_details
  );
  return {
    isHere,
    text: full || (isHere ? 'यहीं [✓]' : 'अन्यत्र')
  };
}

/**
 * Formats Q.27 Last Residence with full village, district, state, and rural/urban tag.
 */
export function getLastResidenceDisplay(member) {
  const isHere = member.q27_last_residence_type === 'here';
  const full = formatFullPlace(
    member.q27_last_residence_village,
    member.q27_last_residence_district,
    member.q27_last_residence_state,
    member.q27_last_residence_details
  );
  const ruTag =
    !isHere && member.q27b_rural_urban
      ? Number(member.q27b_rural_urban) === 2
        ? 'शहरी'
        : 'ग्रामीण'
      : '';
  return {
    isHere,
    text: full || (isHere ? 'यहीं [✓]' : 'अन्यत्र'),
    ruralUrban: ruTag
  };
}

/**
 * Formats other languages (Q.14b/c) as a concise comma-separated string.
 */
export function getOtherLanguagesText(member) {
  const langs = [];
  for (const l of [member.q14b_other_lang1, member.q14c_other_lang2, member.q14b_other_languages]) {
    const clean = l ? String(l).trim() : '';
    if (clean && !langs.includes(clean)) {
      langs.push(clean);
    }
  }
  return langs.join(', ');
}
