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
import {
  getParentDisplayInfo,
  getBirthplaceDisplay,
  getLastResidenceDisplay,
  getOtherLanguagesText
} from '../utils/memberDisplayHelpers';

/**
 * DigitBoxes: Clean, rock-solid code badge (zero flexbox/table nesting so html2canvas NEVER blanks it).
 * For long numbers (Mobile 10-digit, Aadhaar 12-digit), renders crisp grouped monospace text.
 */
export function DigitBoxes({
  value,
  count = 1,
  fontSize = 10.5,
  padWithZero = false,
  style = {}
}) {
  const digitsOnly = String(value ?? '').replace(/\D/g, '');
  if (!digitsOnly && !padWithZero) {
    return <span style={{ color: '#94a3b8', fontSize: '10px' }}>—</span>;
  }

  // Mobile (10 digits) or Aadhaar (12 digits): render clean readable monospace text without tiny boxes
  if (count === 10) {
    return (
      <span style={{ fontFamily: "'JetBrains Mono', 'Consolas', monospace", fontSize: `${fontSize}px`, fontWeight: 800, color: '#000000', letterSpacing: '0.3px', ...style }}>
        {digitsOnly || '—'}
      </span>
    );
  }
  if (count === 12) {
    const formatted = digitsOnly.length === 12
      ? `${digitsOnly.slice(0, 4)} ${digitsOnly.slice(4, 8)} ${digitsOnly.slice(8, 12)}`
      : digitsOnly;
    return (
      <span style={{ fontFamily: "'JetBrains Mono', 'Consolas', monospace", fontSize: `${fontSize}px`, fontWeight: 800, color: '#000000', letterSpacing: '0.2px', ...style }}>
        {formatted || '—'}
      </span>
    );
  }

  const displayVal = padWithZero
    ? (digitsOnly ? digitsOnly.padStart(count, '0') : '0'.repeat(count)).slice(-count)
    : digitsOnly.slice(-count);

  return (
    <span
      style={{
        display: 'inline-block',
        border: '1px solid #334155',
        borderRadius: '2px',
        backgroundColor: '#ffffff',
        padding: '0px 5px 6px 5px',
        fontFamily: "'JetBrains Mono', 'Consolas', monospace",
        fontSize: `${fontSize}px`,
        fontWeight: 800,
        lineHeight: 1.0,
        color: '#000000',
        verticalAlign: 'middle',
        ...style
      }}
    >
      {displayVal}
    </span>
  );
}

/**
 * SingleBox: Clean single-code bordered badge (plain inline-block span, 100% html2canvas-safe)
 */
export function SingleBox({ value, emptyDash = true, style = {} }) {
  const hasVal = value !== undefined && value !== null && value !== '';
  if (!hasVal && emptyDash) {
    return <span style={{ color: '#94a3b8', fontSize: '10.5px' }}>—</span>;
  }
  const val = hasVal ? String(value) : '\u00A0';
  return (
    <span
      style={{
        display: 'inline-block',
        border: '1px solid #334155',
        borderRadius: '2px',
        backgroundColor: '#ffffff',
        padding: '0px 5px 6px 5px',
        minWidth: '18px',
        textAlign: 'center',
        fontFamily: "'JetBrains Mono', 'Consolas', monospace",
        fontSize: '10.5px',
        fontWeight: 800,
        lineHeight: 1.0,
        color: '#000000',
        verticalAlign: 'middle',
        ...style
      }}
    >
      {val}
    </span>
  );
}

/**
 * DateBoxes: Clean DD/MM/YYYY date display
 */
export function DateBoxes({ dobString }) {
  if (!dobString) return null;
  const clean = String(dobString).trim();
  let formatted = clean;
  if (clean.includes('-')) {
    const parts = clean.split('-');
    if (parts[0].length === 4) {
      formatted = `${parts[2]}/${parts[1]}/${parts[0]}`;
    } else {
      formatted = `${parts[0]}/${parts[1]}/${parts[2]}`;
    }
  }
  return (
    <span style={{ fontFamily: "'JetBrains Mono', 'Consolas', monospace", fontSize: '9.5px', fontWeight: 800, color: '#0f172a', display: 'block', lineHeight: 1.1 }}>
      {formatted}
    </span>
  );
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
  allMembers = null,
  settings,
  chunkIndex = 0,
  totalChunks = 1
}) {
  if (!household) return null;

  const fullMembersList = allMembers || members;
  const isDraft = household.status === 'draft';
  const isSelfEnumerated = Boolean(household.is_self_enumerated);
  const headName = household.head_name || (fullMembersList[0] ? fullMembersList[0].q1_name : 'अज्ञात');

  return (
    <div
      className="compact-proforma-sheet"
      style={{
        width: '1360px',
        minWidth: '1360px',
        maxWidth: '1360px',
        minHeight: '962px',
        height: 'auto',
        backgroundColor: isDraft ? '#fff8f8' : '#ffffff',
        color: '#000000',
        padding: '10px 14px',
        margin: '0',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        border: isDraft ? '2.5px solid #dc2626' : '2px solid #000000',
        fontFamily: "'Noto Sans Devanagari', 'Hind', 'Nirmala UI', 'Mangal', system-ui, -apple-system, sans-serif"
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
              padding: '0px 8px 7px 8px',
              borderRadius: '4px',
              fontSize: '10px',
              fontWeight: 900,
              lineHeight: 1.1,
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
          padding: '1px 8px 7px 8px',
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
          padding: '1px 8px 7px 8px',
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
                const rawRel = RELATIONSHIP_CODES.find((r) => r.code === Number(m.q2_relationship))?.label || '';
                const relLabel = rawRel
                  .replace(/^\d+\s*-\s*/, '')
                  .replace(/\s*\([^)]*\)/g, '')
                  .split(' - ')[0]
                  .trim() || '—';

                return (
                  <tr key={m.local_id || idx} style={{ height: '29px', borderBottom: '1px solid #cbd5e1', fontSize: '11px', backgroundColor: idx % 2 === 1 ? '#f8fafc' : '#ffffff' }}>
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
                      {m.q4a_dob && <DateBoxes dobString={m.q4a_dob} />}
                      <div style={{ lineHeight: 1.1, marginTop: m.q4a_dob ? '1px' : '0', fontSize: '10.5px' }}>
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
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 5px', verticalAlign: 'top' }}>
                      <span style={{ fontWeight: 800, fontSize: '10.5px', color: '#000000', display: 'block', lineHeight: 1.2 }}>
                        {m.q10a_sc_st === 1 ? 'SC' : m.q10a_sc_st === 2 ? 'ST' : 'सामान्य'}
                        {m.q10c_caste_name ? ` (${m.q10c_caste_name})` : ''}
                      </span>
                      {m.q10b_caste_code && (
                        <span style={{ fontSize: '9px', fontWeight: 700, color: '#475569', fontFamily: 'monospace', display: 'block', lineHeight: 1.1 }}>
                          कोड: {m.q10b_caste_code}
                        </span>
                      )}
                    </td>

                    {/* Q.11 Father Details (Full Name, Status, DOB, State/District/Village) */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 5px', verticalAlign: 'top' }}>
                      {(() => {
                        const f = getParentDisplayInfo(m, 'father', fullMembersList);
                        return (
                          <div>
                            {f.inHh && f.serialNo ? (
                              <span style={{ fontWeight: 900, fontSize: '10.5px', color: '#1e3a8a', display: 'block', lineHeight: 1.2 }}>
                                क्र. #{f.serialNo}{f.name ? ` (${f.name})` : ''}
                              </span>
                            ) : (
                              <span style={{ fontWeight: 800, fontSize: '10.5px', color: '#000000', display: 'block', lineHeight: 1.2 }}>
                                {f.name || '—'}
                                {f.name && f.aliveLabel ? (
                                  <span style={{ fontWeight: 700, fontSize: '9px', color: f.aliveLabel === 'जीवित' ? '#15803d' : '#64748b' }}> ({f.aliveLabel})</span>
                                ) : null}
                              </span>
                            )}
                            {f.fullAddress && (
                              <span style={{ fontSize: '8.8px', fontWeight: 700, color: '#334155', display: 'block', lineHeight: 1.15, marginTop: '1px' }}>
                                {f.fullAddress}
                              </span>
                            )}
                            {f.dob && (
                              <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#64748b', fontFamily: 'monospace', display: 'block', lineHeight: 1.1 }}>
                                जन्म: {f.dob}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>

                    {/* Q.12 Mother Details (Full Name, Status, DOB, State/District/Village) */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 5px', verticalAlign: 'top' }}>
                      {(() => {
                        const mo = getParentDisplayInfo(m, 'mother', fullMembersList);
                        return (
                          <div>
                            {mo.inHh && mo.serialNo ? (
                              <span style={{ fontWeight: 900, fontSize: '10.5px', color: '#1e3a8a', display: 'block', lineHeight: 1.2 }}>
                                क्र. #{mo.serialNo}{mo.name ? ` (${mo.name})` : ''}
                              </span>
                            ) : (
                              <span style={{ fontWeight: 800, fontSize: '10.5px', color: '#000000', display: 'block', lineHeight: 1.2 }}>
                                {mo.name || '—'}
                                {mo.name && mo.aliveLabel ? (
                                  <span style={{ fontWeight: 700, fontSize: '9px', color: mo.aliveLabel === 'जीवित' ? '#15803d' : '#64748b' }}> ({mo.aliveLabel})</span>
                                ) : null}
                              </span>
                            )}
                            {mo.fullAddress && (
                              <span style={{ fontSize: '8.8px', fontWeight: 700, color: '#334155', display: 'block', lineHeight: 1.15, marginTop: '1px' }}>
                                {mo.fullAddress}
                              </span>
                            )}
                            {mo.dob && (
                              <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#64748b', fontFamily: 'monospace', display: 'block', lineHeight: 1.1 }}>
                                जन्म: {mo.dob}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>

                    {/* Q.13 Disability */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q13a_disabled} />
                      {m.q13a_disabled === 1 && Array.isArray(m.q13b_disability_types) && m.q13b_disability_types.length > 0 && (
                        <span style={{ fontSize: '8.5px', fontWeight: 800, color: '#1e3a8a', fontFamily: 'monospace', display: 'block', marginTop: '1px' }}>
                          [{m.q13b_disability_types.join(',')}]
                        </span>
                      )}
                    </td>

                    {/* Q.14 Languages */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px 4px' }}>
                      <span style={{ fontWeight: 800, fontSize: '10.5px', color: '#000000', display: 'block', lineHeight: 1.2 }}>
                        {m.q14a_mother_tongue || 'हिन्दी'}
                      </span>
                      {(() => {
                        const otherL = getOtherLanguagesText(m);
                        return otherL ? (
                          <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#475569', display: 'block', lineHeight: 1.15 }}>
                            +{otherL}
                          </span>
                        ) : null;
                      })()}
                    </td>

                    {/* Q.15 Literacy */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '9.5px', fontWeight: 800 }}>क:</span>
                      <SingleBox value={m.q15a_literacy} style={{ padding: '0px 3px 5px 3px', minWidth: '14px', fontSize: '9.5px', marginRight: '3px' }} />
                      <span style={{ fontSize: '9.5px', fontWeight: 800 }}>ख:</span>
                      <SingleBox value={m.q15b_digital_literate} style={{ padding: '0px 3px 5px 3px', minWidth: '14px', fontSize: '9.5px' }} />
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
          padding: '1px 8px 7px 8px',
          fontSize: '11px',
          fontWeight: 900,
          letterSpacing: '0.3px'
        }}>
          <span>साइड - B : कार्य, प्रवासन, प्रजनन एवं पहचान विवरण (प्र. 18 से 40)</span>
          <span style={{ fontSize: '9.5px', color: '#fde047', fontWeight: 700 }}>आर्थिक स्थिति, जन्मस्थान, स्थायी पता, आधार व पहचान दस्तावेज</span>
        </div>

        <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'center', border: '1.5px solid #000000' }}>
          <colgroup>
            <col style={{ width: '28px' }} />
            <col style={{ width: '130px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '78px' }} />
            <col style={{ width: '78px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '56px' }} />
            <col style={{ width: '84px' }} />
            <col style={{ width: '84px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '76px' }} />
            <col style={{ width: '64px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '92px' }} />
            <col style={{ width: '112px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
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
                  <tr key={m.local_id || idx} style={{ height: '29px', borderBottom: '1px solid #cbd5e1', fontSize: '10.5px', backgroundColor: idx % 2 === 1 ? '#f8fafc' : '#ffffff' }}>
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
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px', fontSize: '10px', fontWeight: 800 }}>
                      {m.q18_work_last_year <= 3 ? (
                        <div>
                          <span>{m.q25a_travel_distance_km || 0}km/{m.q25c_travel_mode || '—'}</span>
                          {m.q25b_travel_time_min ? (
                            <span style={{ display: 'block', fontSize: '8.5px', color: '#475569' }}>{m.q25b_travel_time_min} मिनट</span>
                          ) : null}
                        </div>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Q.26 Birth Place (Full Village, District, State) */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 4px', verticalAlign: 'top' }}>
                      {(() => {
                        const bp = getBirthplaceDisplay(m);
                        return (
                          <span style={{ fontWeight: bp.isHere ? 800 : 700, color: bp.isHere ? '#065f46' : '#000000', fontSize: '9.5px', display: 'block', lineHeight: 1.2 }}>
                            {bp.text}
                          </span>
                        );
                      })()}
                    </td>

                    {/* Q.27 Last Residence (Full Village, District, State) */}
                    <td style={{ borderRight: '1px solid #64748b', textAlign: 'left', padding: '2px 4px', verticalAlign: 'top' }}>
                      {(() => {
                        const lr = getLastResidenceDisplay(m);
                        return (
                          <div>
                            <span style={{ fontWeight: lr.isHere ? 800 : 700, color: lr.isHere ? '#065f46' : '#000000', fontSize: '9.5px', display: 'block', lineHeight: 1.2 }}>
                              {lr.text}
                            </span>
                            {lr.ruralUrban && (
                              <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#475569', display: 'block', lineHeight: 1.1 }}>
                                ({lr.ruralUrban})
                              </span>
                            )}
                          </div>
                        );
                      })()}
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
                      {Number(m.q34a_covid_vaccinated || 1) === 1 && m.q34b_covid_vaccine_place && (
                        <span style={{ fontSize: '7.5px', fontWeight: 700, color: '#475569', display: 'block', lineHeight: 1.1, marginTop: '1px' }}>
                          {m.q34b_covid_vaccine_place}
                        </span>
                      )}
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
                      {memAge >= 18 && m.q38_voter_id_epic && !['नहीं', 'हाँ', 'Yes', 'No'].includes(m.q38_voter_id_epic) && (
                        <span style={{ fontSize: '7px', fontFamily: 'monospace', fontWeight: 700, color: '#334155', display: 'block', lineHeight: 1.05, marginTop: '1px', wordBreak: 'break-all' }}>
                          {m.q38_voter_id_epic}
                        </span>
                      )}
                    </td>

                    {/* Q.39 Passport */}
                    <td style={{ borderRight: '1px solid #64748b', padding: '2px' }}>
                      <SingleBox value={m.q39_passport_number && m.q39_passport_number !== 'नहीं' ? '1' : '2'} />
                      {m.q39_passport_number && !['नहीं', 'हाँ', 'Yes', 'No'].includes(m.q39_passport_number) && (
                        <span style={{ fontSize: '7px', fontFamily: 'monospace', fontWeight: 700, color: '#334155', display: 'block', lineHeight: 1.05, marginTop: '1px', wordBreak: 'break-all' }}>
                          {m.q39_passport_number}
                        </span>
                      )}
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
