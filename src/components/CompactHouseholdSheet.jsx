import React, { memo } from 'react';
import {
  RELATIONSHIP_CODES,
  GENDER_CODES,
  MARITAL_STATUS_CODES,
  RELIGION_CODES,
  DISABILITY_CODES,
  EDUCATION_STATUS_CODES,
  EDUCATION_LEVEL_CODES,
  WORK_LAST_YEAR_CODES,
  ECONOMIC_ACTIVITY_CODES,
  WORKER_CLASS_CODES,
  NON_ECONOMIC_ACTIVITY_CODES,
  COMMUTE_MODE_CODES,
  MIGRATION_REASON_CODES
} from '../constants/censusCodes';
import { formatBilingualName } from '../utils/hindiTransliteration';

/**
 * CompactDigitBoxes: High-density digit boxes for concise A4 print & PDF
 */
function CompactDigitBoxes({ value, count = 1, className = '' }) {
  const str = String(value ?? '').replace(/\D/g, '');
  const padded = str.padStart(count, ' ');
  const chars = padded.slice(-count).split('');

  return (
    <span className={`inline-flex border border-slate-900 bg-white align-middle leading-none ${className}`}>
      {chars.map((char, i) => (
        <span
          key={i}
          className="w-2.5 h-3.5 border-r last:border-r-0 border-slate-600 font-mono text-[8px] font-black flex items-center justify-center text-slate-950"
        >
          {char.trim()}
        </span>
      ))}
    </span>
  );
}

/**
 * CompactSingleBox: 1-digit code box
 */
function CompactSingleBox({ value, emptyDash = true, className = '' }) {
  const val = value !== undefined && value !== null && value !== '' ? String(value) : (emptyDash ? '—' : '');
  return (
    <span className={`w-3.5 h-3.5 border border-slate-900 font-mono text-[8.5px] font-black flex items-center justify-center bg-white text-slate-950 mx-auto ${className}`}>
      {val}
    </span>
  );
}

/**
 * CompactDateBoxes: DD MM YYYY date boxes
 */
function CompactDateBoxes({ dobString }) {
  if (!dobString || !dobString.includes('/')) {
    return <CompactDigitBoxes value="" count={8} />;
  }
  const parts = dobString.split('/');
  const day = (parts[0] || '').padStart(2, ' ');
  const month = (parts[1] || '').padStart(2, ' ');
  const year = (parts[2] || '').padStart(4, ' ');
  return <CompactDigitBoxes value={`${day}${month}${year}`} count={8} />;
}

/**
 * CompactHouseholdSheet
 * Renders Side A + Side B together on a single concise A4 Landscape page.
 * Max 8 members per page chunk.
 */
export const CompactHouseholdSheet = memo(function CompactHouseholdSheet({
  household,
  members = [],
  settings,
  chunkIndex = 0,
  totalChunks = 1
}) {
  if (!household) return null;

  const isDraft = household.status === 'draft';
  const isSelfEnumerated = Boolean(household.is_self_enumerated);
  const headName = household.head_name || (members[0] ? members[0].q1_name : 'अज्ञात');

  return (
    <div
      className={`compact-proforma-sheet w-[1122px] min-h-[790px] max-h-[792px] bg-white text-slate-950 p-3 mx-auto relative flex flex-col justify-between box-border overflow-hidden print:w-full print:p-2 print:page-break-after-always border ${
        isDraft ? 'border-2 border-red-600 bg-red-50/20' : 'border-slate-800'
      }`}
      style={{ boxSizing: 'border-box' }}
    >
      {/* Draft Watermark if incomplete */}
      {isDraft && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.04] select-none overflow-hidden z-0">
          <span className="text-red-700 font-black text-7xl transform -rotate-25 whitespace-nowrap tracking-widest uppercase">
            DRAFT • अपूर्ण प्रपत्र
          </span>
        </div>
      )}

      {/* ── TOP HEADER SECTION ── */}
      <div className="relative z-10 border-b border-slate-900 pb-1.5 mb-1.5 shrink-0">
        <div className="flex items-center justify-between">
          <div className="text-left w-1/4">
            <div className="text-[8px] font-bold uppercase tracking-wider text-slate-600">
              भारत सरकार • गृह मंत्रालय
            </div>
            <div className="text-[8px] text-slate-600 font-medium">
              महारजिस्ट्रार एवं जनगणना आयुक्त कार्यालय
            </div>
          </div>

          <div className="text-center flex-1">
            <h1 className="text-sm font-black tracking-wide uppercase text-slate-950 leading-tight">
              परिवार प्रपत्र • संकलित पंजिका (HOUSEHOLD SCHEDULE - ALL-IN-ONE)
            </h1>
            <div className="text-[8.5px] font-bold text-slate-700">
              राष्ट्रीय जनसंख्या गणना • साइड A (प्र. 1-17) एवं साइड B (प्र. 18-40)
            </div>
          </div>

          <div className="text-right w-1/4 flex flex-col items-end">
            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
              isDraft ? 'bg-red-600 text-white' : 'bg-slate-900 text-white'
            }`}>
              {isDraft ? '⚠️ ड्राफ्ट प्रपत्र' : 'अंतिम आधिकारिक प्रपत्र'}
              {totalChunks > 1 ? ` (भाग ${chunkIndex + 1}/${totalChunks})` : ''}
            </span>
            <span className="text-[7.5px] text-slate-500 font-mono mt-0.5">
              प्रपत्र सं.: {household.building_no}-{household.census_house_no}-{household.household_no}
            </span>
          </div>
        </div>

        {/* Location & Identification Metadata Bar */}
        <div className="mt-1 bg-slate-50 border border-slate-700 p-1 text-[8.5px] flex items-center justify-between flex-wrap gap-x-2 gap-y-0.5">
          <div className="flex items-center gap-2">
            <span>
              <strong className="text-slate-700">राज्य: </strong>
              <span className="font-bold">{household.state_name || settings?.state_name || 'उत्तर प्रदेश'}</span>
              <CompactDigitBoxes value={household.state_code || '09'} count={2} className="ml-0.5" />
            </span>
            <span>
              <strong className="text-slate-700">जिला: </strong>
              <span className="font-bold">{household.district_name || settings?.district_name || 'मथुरा'}</span>
              <CompactDigitBoxes value={household.district_code || '14'} count={2} className="ml-0.5" />
            </span>
            <span>
              <strong className="text-slate-700">तहसील/ब्लॉक: </strong>
              <span className="font-bold">{household.tehsil_block || settings?.tehsil_block || 'मथुरा'}</span>
              <CompactDigitBoxes value={household.tehsil_code || '001'} count={3} className="ml-0.5" />
            </span>
            <span>
              <strong className="text-slate-700">वार्ड/गाँव: </strong>
              <span className="font-black text-[#0B3B60]">{household.ward_village_name || settings?.ward_village_name || '—'}</span>
              <CompactDigitBoxes value={household.village_code || settings?.village_code || '001'} count={3} className="ml-0.5" />
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span>
              <strong>भवन सं.: </strong>
              <CompactDigitBoxes value={household.building_no} count={3} />
            </span>
            <span>
              <strong>मकान सं.: </strong>
              <CompactDigitBoxes value={household.census_house_no} count={3} />
            </span>
            <span>
              <strong>ब्लॉक: </strong>
              <CompactDigitBoxes value={household.enumeration_block_no || '001'} count={3} />
            </span>
            <span>
              <strong>परिवार सं.: </strong>
              <CompactDigitBoxes value={household.household_no} count={3} />
            </span>
            <span>
              <strong>प्रकार: </strong>
              <CompactSingleBox value={household.household_type || 1} />
            </span>
            <span>
              <strong>सदस्य: </strong>
              <CompactDigitBoxes value={isSelfEnumerated ? (household.total_members || 1) : members.length} count={2} />
            </span>
            {household.se_id && (
              <span className="bg-amber-100 border border-slate-700 px-1 py-0.2 rounded font-mono font-bold text-[8px]">
                SE ID: {household.se_id}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── SIDE A (Questions 1 to 17) ── */}
      <div className="relative z-10 mb-1 shrink-0">
        <div className="flex items-center justify-between bg-slate-800 text-white px-2 py-0.5 text-[8.5px] font-black tracking-wide">
          <span>साइड - A : व्यक्ति विवरण (प्र. 1 से 17) — परिवार: {headName}</span>
          <span className="text-[7.5px] text-amber-300">व्यक्तिगत, सामाजिक, शैक्षिक एवं पारिवारिक संबंध</span>
        </div>

        <div className="border border-slate-900 overflow-hidden">
          <table className="w-full border-collapse text-center text-[8px] leading-tight">
            <thead>
              <tr className="bg-slate-200 border-b border-slate-800 font-black text-slate-950">
                <th className="border-r border-slate-600 p-0.5 w-5">क्र.</th>
                <th className="border-r border-slate-600 p-0.5 w-28 text-left">Q.1 व्यक्ति का नाम</th>
                <th className="border-r border-slate-600 p-0.5 w-14">Q.2 सम्बन्ध</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.3 लिंग</th>
                <th className="border-r border-slate-600 p-0.5 w-20">Q.4 जन्म तिथि/आयु</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.5 स्थिति</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.6 वि.आयु</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.7 पति/पत्नी</th>
                <th className="border-r border-slate-600 p-0.5 w-9">Q.8 राष्ट्र</th>
                <th className="border-r border-slate-600 p-0.5 w-10">Q.9 धर्म</th>
                <th className="border-r border-slate-600 p-0.5 w-20 text-left">Q.10 जाति/वर्ग</th>
                <th className="border-r border-slate-600 p-0.5 w-18 text-left">Q.11 पिता</th>
                <th className="border-r border-slate-600 p-0.5 w-18 text-left">Q.12 माता</th>
                <th className="border-r border-slate-600 p-0.5 w-12">Q.13 दिव्यांग</th>
                <th className="border-r border-slate-600 p-0.5 w-14">Q.14 भाषा</th>
                <th className="border-r border-slate-600 p-0.5 w-10">Q.15 साक्षर</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.16 शिक्षा</th>
                <th className="p-0.5 w-12">Q.17 स्तर/विषय</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 ? (
                <tr className="border-b border-slate-400 h-6">
                  <td colSpan={18} className="text-center text-slate-400 py-2 italic text-[8.5px]">
                    परिवार में कोई सदस्य दर्ज नहीं है
                  </td>
                </tr>
              ) : (
                members.map((m, idx) => {
                  const rowNum = m.serial_no || idx + 1;
                  const bName = formatBilingualName(m.q1_name);
                  const relLabel = RELATIONSHIP_CODES.find((r) => r.code === Number(m.q2_relationship))?.label?.replace(/^\d+\s*-\s*/, '') || '—';

                  return (
                    <tr key={m.local_id || idx} className="border-b border-slate-700 h-5.5 hover:bg-slate-50">
                      {/* S.No */}
                      <td className="border-r border-slate-600 p-0.5 font-black bg-slate-100 font-mono text-[8.5px]">
                        {rowNum}
                      </td>

                      {/* Q.1 Name */}
                      <td className="border-r border-slate-600 p-0.5 text-left font-bold truncate max-w-[110px]">
                        <span className="font-serifHindi text-[9px] text-slate-950 block truncate">{bName.hindi}</span>
                        {bName.isTransliterated && (
                          <span className="text-[7.5px] text-slate-500 font-mono uppercase block truncate leading-none">
                            {bName.english}
                          </span>
                        )}
                      </td>

                      {/* Q.2 Relationship */}
                      <td className="border-r border-slate-600 p-0.5">
                        <div className="text-[7.5px] truncate max-w-[55px] mx-auto text-slate-700 leading-none">
                          {relLabel}
                        </div>
                        <CompactDigitBoxes value={m.q2_relationship} count={2} />
                      </td>

                      {/* Q.3 Gender */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={m.q3_gender} />
                      </td>

                      {/* Q.4 DOB & Age */}
                      <td className="border-r border-slate-600 p-0.5">
                        {m.q4a_dob ? <CompactDateBoxes dobString={m.q4a_dob} /> : <span className="text-[7.5px] text-slate-400">—</span>}
                        <div className="leading-none mt-0.5">
                          <span className="text-[7.5px] text-slate-600 font-bold">आयु: </span>
                          <span className="font-mono font-black text-[8.5px]">{m.q4b_age ?? '—'}</span>
                        </div>
                      </td>

                      {/* Q.5 Marital Status */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={m.q5_marital_status} />
                      </td>

                      {/* Q.6 Age at Marriage */}
                      <td className="border-r border-slate-600 p-0.5">
                        {Number(m.q5_marital_status) >= 2 ? (
                          <CompactDigitBoxes value={m.q6_age_at_marriage} count={2} />
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Q.7 Spouse Serial No */}
                      <td className="border-r border-slate-600 p-0.5">
                        {m.q7_spouse_serial_no ? (
                          <CompactDigitBoxes value={m.q7_spouse_serial_no} count={2} />
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Q.8 Nationality */}
                      <td className="border-r border-slate-600 p-0.5 font-mono text-[8px]">
                        {m.q8_nationality === 'भारत' ? 'भारत' : '99'}
                      </td>

                      {/* Q.9 Religion */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={m.q9_religion} />
                      </td>

                      {/* Q.10 Caste / Category */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px]">
                        <span className="font-bold block truncate">
                          {m.q10a_sc_st === 1 ? 'SC' : m.q10a_sc_st === 2 ? 'ST' : 'सामान्य'}
                          {m.q10c_caste_name ? ` (${m.q10c_caste_name})` : ''}
                        </span>
                      </td>

                      {/* Q.11 Father Details */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px] truncate max-w-[70px]">
                        {m.q11_father_in_hh && m.q11_father_serial_no ? (
                          <span className="font-bold text-blue-900">क्र. #{m.q11_father_serial_no}</span>
                        ) : (
                          <span className="truncate block font-semibold">{m.q11_father_name || '—'}</span>
                        )}
                      </td>

                      {/* Q.12 Mother Details */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px] truncate max-w-[70px]">
                        {m.q12_mother_in_hh && m.q12_mother_serial_no ? (
                          <span className="font-bold text-blue-900">क्र. #{m.q12_mother_serial_no}</span>
                        ) : (
                          <span className="truncate block font-semibold">{m.q12_mother_name || '—'}</span>
                        )}
                      </td>

                      {/* Q.13 Disability */}
                      <td className="border-r border-slate-600 p-0.5">
                        <div className="flex items-center justify-center gap-0.5">
                          <CompactSingleBox value={m.q13a_disabled} />
                          {m.q13a_disabled === 1 && m.q13b_disability_types?.[0] && (
                            <span className="font-mono text-[7.5px] font-bold text-blue-900">
                              [{m.q13b_disability_types[0]}]
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Q.14 Languages */}
                      <td className="border-r border-slate-600 p-0.5 text-[8px] truncate max-w-[60px]">
                        <span className="font-bold block truncate">{m.q14a_mother_tongue || 'हिन्दी'}</span>
                      </td>

                      {/* Q.15 Literacy */}
                      <td className="border-r border-slate-600 p-0.5">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-[7.5px]">क:</span><CompactSingleBox value={m.q15a_literacy} />
                          <span className="text-[7.5px]">ख:</span><CompactSingleBox value={m.q15b_digital_literate} />
                        </div>
                      </td>

                      {/* Q.16 Education Status */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={m.q16_education_status} />
                      </td>

                      {/* Q.17 Highest Level */}
                      <td className="p-0.5">
                        <div className="flex items-center justify-center gap-0.5">
                          <CompactDigitBoxes value={m.q17a_highest_education} count={2} />
                          {Number(m.q17a_highest_education) >= 11 && m.q17b_subject && (
                            <span className="font-mono text-[7.5px]">.{m.q17b_subject}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── SIDE B (Questions 18 to 40) ── */}
      <div className="relative z-10 mb-1 shrink-0">
        <div className="flex items-center justify-between bg-slate-800 text-white px-2 py-0.5 text-[8.5px] font-black tracking-wide">
          <span>साइड - B : कार्य, प्रवासन, प्रजनन एवं पहचान विवरण (प्र. 18 से 40)</span>
          <span className="text-[7.5px] text-amber-300">आर्थिक स्थिति, जन्मस्थान, स्थायी पता, आधार व पहचान दस्तावेज</span>
        </div>

        <div className="border border-slate-900 overflow-hidden">
          <table className="w-full border-collapse text-center text-[8px] leading-tight">
            <thead>
              <tr className="bg-slate-200 border-b border-slate-800 font-black text-slate-950">
                <th className="border-r border-slate-600 p-0.5 w-5">क्र.</th>
                <th className="border-r border-slate-600 p-0.5 w-24 text-left">नाम</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.18 काम</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.19 श्रेणी</th>
                <th className="border-r border-slate-600 p-0.5 w-16 text-left">Q.20 व्यवसाय</th>
                <th className="border-r border-slate-600 p-0.5 w-16 text-left">Q.21 उद्योग</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.22 वर्ग</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.23 गैर-आ.</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.24 तलाश</th>
                <th className="border-r border-slate-600 p-0.5 w-11">Q.25 यात्रा</th>
                <th className="border-r border-slate-600 p-0.5 w-16 text-left">Q.26 जन्मस्थान</th>
                <th className="border-r border-slate-600 p-0.5 w-16 text-left">Q.27 पूर्व निवास</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.28 कारण</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.29 अवधि</th>
                <th className="border-r border-slate-600 p-0.5 w-16 text-left">Q.30 स्थायी पता</th>
                <th className="border-r border-slate-600 p-0.5 w-12">Q.31-33 प्रजनन</th>
                <th className="border-r border-slate-600 p-0.5 w-8">Q.34 टीका</th>
                <th className="border-r border-slate-600 p-0.5 w-7">Q.35 बैंक</th>
                <th className="border-r border-slate-600 p-0.5 w-22">Q.36 मोबाइल (10)</th>
                <th className="border-r border-slate-600 p-0.5 w-24">Q.37 आधार (12)</th>
                <th className="border-r border-slate-600 p-0.5 w-7">Q.38 EPIC</th>
                <th className="border-r border-slate-600 p-0.5 w-7">Q.39 पास.</th>
                <th className="p-0.5 w-7">Q.40 DL</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 ? (
                <tr className="border-b border-slate-400 h-6">
                  <td colSpan={23} className="text-center text-slate-400 py-2 italic text-[8.5px]">
                    परिवार में कोई सदस्य दर्ज नहीं है
                  </td>
                </tr>
              ) : (
                members.map((m, idx) => {
                  const rowNum = m.serial_no || idx + 1;
                  const bName = formatBilingualName(m.q1_name);
                  const memAge = Number(m.q4b_age) || 0;

                  return (
                    <tr key={m.local_id || idx} className="border-b border-slate-700 h-5.5 hover:bg-slate-50">
                      {/* S.No */}
                      <td className="border-r border-slate-600 p-0.5 font-black bg-slate-100 font-mono text-[8.5px]">
                        {rowNum}
                      </td>

                      {/* Name */}
                      <td className="border-r border-slate-600 p-0.5 text-left font-bold truncate max-w-[95px]">
                        <span className="font-serifHindi text-[8.5px] text-slate-950 truncate block leading-none">
                          {bName.hindi}
                        </span>
                      </td>

                      {/* Q.18 Work Status */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={m.q18_work_last_year} />
                      </td>

                      {/* Q.19 Activity Category */}
                      <td className="border-r border-slate-600 p-0.5">
                        {m.q18_work_last_year <= 3 ? <CompactSingleBox value={m.q19_economic_activity} /> : <span className="text-slate-300">—</span>}
                      </td>

                      {/* Q.20 Occupation */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px] truncate max-w-[65px]">
                        {m.q18_work_last_year <= 3 && m.q19_economic_activity >= 3 ? (m.q20_occupation || '—') : <span className="text-slate-300">—</span>}
                      </td>

                      {/* Q.21 Industry */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px] truncate max-w-[65px]">
                        {m.q18_work_last_year <= 3 && m.q19_economic_activity >= 3 ? (m.q21_industry || '—') : <span className="text-slate-300">—</span>}
                      </td>

                      {/* Q.22 Worker Class */}
                      <td className="border-r border-slate-600 p-0.5">
                        {m.q18_work_last_year <= 3 && m.q19_economic_activity >= 3 ? <CompactSingleBox value={m.q22_worker_class} /> : <span className="text-slate-300">—</span>}
                      </td>

                      {/* Q.23 Non-Economic */}
                      <td className="border-r border-slate-600 p-0.5">
                        {m.q18_work_last_year >= 2 ? <CompactSingleBox value={m.q23_non_economic_activity} /> : <span className="text-slate-300">—</span>}
                      </td>

                      {/* Q.24 Seeking Work */}
                      <td className="border-r border-slate-600 p-0.5">
                        {m.q18_work_last_year >= 2 ? <CompactSingleBox value={m.q24_seeking_work} /> : <span className="text-slate-300">—</span>}
                      </td>

                      {/* Q.25 Commute */}
                      <td className="border-r border-slate-600 p-0.5 text-[7.5px]">
                        {m.q18_work_last_year <= 3 ? (
                          <span>{m.q25a_travel_distance_km || 0}km/{m.q25c_travel_mode || '—'}</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Q.26 Birth Place */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px] truncate max-w-[65px]">
                        {m.q26_birth_place_type === 'here' ? (
                          <span className="font-bold text-emerald-800 truncate block">
                            {m.q26_birth_village ? `${m.q26_birth_village}` : 'यहीं [✓]'}
                          </span>
                        ) : (
                          <span className="truncate block">{m.q26_birth_place_details || 'अन्यत्र'}</span>
                        )}
                      </td>

                      {/* Q.27 Last Residence */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px] truncate max-w-[65px]">
                        {m.q27_last_residence_type === 'here' ? (
                          <span className="font-bold text-emerald-800 truncate block">
                            {m.q27_last_residence_village ? `${m.q27_last_residence_village}` : 'यहीं [✓]'}
                          </span>
                        ) : (
                          <span className="truncate block">{m.q27_last_residence_details || 'अन्यत्र'}</span>
                        )}
                      </td>

                      {/* Q.28 Migration Reason */}
                      <td className="border-r border-slate-600 p-0.5">
                        {m.q27_last_residence_type !== 'here' ? <CompactSingleBox value={m.q28_migration_reason} /> : <span className="text-slate-300">—</span>}
                      </td>

                      {/* Q.29 Duration */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactDigitBoxes value={m.q29_residence_duration_years ?? '00'} count={2} />
                      </td>

                      {/* Q.30 Permanent Address */}
                      <td className="border-r border-slate-600 p-0.5 text-left text-[8px] truncate max-w-[65px]">
                        {m.q30_permanent_address_same ? (
                          <span className="font-semibold text-slate-600">समान [✓]</span>
                        ) : (
                          <span className="truncate block">{m.q30_permanent_address || '—'}</span>
                        )}
                      </td>

                      {/* Q.31-33 Fertility */}
                      <td className="border-r border-slate-600 p-0.5 text-[7.5px] leading-tight">
                        {m.q3_gender === 2 && Number(m.q5_marital_status) >= 2 ? (
                          <span>
                            जी:{m.q32_children_surviving_female || 0}/{m.q32_children_surviving_male || 0} • कु:{m.q31_children_ever_born_female || 0}/{m.q31_children_ever_born_male || 0}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Q.34 Covid */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={m.q34a_covid_vaccinated || 1} />
                      </td>

                      {/* Q.35 Bank */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={m.q35_bank_accounts_count ?? 1} />
                      </td>

                      {/* Q.36 Mobile */}
                      <td className="border-r border-slate-600 p-0.5 font-mono text-[8px]">
                        <CompactDigitBoxes value={m.q36_mobile_number || ''} count={10} />
                      </td>

                      {/* Q.37 Aadhaar */}
                      <td className="border-r border-slate-600 p-0.5 font-mono text-[8px]">
                        {m.q37_aadhaar_number && m.q37_aadhaar_number !== 'नहीं' ? (
                          <CompactDigitBoxes value={m.q37_aadhaar_number} count={12} />
                        ) : (
                          <span className="text-slate-400">उपलब्ध नहीं</span>
                        )}
                      </td>

                      {/* Q.38 EPIC */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={memAge >= 18 ? (m.q38_voter_id_epic && m.q38_voter_id_epic !== 'नहीं' ? '1' : '2') : '2'} />
                      </td>

                      {/* Q.39 Passport */}
                      <td className="border-r border-slate-600 p-0.5">
                        <CompactSingleBox value={memAge >= 18 ? (m.q39_passport_number && m.q39_passport_number !== 'नहीं' ? '1' : '2') : '2'} />
                      </td>

                      {/* Q.40 DL */}
                      <td className="p-0.5">
                        <CompactSingleBox value={memAge >= 18 ? (m.q40_driving_license || 2) : 2} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── OFFICIAL FOOTER: SIGNATURES & SUMMARY ── */}
      <div className="relative z-10 border-t-2 border-slate-900 pt-1 mt-auto shrink-0 text-[8.5px] bg-slate-50 p-1 rounded-sm">
        <div className="grid grid-cols-4 gap-2 items-center text-slate-800">
          <div>
            <span className="font-bold block">प्रगणक (Enumerator):</span>
            <span className="font-mono text-[8px]">हस्ताक्षर: __________________</span>
            <span className="block text-[7.5px] text-slate-500">दिनांक: {new Date().toLocaleDateString('en-GB')}</span>
          </div>

          <div>
            <span className="font-bold block">पर्यवेक्षक (Supervisor):</span>
            <span className="font-mono text-[8px]">हस्ताक्षर: __________________</span>
            <span className="block text-[7.5px] text-slate-500">दिनांक: _________</span>
          </div>

          <div>
            <span className="font-bold block">परिवार मुखिया/सदस्य:</span>
            <span className="font-mono text-[8px]">हस्ताक्षर/अँगूठा: ____________</span>
            <span className="block text-[7.5px] text-slate-500">नाम: {headName}</span>
          </div>

          <div className="text-right">
            <span className="font-bold text-slate-900 block">
              भवन #{household.building_no} • मकान #{household.census_house_no} • परिवार #{household.household_no}
            </span>
            <span className="text-[7.5px] text-slate-600 block">
              गाँव/वार्ड: {household.ward_village_name || settings?.ward_village_name || '—'}
            </span>
            <span className="text-[7.5px] font-black text-[#0B3B60]">
              {isDraft ? '⚠️ ड्राफ्ट प्रतिलिपि' : 'सत्यापित अभिलेख प्रतिलिपि'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
