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
 * DigitBoxes: Table-based digit box container.
 * Uses native <table> and <td> with explicit borders so rendering engines (and html2canvas)
 * NEVER drop borders, clip text, or collapse box widths.
 */
export function DigitBoxes({
  value,
  count = 1,
  width = 14,
  height = 19,
  fontSize = 11,
  padWithZero = false,
  style = {}
}) {
  const digitsOnly = String(value ?? '').replace(/\D/g, '');
  let padded = '';
  if (padWithZero) {
    padded = digitsOnly ? digitsOnly.padStart(count, '0') : ''.padStart(count, '0');
  } else {
    padded = digitsOnly.padStart(count, ' ');
  }
  const chars = padded.slice(-count).split('');

  return (
    <table
      style={{
        display: 'inline-table',
        borderCollapse: 'collapse',
        border: '1.5px solid #000000',
        backgroundColor: '#ffffff',
        verticalAlign: 'middle',
        margin: '0 1px',
        padding: 0,
        ...style
      }}
    >
      <tbody>
        <tr>
          {chars.map((ch, i) => (
            <td
              key={i}
              style={{
                width: `${width}px`,
                height: `${height}px`,
                minWidth: `${width}px`,
                maxWidth: `${width}px`,
                textAlign: 'center',
                verticalAlign: 'middle',
                fontSize: `${fontSize}px`,
                fontWeight: '900',
                fontFamily: "'JetBrains Mono', 'Consolas', monospace",
                color: '#000000',
                borderRight: i === chars.length - 1 ? 'none' : '1px solid #475569',
                padding: 0,
                lineHeight: `${height}px`,
                boxSizing: 'border-box'
              }}
            >
              {ch && ch.trim() ? ch : '\u00A0'}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

/**
 * SingleBox: Single code box (1 digit or dash) with guaranteed center alignment
 */
export function SingleBox({ value, emptyDash = true, style = {} }) {
  const val = value !== undefined && value !== null && value !== '' ? String(value) : (emptyDash ? '—' : '\u00A0');
  return (
    <table
      style={{
        display: 'inline-table',
        borderCollapse: 'collapse',
        border: '1.5px solid #000000',
        backgroundColor: '#ffffff',
        verticalAlign: 'middle',
        margin: '0 auto',
        padding: 0,
        ...style
      }}
    >
      <tbody>
        <tr>
          <td
            style={{
              width: '19px',
              height: '19px',
              minWidth: '19px',
              maxWidth: '19px',
              textAlign: 'center',
              verticalAlign: 'middle',
              fontSize: '11px',
              fontWeight: '900',
              fontFamily: "'JetBrains Mono', 'Consolas', monospace",
              color: '#000000',
              padding: 0,
              lineHeight: '19px',
              boxSizing: 'border-box'
            }}
          >
            {val}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/**
 * DateBoxes: DD MM YYYY date boxes matching official schedule
 */
export function DateBoxes({ dobString }) {
  if (!dobString) {
    return null;
  }
  const clean = String(dobString).trim();
  let day = '', month = '', year = '';
  if (clean.includes('/')) {
    const parts = clean.split('/');
    day = (parts[0] || '').padStart(2, '0');
    month = (parts[1] || '').padStart(2, '0');
    year = (parts[2] || '').padStart(4, '0');
  } else if (clean.includes('-')) {
    const parts = clean.split('-');
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      year = parts[0];
      month = (parts[1] || '').padStart(2, '0');
      day = (parts[2] || '').padStart(2, '0');
    } else {
      // DD-MM-YYYY
      day = (parts[0] || '').padStart(2, '0');
      month = (parts[1] || '').padStart(2, '0');
      year = (parts[2] || '').padStart(4, '0');
    }
  } else {
    const digits = clean.replace(/\D/g, '');
    if (digits.length === 8) {
      return <DigitBoxes value={digits} count={8} width={11.5} height={16} fontSize={10} padWithZero={true} />;
    }
    return null;
  }
  return <DigitBoxes value={`${day}${month}${year}`} count={8} width={11.5} height={16} fontSize={10} padWithZero={true} />;
}

/**
 * CompactHouseholdSheet:
 * Concise 1-page per household official government census schedule.
 * Contains Header, Location details, Side A (Q.1-17), Side B (Q.18-40), and Official Signatures.
 * Width: 1360px, Height: 962px (Exact 1.414 A4 Landscape aspect ratio).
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
      className="compact-proforma-sheet"
      style={{
        width: '1360px',
        minHeight: '960px',
        maxHeight: '962px',
        backgroundColor: isDraft ? '#fff8f8' : '#ffffff',
        color: '#000000',
        padding: '10px 14px',
        margin: '0 auto',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        overflow: 'hidden',
        border: isDraft ? '2.5px solid #dc2626' : '2px solid #000000',
        fontFamily: "'Noto Sans Devanagari', 'Hind', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
      }}
    >
      {/* Draft Background Watermark */}
      {isDraft && (
        <div style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.05,
          userSelect: 'none',
          overflow: 'hidden',
          zIndex: 0
        }}>
          <span style={{
            color: '#dc2626',
            fontWeight: 900,
            fontSize: '90px',
            transform: 'rotate(-20deg)',
            whiteSpace: 'nowrap',
            letterSpacing: '8px',
            textTransform: 'uppercase'
          }}>
            DRAFT • अपूर्ण प्रपत्र
          </span>
        </div>
      )}

      {/* ── TOP HEADER SECTION ── */}
      <div style={{ position: 'relative', zIndex: 10, borderBottom: '2px solid #000000', paddingBottom: '6px', marginBottom: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ width: '22%' }}>
            <div style={{ fontSize: '9.5px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#475569' }}>
              भारत सरकार • गृह मंत्रालय
            </div>
            <div style={{ fontSize: '9px', color: '#475569', fontWeight: 700 }}>
              महारजिस्ट्रार एवं जनगणना आयुक्त कार्यालय
            </div>
          </div>

          <div style={{ textAlign: 'center', flex: 1 }}>
            <h1 style={{ fontSize: '15px', fontWeight: 900, letterSpacing: '0.5px', textTransform: 'uppercase', color: '#000000', margin: 0, lineHeight: 1.2 }}>
              परिवार प्रपत्र • संकलित पंजिका (HOUSEHOLD SCHEDULE - ALL-IN-ONE)
            </h1>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#334155' }}>
              राष्ट्रीय जनसंख्या गणना • साइड A (प्र. 1 से 17) एवं साइड B (प्र. 18 से 40)
            </div>
          </div>

          <div style={{ width: '22%', textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{
              display: 'inline-block',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '10px',
              fontWeight: 900,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              backgroundColor: isDraft ? '#dc2626' : '#000000',
              color: '#ffffff'
            }}>
              {isDraft ? '⚠️ ड्राफ्ट प्रपत्र' : 'अंतिम आधिकारिक प्रपत्र'}
              {totalChunks > 1 ? ` (भाग ${chunkIndex + 1}/${totalChunks})` : ''}
            </span>
            <div style={{ fontSize: '9.5px', color: '#475569', fontFamily: 'monospace', fontWeight: 800, marginTop: '2px' }}>
              प्रपत्र सं.: {household.building_no || '001'}-{household.census_house_no || '001'}-{household.household_no || '001'}
            </div>
          </div>
        </div>

        {/* Location & Identification Metadata Bar */}
        <div style={{
          marginTop: '6px',
          backgroundColor: isDraft ? '#fff1f2' : '#f8fafc',
          border: isDraft ? '1.5px solid #f87171' : '1.5px solid #475569',
          padding: '4px 8px',
          fontSize: '11px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <span>
              <strong style={{ color: '#475569' }}>राज्य: </strong>
              <span style={{ fontWeight: 800 }}>{household.state_name || settings?.state_name || 'उत्तर प्रदेश'}</span>
              <DigitBoxes value={household.state_code || '09'} count={2} width={13} height={18} fontSize={11} padWithZero={true} style={{ marginLeft: '4px' }} />
            </span>
            <span>
              <strong style={{ color: '#475569' }}>जिला: </strong>
              <span style={{ fontWeight: 800 }}>{household.district_name || settings?.district_name || 'मथुरा'}</span>
              <DigitBoxes value={household.district_code || '14'} count={2} width={13} height={18} fontSize={11} padWithZero={true} style={{ marginLeft: '4px' }} />
            </span>
            <span>
              <strong style={{ color: '#475569' }}>तहसील/ब्लॉक: </strong>
              <span style={{ fontWeight: 800 }}>{household.tehsil_block || settings?.tehsil_block || 'मथुरा'}</span>
              <DigitBoxes value={household.tehsil_code || '001'} count={3} width={13} height={18} fontSize={11} padWithZero={true} style={{ marginLeft: '4px' }} />
            </span>
            <span>
              <strong style={{ color: '#475569' }}>वार्ड/गाँव: </strong>
              <span style={{ fontWeight: 900, color: '#0B3B60' }}>{household.ward_village_name || settings?.ward_village_name || '—'}</span>
              <DigitBoxes value={household.village_code || settings?.village_code || '001'} count={3} width={13} height={18} fontSize={11} padWithZero={true} style={{ marginLeft: '4px' }} />
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span>
              <strong>भवन सं.: </strong>
              <DigitBoxes value={household.building_no} count={3} width={13} height={18} fontSize={11} padWithZero={true} />
            </span>
            <span>
              <strong>मकान सं.: </strong>
              <DigitBoxes value={household.census_house_no} count={3} width={13} height={18} fontSize={11} padWithZero={true} />
            </span>
            <span>
              <strong>ब्लॉक: </strong>
              <DigitBoxes value={household.enumeration_block_no || '001'} count={3} width={13} height={18} fontSize={11} padWithZero={true} />
            </span>
            <span>
              <strong>परिवार सं.: </strong>
              <DigitBoxes value={household.household_no} count={3} width={13} height={18} fontSize={11} padWithZero={true} />
            </span>
            <span>
              <strong>प्रकार: </strong>
              <SingleBox value={household.household_type || 1} />
            </span>
            <span>
              <strong>सदस्य: </strong>
              <DigitBoxes value={isSelfEnumerated ? (household.total_members || 1) : members.length} count={2} width={13} height={18} fontSize={11} padWithZero={true} />
            </span>
            {household.se_id && (
              <span style={{ backgroundColor: '#fef3c7', border: '1px solid #b45309', padding: '1px 5px', borderRadius: '4px', fontWeight: 800, fontSize: '9.5px', fontFamily: 'monospace' }}>
                SE ID: {household.se_id}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── SIDE A (Questions 1 to 17) ── */}
      <div style={{ position: 'relative', zIndex: 10, marginBottom: '6px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '3px 8px',
          fontSize: '11px',
          fontWeight: 900,
          letterSpacing: '0.3px'
        }}>
          <span>साइड - A : व्यक्ति विवरण (प्र. 1 से 17) — परिवार: {headName}</span>
          <span style={{ fontSize: '9.5px', color: '#fde047', fontWeight: 700 }}>व्यक्तिगत, सामाजिक, शैक्षिक एवं पारिवारिक संबंध</span>
        </div>

        <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'center', border: '1.5px solid #000000' }}>
          <colgroup>
            <col style={{ width: '32px' }} />
            <col style={{ width: '175px' }} />
            <col style={{ width: '85px' }} />
            <col style={{ width: '42px' }} />
            <col style={{ width: '120px' }} />
            <col style={{ width: '42px' }} />
            <col style={{ width: '46px' }} />
            <col style={{ width: '46px' }} />
            <col style={{ width: '48px' }} />
            <col style={{ width: '48px' }} />
            <col style={{ width: '110px' }} />
            <col style={{ width: '105px' }} />
            <col style={{ width: '105px' }} />
            <col style={{ width: '65px' }} />
            <col style={{ width: '80px' }} />
            <col style={{ width: '64px' }} />
            <col style={{ width: '52px' }} />
            <col style={{ width: '70px' }} />
          </colgroup>
          <thead>
            <tr style={{ backgroundColor: '#e2e8f0', borderBottom: '1.5px solid #000000', fontWeight: 900, fontSize: '10px', color: '#000000', height: '28px' }}>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>क्र.</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '6px' }}>Q.1 व्यक्ति का नाम</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.2 सम्बन्ध</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.3 लिंग</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.4 जन्म तिथि/आयु</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.5 स्थिति</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.6 वि.आयु</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.7 पति/पत्नी</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.8 राष्ट्र</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.9 धर्म</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '6px' }}>Q.10 जाति/वर्ग</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '6px' }}>Q.11 पिता</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '6px' }}>Q.12 माता</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.13 दिव्यांग</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.14 भाषा</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.15 साक्षर</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.16 शिक्षा</th>
              <th style={{ padding: '2px' }}>Q.17 स्तर/विषय</th>
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr style={{ height: '32px', borderBottom: '1px solid #cbd5e1' }}>
                <td colSpan={18} style={{ textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', fontSize: '11px', padding: '6px' }}>
                  परिवार में कोई सदस्य दर्ज नहीं है
                </td>
              </tr>
            ) : (
              members.map((m, idx) => {
                const rowNum = m.serial_no || idx + 1;
                const bName = formatBilingualName(m.q1_name);
                const relLabel = RELATIONSHIP_CODES.find((r) => r.code === Number(m.q2_relationship))?.label?.replace(/^\d+\s*-\s*/, '') || '—';

                return (
                  <tr key={m.local_id || idx} style={{ height: '32px', borderBottom: '1px solid #cbd5e1', fontSize: '11px', backgroundColor: idx % 2 === 1 ? '#f8fafc' : '#ffffff' }}>
                    {/* S.No */}
                    <td style={{ borderRight: '1px solid #64748b', fontWeight: 900, backgroundColor: '#f1f5f9', fontFamily: 'monospace', fontSize: '11px' }}>
                      {rowNum}
                    </td>

                    {/* Q.1 Name */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 6px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 800, color: '#000000', lineHeight: 1.25 }}>
                        {bName.hindi}
                      </div>
                      {bName.isTransliterated && (
                        <div style={{ fontSize: '9px', fontWeight: 700, color: '#64748b', fontFamily: 'monospace', lineHeight: 1.1, textTransform: 'uppercase' }}>
                          {bName.english}
                        </div>
                      )}
                    </td>

                    {/* Q.2 Relationship */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <div style={{ fontSize: '9.5px', fontWeight: 800, color: '#334155', lineHeight: 1.1, marginBottom: '2px' }}>
                        {relLabel}
                      </div>
                      <DigitBoxes value={m.q2_relationship} count={2} width={12} height={16} fontSize={10} padWithZero={true} />
                    </td>

                    {/* Q.3 Gender */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q3_gender} />
                    </td>

                    {/* Q.4 DOB & Age */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q4a_dob ? <DateBoxes dobString={m.q4a_dob} /> : <span style={{ fontSize: '10px', color: '#94a3b8' }}>—</span>}
                      <div style={{ lineHeight: 1.1, marginTop: '2px', fontSize: '11px' }}>
                        <span style={{ fontWeight: 700, color: '#64748b' }}>आयु: </span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 900, color: '#000000' }}>{m.q4b_age ?? '—'}</span>
                      </div>
                    </td>

                    {/* Q.5 Marital Status */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q5_marital_status} />
                    </td>

                    {/* Q.6 Age at Marriage */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {Number(m.q5_marital_status) >= 2 ? (
                        <DigitBoxes value={m.q6_age_at_marriage} count={2} width={12} height={16} fontSize={10} padWithZero={true} />
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Q.7 Spouse Serial No */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q7_spouse_serial_no ? (
                        <DigitBoxes value={m.q7_spouse_serial_no} count={2} width={12} height={16} fontSize={10} padWithZero={true} />
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Q.8 Nationality */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px', fontFamily: 'monospace', fontSize: '11px', fontWeight: 800 }}>
                      {m.q8_nationality === 'भारत' ? 'भारत' : '99'}
                    </td>

                    {/* Q.9 Religion */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q9_religion} />
                    </td>

                    {/* Q.10 Caste / Category */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 6px' }}>
                      <span style={{ fontWeight: 800, fontSize: '11px', color: '#000000', display: 'block', lineHeight: 1.2 }}>
                        {m.q10a_sc_st === 1 ? 'SC' : m.q10a_sc_st === 2 ? 'ST' : 'सामान्य'}
                        {m.q10c_caste_name ? ` (${m.q10c_caste_name})` : ''}
                      </span>
                    </td>

                    {/* Q.11 Father Details */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 6px' }}>
                      {m.q11_father_in_hh && m.q11_father_serial_no ? (
                        <span style={{ fontWeight: 900, fontSize: '11px', color: '#1e3a8a' }}>क्र. #{m.q11_father_serial_no}</span>
                      ) : (
                        <span style={{ fontWeight: 700, fontSize: '11px', color: '#000000', display: 'block' }}>
                          {m.q11_father_name || '—'}
                        </span>
                      )}
                    </td>

                    {/* Q.12 Mother Details */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 6px' }}>
                      {m.q12_mother_in_hh && m.q12_mother_serial_no ? (
                        <span style={{ fontWeight: 900, fontSize: '11px', color: '#1e3a8a' }}>क्र. #{m.q12_mother_serial_no}</span>
                      ) : (
                        <span style={{ fontWeight: 700, fontSize: '11px', color: '#000000', display: 'block' }}>
                          {m.q12_mother_name || '—'}
                        </span>
                      )}
                    </td>

                    {/* Q.13 Disability */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q13a_disabled} />
                      {m.q13a_disabled === 1 && m.q13b_disability_types?.[0] && (
                        <span style={{ fontSize: '9px', fontWeight: 800, color: '#1e3a8a', fontFamily: 'monospace', marginLeft: '2px' }}>
                          [{m.q13b_disability_types[0]}]
                        </span>
                      )}
                    </td>

                    {/* Q.14 Languages */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px 4px' }}>
                      <span style={{ fontWeight: 800, fontSize: '11px', color: '#000000', display: 'block' }}>
                        {m.q14a_mother_tongue || 'हिन्दी'}
                      </span>
                    </td>

                    {/* Q.15 Literacy */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 800 }}>क:</span><SingleBox value={m.q15a_literacy} style={{ width: '16px', height: '16px', lineHeight: '16px', fontSize: '10px' }} />
                      <span style={{ fontSize: '10px', fontWeight: 800, marginLeft: '2px' }}>ख:</span><SingleBox value={m.q15b_digital_literate} style={{ width: '16px', height: '16px', lineHeight: '16px', fontSize: '10px' }} />
                    </td>

                    {/* Q.16 Education Status */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q16_education_status} />
                    </td>

                    {/* Q.17 Highest Level */}
                    <td style={{ padding: '2px' }}>
                      <DigitBoxes value={m.q17a_highest_education} count={2} width={12} height={16} fontSize={10} padWithZero={true} />
                      {Number(m.q17a_highest_education) >= 11 && m.q17b_subject && (
                        <span style={{ fontFamily: 'monospace', fontSize: '10px', fontWeight: 900, marginLeft: '2px' }}>
                          .{m.q17b_subject}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── SIDE B (Questions 18 to 40) ── */}
      <div style={{ position: 'relative', zIndex: 10, marginBottom: '6px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '3px 8px',
          fontSize: '11px',
          fontWeight: 900,
          letterSpacing: '0.3px'
        }}>
          <span>साइड - B : कार्य, प्रवासन, प्रजनन एवं पहचान विवरण (प्र. 18 से 40)</span>
          <span style={{ fontSize: '9.5px', color: '#fde047', fontWeight: 700 }}>आर्थिक स्थिति, जन्मस्थान, स्थायी पता, आधार व पहचान दस्तावेज</span>
        </div>

        <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'center', border: '1.5px solid #000000' }}>
          <colgroup>
            <col style={{ width: '32px' }} />
            <col style={{ width: '145px' }} />
            <col style={{ width: '42px' }} />
            <col style={{ width: '42px' }} />
            <col style={{ width: '85px' }} />
            <col style={{ width: '85px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '62px' }} />
            <col style={{ width: '90px' }} />
            <col style={{ width: '90px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '42px' }} />
            <col style={{ width: '90px' }} />
            <col style={{ width: '75px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '110px' }} />
            <col style={{ width: '120px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '38px' }} />
            <col style={{ width: '38px' }} />
          </colgroup>
          <thead>
            <tr style={{ backgroundColor: '#e2e8f0', borderBottom: '1.5px solid #000000', fontWeight: 900, fontSize: '10px', color: '#000000', height: '28px' }}>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>क्र.</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '6px' }}>नाम</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.18 काम</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.19 श्रेणी</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '4px' }}>Q.20 व्यवसाय</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '4px' }}>Q.21 उद्योग</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.22 वर्ग</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.23 गैर-आ.</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.24 तलाश</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.25 यात्रा</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '4px' }}>Q.26 जन्मस्थान</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '4px' }}>Q.27 पूर्व निवास</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.28 कारण</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.29 अवधि</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px', textAlign: 'left', paddingLeft: '4px' }}>Q.30 स्थायी पता</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.31-33 प्रजनन</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.34 टीका</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.35 बैंक</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.36 मोबाइल</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.37 आधार</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.38 EPIC</th>
              <th style={{ borderRight: '1px solid #475569', padding: '2px' }}>Q.39 पास.</th>
              <th style={{ padding: '2px' }}>Q.40 DL</th>
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr style={{ height: '32px', borderBottom: '1px solid #cbd5e1' }}>
                <td colSpan={23} style={{ textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', fontSize: '11px', padding: '6px' }}>
                  परिवार में कोई सदस्य दर्ज नहीं है
                </td>
              </tr>
            ) : (
              members.map((m, idx) => {
                const rowNum = m.serial_no || idx + 1;
                const bName = formatBilingualName(m.q1_name);
                const memAge = Number(m.q4b_age) || 0;

                return (
                  <tr key={m.local_id || idx} style={{ height: '32px', borderBottom: '1px solid #cbd5e1', fontSize: '11px', backgroundColor: idx % 2 === 1 ? '#f8fafc' : '#ffffff' }}>
                    {/* S.No */}
                    <td style={{ borderRight: '1px solid #64748b', fontWeight: 900, backgroundColor: '#f1f5f9', fontFamily: 'monospace', fontSize: '11px' }}>
                      {rowNum}
                    </td>

                    {/* Name */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 6px' }}>
                      <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#000000', display: 'block', lineHeight: 1.25 }}>
                        {bName.hindi}
                      </span>
                    </td>

                    {/* Q.18 Work Status */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q18_work_last_year} />
                    </td>

                    {/* Q.19 Activity Category */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q18_work_last_year <= 3 ? <SingleBox value={m.q19_economic_activity} /> : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>

                    {/* Q.20 Occupation */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 4px' }}>
                      {m.q18_work_last_year <= 3 && m.q19_economic_activity >= 3 ? (
                        <span style={{ fontWeight: 700, fontSize: '11px', color: '#000000', display: 'block' }}>
                          {m.q20_occupation || '—'}
                        </span>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Q.21 Industry */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 4px' }}>
                      {m.q18_work_last_year <= 3 && m.q19_economic_activity >= 3 ? (
                        <span style={{ fontWeight: 700, fontSize: '11px', color: '#000000', display: 'block' }}>
                          {m.q21_industry || '—'}
                        </span>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Q.22 Worker Class */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q18_work_last_year <= 3 && m.q19_economic_activity >= 3 ? <SingleBox value={m.q22_worker_class} /> : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>

                    {/* Q.23 Non-Economic */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q18_work_last_year >= 2 ? <SingleBox value={m.q23_non_economic_activity} /> : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>

                    {/* Q.24 Seeking Work */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q18_work_last_year >= 2 ? <SingleBox value={m.q24_seeking_work} /> : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>

                    {/* Q.25 Commute */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px', fontSize: '10.5px', fontWeight: 800 }}>
                      {m.q18_work_last_year <= 3 ? (
                        <span>{m.q25a_travel_distance_km || 0}km/{m.q25c_travel_mode || '—'}</span>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Q.26 Birth Place */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 4px' }}>
                      {m.q26_birth_place_type === 'here' ? (
                        <span style={{ fontWeight: 900, color: '#065f46', fontSize: '11px', display: 'block' }}>
                          {m.q26_birth_village ? `${m.q26_birth_village}` : 'यहीं [✓]'}
                        </span>
                      ) : (
                        <span style={{ fontWeight: 700, fontSize: '10.5px', color: '#000000', display: 'block' }}>
                          {m.q26_birth_place_details || 'अन्यत्र'}
                        </span>
                      )}
                    </td>

                    {/* Q.27 Last Residence */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 4px' }}>
                      {m.q27_last_residence_type === 'here' ? (
                        <span style={{ fontWeight: 900, color: '#065f46', fontSize: '11px', display: 'block' }}>
                          {m.q27_last_residence_village ? `${m.q27_last_residence_village}` : 'यहीं [✓]'}
                        </span>
                      ) : (
                        <span style={{ fontWeight: 700, fontSize: '10.5px', color: '#000000', display: 'block' }}>
                          {m.q27_last_residence_details || 'अन्यत्र'}
                        </span>
                      )}
                    </td>

                    {/* Q.28 Migration Reason */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q27_last_residence_type !== 'here' ? <SingleBox value={m.q28_migration_reason} /> : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>

                    {/* Q.29 Duration */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <DigitBoxes value={m.q29_residence_duration_years ?? '00'} count={2} width={12} height={16} fontSize={10} padWithZero={true} />
                    </td>

                    {/* Q.30 Permanent Address */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 4px' }}>
                      {m.q30_permanent_address_same ? (
                        <span style={{ fontWeight: 800, color: '#475569', fontSize: '11px' }}>समान [✓]</span>
                      ) : (
                        <span style={{ fontWeight: 700, fontSize: '10.5px', color: '#000000', display: 'block' }}>
                          {m.q30_permanent_address || '—'}
                        </span>
                      )}
                    </td>

                    {/* Q.31-33 Fertility */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px', fontSize: '10px', fontWeight: 800, lineHeight: 1.15 }}>
                      {m.q3_gender === 2 && Number(m.q5_marital_status) >= 2 ? (
                        <span>
                          जी:{m.q32_children_surviving_female || 0}/{m.q32_children_surviving_male || 0}<br />
                          कु:{m.q31_children_ever_born_female || 0}/{m.q31_children_ever_born_male || 0}
                        </span>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Q.34 Covid */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q34a_covid_vaccinated || 1} />
                    </td>

                    {/* Q.35 Bank */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q35_bank_accounts_count ?? 1} />
                    </td>

                    {/* Q.36 Mobile (10 Digits) */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q36_mobile_number ? (
                        <DigitBoxes value={m.q36_mobile_number} count={10} width={9.5} height={16} fontSize={9.5} padWithZero={false} />
                      ) : (
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>—</span>
                      )}
                    </td>

                    {/* Q.37 Aadhaar (12 Digits) */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      {m.q37_aadhaar_number && m.q37_aadhaar_number !== 'नहीं' ? (
                        <DigitBoxes value={m.q37_aadhaar_number} count={12} width={9} height={16} fontSize={9} padWithZero={false} />
                      ) : (
                        <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 800 }}>उपलब्ध नहीं</span>
                      )}
                    </td>

                    {/* Q.38 EPIC */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={memAge >= 18 ? (m.q38_voter_id_epic && m.q38_voter_id_epic !== 'नहीं' ? '1' : '2') : '2'} />
                    </td>

                    {/* Q.39 Passport */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q39_passport_number && m.q39_passport_number !== 'नहीं' ? '1' : '2'} />
                    </td>

                    {/* Q.40 DL */}
                    <td style={{ padding: '2px' }}>
                      <SingleBox value={memAge >= 16 ? (m.q40_driving_license || 2) : 2} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── OFFICIAL FOOTER: SIGNATURES & SUMMARY ── */}
      <div style={{
        position: 'relative',
        zIndex: 10,
        borderTop: '2px solid #000000',
        paddingTop: '4px',
        marginTop: 'auto',
        fontSize: '11px',
        backgroundColor: '#f8fafc',
        padding: '5px 8px',
        borderRadius: '2px'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', alignItems: 'center', color: '#1e293b' }}>
          <div>
            <span style={{ fontWeight: 800, display: 'block' }}>प्रगणक (Enumerator):</span>
            <span style={{ fontFamily: 'monospace', fontSize: '10.5px' }}>हस्ताक्षर: __________________</span>
            <span style={{ display: 'block', fontSize: '9.5px', color: '#64748b' }}>दिनांक: {new Date().toLocaleDateString('en-GB')}</span>
          </div>

          <div>
            <span style={{ fontWeight: 800, display: 'block' }}>पर्यवेक्षक (Supervisor):</span>
            <span style={{ fontFamily: 'monospace', fontSize: '10.5px' }}>हस्ताक्षर: __________________</span>
            <span style={{ display: 'block', fontSize: '9.5px', color: '#64748b' }}>दिनांक: _________</span>
          </div>

          <div>
            <span style={{ fontWeight: 800, display: 'block' }}>परिवार मुखिया/सदस्य:</span>
            <span style={{ fontFamily: 'monospace', fontSize: '10.5px' }}>हस्ताक्षर/अँगूठा: ____________</span>
            <span style={{ display: 'block', fontSize: '9.5px', color: '#64748b' }}>नाम: {headName}</span>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ fontWeight: 900, color: '#000000', display: 'block' }}>
              भवन #{household.building_no || '—'} • मकान #{household.census_house_no || '—'} • परिवार #{household.household_no || '—'}
            </span>
            <span style={{ fontSize: '10px', color: '#475569', display: 'block' }}>
              गाँव/वार्ड: {household.ward_village_name || settings?.ward_village_name || '—'}
            </span>
            <span style={{ fontSize: '10px', fontWeight: 900, color: '#0B3B60' }}>
              {isDraft ? '⚠️ ड्राफ्ट प्रतिलिपि' : 'सत्यापित अभिलेख प्रतिलिपि'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
