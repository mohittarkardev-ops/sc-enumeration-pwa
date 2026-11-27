import { RELATIONSHIP_CODES } from '../constants/censusCodes';

/**
 * Smart Family Tree & Relational Cross-Referencing Engine
 * Handles automatic, intelligent resolution of:
 * - Q.7 Spouse Serial Number
 * - Q.11 Father Serial Number & Living Status
 * - Q.12 Mother Serial Number & Living Status
 * 
 * Works purely based on relationship codes, gender, marital status and age,
 * NEVER assuming arbitrary serial numbers (e.g. handles widower with son as Member #2 cleanly).
 */

export const getMemberBirthYear = (mem) => {
  if (!mem) return null;
  if (mem.q4a_dob && typeof mem.q4a_dob === 'string' && mem.q4a_dob.length === 10) {
    const parts = mem.q4a_dob.split('/');
    if (parts.length === 3 && parts[2].length === 4) {
      const y = parseInt(parts[2], 10);
      if (!isNaN(y) && y > 1900 && y <= new Date().getFullYear()) {
        return y;
      }
    }
  }
  const age = Number(mem.q4b_age);
  if (!isNaN(age) && age >= 0) {
    return new Date().getFullYear() - age;
  }
  return null;
};

export const getMemberMarriageYear = (mem) => {
  if (!mem) return null;
  const bYear = getMemberBirthYear(mem);
  const ageAtMarriage = Number(mem.q6_age_at_marriage);
  if (!isNaN(ageAtMarriage) && ageAtMarriage > 0 && bYear) {
    const calc = bYear + ageAtMarriage;
    if (calc >= 1950 && calc <= new Date().getFullYear()) {
      return calc;
    }
  }
  if (mem.marriage_year && Number(mem.marriage_year) >= 1950 && Number(mem.marriage_year) <= new Date().getFullYear()) {
    return Number(mem.marriage_year);
  }
  return null;
};

export const resolveFamilyRelationships = (members = []) => {
  if (!Array.isArray(members) || members.length === 0) return [];

  // Helper lookups
  const head = members.find((m) => Number(m.q2_relationship) === 1);
  const headSerialNo = head ? head.serial_no : 1;
  const isHeadMale = head ? Number(head.q3_gender) === 1 : true;
  const isHeadFemale = head ? Number(head.q3_gender) === 2 : false;

  // Find Head's spouse if present in household
  const headSpouse = members.find((m) => Number(m.q2_relationship) === 2);
  const headParents = members.filter((m) => Number(m.q2_relationship) === 12);
  const headFather = headParents.find((m) => Number(m.q3_gender) === 1);
  const headMother = headParents.find((m) => Number(m.q3_gender) === 2);

  // Sons and Daughters of Head (relationship code 3)
  const sons = members.filter((m) => Number(m.q2_relationship) === 3 && Number(m.q3_gender) === 1);
  const marriedSons = sons.filter((m) => Number(m.q5_marital_status) === 2);
  const daughtersInLaw = members.filter((m) => Number(m.q2_relationship) === 4);

  const resolvedMembers = members.map((m) => {
    const sNo = m.serial_no;
    const rel = Number(m.q2_relationship);
    const gender = Number(m.q3_gender);
    const marital = Number(m.q5_marital_status) || 1;
    const isMarried = marital === 2;

    let inferredSpouse = m.q7_spouse_serial_no || '';
    let inferredFatherInHh = m.q11_father_in_hh;
    let inferredFatherSNo = m.q11_father_serial_no;
    let inferredMotherInHh = m.q12_mother_in_hh;
    let inferredMotherSNo = m.q12_mother_serial_no;

    // ==========================================
    // 1. SMART SPOUSE RESOLUTION (Q.7)
    // ==========================================
    if (marital === 1) {
      // Unmarried: Spouse is Not Applicable
      inferredSpouse = '';
    } else if (rel === 1) {
      // Member is HEAD: Spouse MUST have relationship code 2
      if (headSpouse) {
        inferredSpouse = String(headSpouse.serial_no);
      } else {
        // No spouse in household (Widower / Separated / Spouse away)
        inferredSpouse = m.q7_spouse_serial_no || '00';
      }
    } else if (rel === 2) {
      // Member is SPOUSE OF HEAD: Spouse is Head (Member #1)
      inferredSpouse = String(headSerialNo);
    } else if (rel === 3 && isMarried && gender === 1 && daughtersInLaw.length === 1) {
      // Married son and only one daughter-in-law in household
      inferredSpouse = String(daughtersInLaw[0].serial_no);
    } else if (rel === 4 && daughtersInLaw.length === 1 && marriedSons.length === 1) {
      // Daughter-in-law and only one married son
      inferredSpouse = String(marriedSons[0].serial_no);
    }

    // ==========================================
    // 2. SMART FATHER RESOLUTION (Q.11)
    // ==========================================
    if (inferredFatherInHh === undefined || inferredFatherInHh === null || (!inferredFatherSNo && (rel === 3 || rel === 6))) {
      if (rel === 3) {
        // Child of Head (बेटा / बेटी):
        if (isHeadMale && (!head.q4b_age || Number(head.q4b_age) >= Number(m.q4b_age || 0) + 12)) {
          inferredFatherInHh = true;
          inferredFatherSNo = headSerialNo;
        } else if (isHeadFemale && headSpouse && Number(headSpouse.q3_gender) === 1) {
          inferredFatherInHh = true;
          inferredFatherSNo = headSpouse.serial_no;
        } else {
          inferredFatherInHh = false;
          inferredFatherSNo = null;
        }
      } else if (rel === 6) {
        // Grandchild (पोता / पोती): Father is son of Head
        if (marriedSons.length === 1) {
          inferredFatherInHh = true;
          inferredFatherSNo = marriedSons[0].serial_no;
        } else if (sons.length === 1) {
          inferredFatherInHh = true;
          inferredFatherSNo = sons[0].serial_no;
        } else {
          inferredFatherInHh = false;
          inferredFatherSNo = null;
        }
      } else if (rel === 1 || rel === 13) {
        // Head or Head's Sibling (भाई/बहन): Father MUST be code 12 (माता/पिता)
        if (headFather && (!m.q4b_age || !headFather.q4b_age || Number(headFather.q4b_age) > Number(m.q4b_age))) {
          inferredFatherInHh = true;
          inferredFatherSNo = headFather.serial_no;
        } else {
          inferredFatherInHh = false;
          inferredFatherSNo = null;
        }
      } else {
        inferredFatherInHh = false;
        inferredFatherSNo = null;
      }
    }

    // Invalidation Guard: Ensure father is logically and biologically valid
    if (inferredFatherSNo) {
      const selectedFather = members.find((f) => f.serial_no === Number(inferredFatherSNo));
      const childAge = Number(m.q4b_age || 0);
      const fatherAge = selectedFather ? Number(selectedFather.q4b_age || 0) : 0;

      if (!selectedFather ||
          Number(selectedFather.q3_gender) !== 1 ||
          (childAge > 0 && fatherAge > 0 && fatherAge < childAge) ||
          ((rel === 1 || rel === 13) && Number(selectedFather.q2_relationship) !== 12) ||
          (rel === 3 && Number(selectedFather.q2_relationship) === 3) ||
          Number(selectedFather.q2_relationship) === 13) {
        inferredFatherInHh = false;
        inferredFatherSNo = null;
      }
    }

    // ==========================================
    // 3. SMART MOTHER RESOLUTION (Q.12)
    // ==========================================
    if (inferredMotherInHh === undefined || inferredMotherInHh === null || (!inferredMotherSNo && (rel === 3 || rel === 6))) {
      if (rel === 3) {
        // Child of Head (बेटा / बेटी):
        if (isHeadFemale && (!head.q4b_age || !m.q4b_age || Number(head.q4b_age) > Number(m.q4b_age || 0))) {
          inferredMotherInHh = true;
          inferredMotherSNo = headSerialNo;
        } else if (isHeadMale && headSpouse && Number(headSpouse.q3_gender) === 2) {
          inferredMotherInHh = true;
          inferredMotherSNo = headSpouse.serial_no;
        } else {
          inferredMotherInHh = false;
          inferredMotherSNo = null;
        }
      } else if (rel === 6) {
        // Grandchild (पोता / पोती): Mother is daughter-in-law (बहू)
        if (daughtersInLaw.length === 1) {
          inferredMotherInHh = true;
          inferredMotherSNo = daughtersInLaw[0].serial_no;
        } else {
          inferredMotherInHh = false;
          inferredMotherSNo = null;
        }
      } else if (rel === 1 || rel === 13) {
        // Head or Head's Sibling (भाई/बहन): Mother MUST be code 12 (माता/पिता)
        if (headMother && (!m.q4b_age || !headMother.q4b_age || Number(headMother.q4b_age) > Number(m.q4b_age))) {
          inferredMotherInHh = true;
          inferredMotherSNo = headMother.serial_no;
        } else {
          inferredMotherInHh = false;
          inferredMotherSNo = null;
        }
      } else {
        inferredMotherInHh = false;
        inferredMotherSNo = null;
      }
    }

    // Invalidation Guard: Ensure mother is logically and biologically valid
    if (inferredMotherSNo) {
      const selectedMother = members.find((mot) => mot.serial_no === Number(inferredMotherSNo));
      const childAge = Number(m.q4b_age || 0);
      const motherAge = selectedMother ? Number(selectedMother.q4b_age || 0) : 0;

      if (!selectedMother ||
          Number(selectedMother.q3_gender) !== 2 ||
          (childAge > 0 && motherAge > 0 && motherAge < childAge) ||
          ((rel === 1 || rel === 13) && Number(selectedMother.q2_relationship) !== 12) ||
          (rel === 3 && Number(selectedMother.q2_relationship) === 3) ||
          Number(selectedMother.q2_relationship) === 13) {
        inferredMotherInHh = false;
        inferredMotherSNo = null;
      }
    }

    const finalFatherInHh = inferredFatherInHh !== undefined ? !!inferredFatherInHh : !!m.q11_father_in_hh;
    const finalFatherSNo = finalFatherInHh && inferredFatherSNo ? Number(inferredFatherSNo) : null;
    const finalMotherInHh = inferredMotherInHh !== undefined ? !!inferredMotherInHh : !!m.q12_mother_in_hh;
    const finalMotherSNo = finalMotherInHh && inferredMotherSNo ? Number(inferredMotherSNo) : null;

    // Smart Family Clone: Inherit religion, social category, caste, mother tongue, address from Head
    const finalReligion = m.q9_religion || head?.q9_religion || 1;
    const finalSocialCat = m.q10a_sc_st || head?.q10a_sc_st || 3;
    const finalCasteName = m.q10c_caste_name || head?.q10c_caste_name || '';
    const finalMotherTongue = m.q14a_mother_tongue || head?.q14a_mother_tongue || 'हिन्दी';
    const finalAddress = m.q30_permanent_address || head?.q30_permanent_address || '';

    return {
      ...m,
      q7_spouse_serial_no: inferredSpouse,
      q11_father_in_hh: finalFatherInHh,
      q11_father_serial_no: finalFatherSNo,
      q12_mother_in_hh: finalMotherInHh,
      q12_mother_serial_no: finalMotherSNo,
      q9_religion: finalReligion,
      q10a_sc_st: finalSocialCat,
      q10c_caste_name: finalCasteName,
      q14a_mother_tongue: finalMotherTongue,
      q30_permanent_address: finalAddress
    };
  });

  // ==========================================
  // 4. COUPLE MARRIAGE YEAR AUTO-SYNCHRONIZATION (Husband & Wife)
  // ==========================================
  // If two persons are husband and wife, their marriage year is identical.
  // Discover shared marriage year and auto-calculate q6_age_at_marriage for both.
  const coupleMarriageYears = new Map();

  // First pass: locate known marriage year for each husband-wife pair
  resolvedMembers.forEach((m) => {
    if (Number(m.q5_marital_status) === 2 && m.q7_spouse_serial_no) {
      const spouseSNo = Number(m.q7_spouse_serial_no);
      if (spouseSNo > 0) {
        const pairKey = [Math.min(m.serial_no, spouseSNo), Math.max(m.serial_no, spouseSNo)].join('_');
        const mYear = getMemberMarriageYear(m);
        if (mYear && !coupleMarriageYears.has(pairKey)) {
          coupleMarriageYears.set(pairKey, mYear);
        }
      }
    }
  });

  // Second pass: apply and synchronize marriage year & marriage age across both spouses
  return resolvedMembers.map((m) => {
    if (Number(m.q5_marital_status) === 2 && m.q7_spouse_serial_no) {
      const spouseSNo = Number(m.q7_spouse_serial_no);
      if (spouseSNo > 0) {
        const pairKey = [Math.min(m.serial_no, spouseSNo), Math.max(m.serial_no, spouseSNo)].join('_');
        const sharedMYear = coupleMarriageYears.get(pairKey);
        if (sharedMYear) {
          const bYear = getMemberBirthYear(m);
          let finalAgeAtMarriage = m.q6_age_at_marriage;
          if ((!finalAgeAtMarriage || finalAgeAtMarriage === '') && bYear) {
            const calcAge = sharedMYear - bYear;
            if (calcAge > 0 && (!m.q4b_age || calcAge <= Number(m.q4b_age))) {
              finalAgeAtMarriage = String(calcAge);
            }
          }
          return {
            ...m,
            marriage_year: String(sharedMYear),
            q6_age_at_marriage: finalAgeAtMarriage || m.q6_age_at_marriage
          };
        }
      }
    }
    return m;
  });
};

/**
 * Returns available members list for dropdowns with clean human-readable labels
 * Example: "1 - रमेश (मुखिया, 45 वर्ष, पुरुष)"
 */
export const getMemberDropdownOptions = (members = [], excludeSerialNo = null) => {
  return members
    .filter((m) => m.serial_no !== excludeSerialNo)
    .map((m) => {
      const relObj = RELATIONSHIP_CODES.find((r) => r.code === Number(m.q2_relationship));
      const relName = relObj ? relObj.label.replace(/^\d+\s*-\s*/, '').split(' (')[0] : 'सदस्य';
      const genderName = m.q3_gender === 1 ? 'पु.' : m.q3_gender === 2 ? 'महि.' : '';
      return {
        serial_no: m.serial_no,
        name: m.q1_name || `सदस्य #${m.serial_no}`,
        label: `${m.serial_no} - ${m.q1_name || 'अनाम'} (${relName}${genderName ? ', ' + genderName : ''}${m.q4b_age ? ', ' + m.q4b_age + ' वर्ष' : ''})`
      };
    });
};

/**
 * Logically filters valid potential fathers for a member.
 * Eliminates self, females, younger relatives, and supports all 32 official relationship codes.
 */
export const getPotentialFathers = (member, allMembers = []) => {
  if (!member || !Array.isArray(allMembers)) return [];

  const currentSNo = member.serial_no;
  const currentRel = Number(member.q2_relationship || 1);
  const currentAge = Number(member.q4b_age || 0);

  return allMembers.filter((candidate) => {
    // 1. Cannot be self
    if (candidate.serial_no === currentSNo) return false;

    // 2. Must be male
    if (Number(candidate.q3_gender) !== 1) return false;

    // 3. Biological sanity check: father cannot be younger than child if both ages are known
    const candidateAge = Number(candidate.q4b_age || 0);
    if (currentAge > 0 && candidateAge > 0 && candidateAge < currentAge) return false;

    const candRel = Number(candidate.q2_relationship || 0);

    // 4. Head (01) or Brother/Sister of Head (13): Father can be Parents (12)
    if (currentRel === 1 || currentRel === 13) {
      return candRel === 12;
    }

    // 5. Parents of Head (12): Father can be Paternal/Maternal Grandfather (18, 19)
    if (currentRel === 12) {
      return candRel === 18 || candRel === 19;
    }

    // 6. Spouse of Head (02): Father can be In-laws (20, 22) or Other Relative (30)
    if (currentRel === 2) {
      return candRel === 20 || candRel === 22 || candRel === 30;
    }

    // 7. Child of Head (03): Father is male Head (01) or Head's husband (02)
    if (currentRel === 3) {
      return (candRel === 1 || candRel === 2) && Number(candidate.q3_gender) === 1;
    }

    // 8. Son's child (06): Father is son of Head (03)
    if (currentRel === 6) {
      return candRel === 3 && Number(candidate.q3_gender) === 1;
    }

    // 9. Daughter's child (07): Father is Son-in-law (05)
    if (currentRel === 7) {
      return candRel === 5;
    }

    // 10. Nephew/Niece on brother's side (16): Father is Brother (13)
    if (currentRel === 16) {
      return candRel === 13;
    }

    // 11. Nephew/Niece on sister's side (17): Father is Sister's husband (15)
    if (currentRel === 17) {
      return candRel === 15;
    }

    // 12. Daughter-in-law (04) / Son-in-law (05): biological father is outside (or code 30)
    if (currentRel === 4 || currentRel === 5) {
      return candRel === 30;
    }

    // Exclude descendants / junior generations
    if ([3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17].includes(candRel)) return false;

    return true;
  });
};

/**
 * Logically filters valid potential mothers for a member.
 */
export const getPotentialMothers = (member, allMembers = []) => {
  if (!member || !Array.isArray(allMembers)) return [];

  const currentSNo = member.serial_no;
  const currentRel = Number(member.q2_relationship || 1);
  const currentAge = Number(member.q4b_age || 0);

  return allMembers.filter((candidate) => {
    // 1. Cannot be self
    if (candidate.serial_no === currentSNo) return false;

    // 2. Must be female
    if (Number(candidate.q3_gender) !== 2) return false;

    // 3. Biological sanity check: mother cannot be younger than child if both ages are known
    const candidateAge = Number(candidate.q4b_age || 0);
    if (currentAge > 0 && candidateAge > 0 && candidateAge < currentAge) return false;

    const candRel = Number(candidate.q2_relationship || 0);

    // 4. Head (01) or Brother/Sister of Head (13): Mother can be Parents (12)
    if (currentRel === 1 || currentRel === 13) {
      return candRel === 12;
    }

    // 5. Parents of Head (12): Mother can be Paternal/Maternal Grandmother (18, 19)
    if (currentRel === 12) {
      return candRel === 18 || candRel === 19;
    }

    // 6. Spouse of Head (02): Mother can be In-laws (20, 22) or Other Relative (30)
    if (currentRel === 2) {
      return candRel === 20 || candRel === 22 || candRel === 30;
    }

    // 7. Child of Head (03): Mother is female Head (01) or Head's wife (02)
    if (currentRel === 3) {
      return (candRel === 1 || candRel === 2) && Number(candidate.q3_gender) === 2;
    }

    // 8. Son's child (06): Mother is daughter-in-law (04)
    if (currentRel === 6) {
      return candRel === 4;
    }

    // 9. Daughter's child (07): Mother is daughter (03)
    if (currentRel === 7) {
      return candRel === 3 && Number(candidate.q3_gender) === 2;
    }

    // 10. Nephew/Niece on brother's side (16): Mother is Brother's wife (14)
    if (currentRel === 16) {
      return candRel === 14;
    }

    // 11. Nephew/Niece on sister's side (17): Mother is Sister (13)
    if (currentRel === 17) {
      return candRel === 13;
    }

    // 12. Daughter-in-law (04) / Son-in-law (05): biological mother is outside (or code 30)
    if (currentRel === 4 || currentRel === 5) {
      return candRel === 30;
    }

    // Exclude descendants / junior generations
    if ([3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17].includes(candRel)) return false;

    return true;
  });
};
