import { ConsentRow, EngagementRecordRow, PersonalBaselineRow } from '../types/database';

export interface BaselineAnalysis {
  sufficientHistory: boolean;
  statusMessage: string;
  attendanceBaseline: number | null;
  recentAttendance: number | null;
  academicBaseline: number | null;
  recentAcademic: number | null;
  mentoringBaseline: number | null;
  recentMentoring: number | null;
  hasMeaningfulShift: boolean;
  contributingIndicators: string[];
  whatChanged: string;
  historicalComparison: string;
  suggestedFollowUp: string;
}

/**
 * Personal Baseline Intelligence Engine
 * - Compares recent weeks ONLY against the student's own historical routine.
 * - Requires >= 3 records before reporting a baseline; otherwise returns "Building your personal baseline".
 * - Never calculates mental-health risk scores or medical diagnoses.
 */
export function analyzePersonalBaseline(
  records: EngagementRecordRow[],
  baselineConfig?: PersonalBaselineRow | null,
  consent?: ConsentRow | null
): BaselineAnalysis {
  if (!records || records.length < 3) {
    return {
      sufficientHistory: false,
      statusMessage: 'Building your personal baseline',
      attendanceBaseline: null,
      recentAttendance: records.length ? records[records.length - 1].attendance_pct : null,
      academicBaseline: null,
      recentAcademic: records.length ? records[records.length - 1].academic_pct : null,
      mentoringBaseline: null,
      recentMentoring: records.length ? records[records.length - 1].mentoring_pct : null,
      hasMeaningfulShift: false,
      contributingIndicators: [],
      whatChanged: 'Collecting initial routine checkpoints before establishing a personal baseline.',
      historicalComparison: 'Insufficient historical engagement entries yet (< 3 checkpoints).',
      suggestedFollowUp: 'Continue voluntary check-ins whenever comfortable.',
    };
  }

  const baseWindow = records.slice(0, Math.max(2, Math.floor(records.length / 2)));
  const latest = records[records.length - 1];

  const avg = (vals: number[]) =>
    Math.round((vals.reduce((sum, v) => sum + v, 0) / vals.length) * 10) / 10;

  const attBase =
    baselineConfig?.attendance_baseline ?? avg(baseWindow.map((r) => r.attendance_pct));
  const acadBase =
    baselineConfig?.academic_baseline ?? avg(baseWindow.map((r) => r.academic_pct));
  const mentBase =
    baselineConfig?.checkin_frequency_baseline ?? avg(baseWindow.map((r) => r.mentoring_pct));

  const attDropThreshold = baselineConfig?.rule_attendance_drop_pct ?? 15;
  const acadDropThreshold = baselineConfig?.rule_academic_drop_pct ?? 20;

  const contributors: string[] = [];
  const changeParts: string[] = [];

  if (consent?.enable_attendance_indicator !== false) {
    const attDrop = Math.round(attBase - latest.attendance_pct);
    if (attDrop >= attDropThreshold) {
      contributors.push('Attendance trend');
      changeParts.push(`Attendance shifted from ${attBase}% personal baseline to ${latest.attendance_pct}% (-${attDrop} pts)`);
    }
  }

  if (consent?.enable_academic_indicator !== false) {
    const acadDrop = Math.round(acadBase - latest.academic_pct);
    if (acadDrop >= acadDropThreshold) {
      contributors.push('Academic participation');
      changeParts.push(`Academic activity shifted from ${acadBase}% baseline to ${latest.academic_pct}% (-${acadDrop} pts)`);
    }
  }

  if (consent?.enable_checkin_pattern !== false) {
    const mentDrop = Math.round(mentBase - latest.mentoring_pct);
    if (mentDrop >= 25) {
      contributors.push('Mentoring / check-in rhythm');
      changeParts.push(`Mentoring participation shifted from ${mentBase}% baseline to ${latest.mentoring_pct}%`);
    }
  }

  const hasShift = contributors.length > 0;

  return {
    sufficientHistory: true,
    statusMessage: hasShift
      ? 'Personal routine shift noticed compared with prior weeks'
      : 'Engagement aligns with personal baseline',
    attendanceBaseline: attBase,
    recentAttendance: latest.attendance_pct,
    academicBaseline: acadBase,
    recentAcademic: latest.academic_pct,
    mentoringBaseline: mentBase,
    recentMentoring: latest.mentoring_pct,
    hasMeaningfulShift: hasShift,
    contributingIndicators: contributors,
    whatChanged: hasShift
      ? changeParts.join('; ') + '.'
      : 'Recent indicators remain steady relative to the student’s own normal routine.',
    historicalComparison: `Personal prior baseline: Attendance ${attBase}%, Academic ${acadBase}%, Mentoring ${mentBase}% vs. latest checkpoint (${latest.period_label}).`,
    suggestedFollowUp: hasShift
      ? 'Offer an empathetic 1-on-1 conversation to check context—do not assume a diagnosis.'
      : 'No baseline shift alert required.',
  };
}
