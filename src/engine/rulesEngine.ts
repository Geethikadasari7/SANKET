import { PrototypeRuleConfig, StudentRecord } from '../types/sanketra';

export const DEFAULT_RULE_CONFIG: PrototypeRuleConfig = {
  attendanceDropThresholdPct: 15,
  assignmentDropThresholdCount: 2,
  mentoringDropThresholdCount: 2,
  alwaysRouteDirectSupportRequest: true,
};

export interface RuleEvaluationResult {
  shouldNotifyMentor: boolean;
  triggerType: 'Engagement Change' | 'Direct Request' | 'Check-in + Engagement' | 'No Trigger';
  reasons: string[];
  recommendedAction: string;
}

/**
 * Deterministic, explainable prototype rules engine.
 * Compares recent activity ONLY against the student's own historical baseline,
 * and routes direct student support requests regardless of engagement metrics.
 * Note: Thresholds are illustrative prototype rules, not clinically validated.
 */
export function evaluateStudentSignals(
  student: StudentRecord,
  config: PrototypeRuleConfig = DEFAULT_RULE_CONFIG,
  directRequestContext?: {
    requestedContact?: boolean;
    mood?: string;
    concerns?: string[];
  }
): RuleEvaluationResult {
  const reasons: string[] = [];

  if (student.consent.authorisedEngagementTrends) {
    const attendanceDiff = student.attendanceBaseline - student.attendanceRecent;
    if (attendanceDiff >= config.attendanceDropThresholdPct) {
      reasons.push(
        `Attendance has declined from ${student.attendanceBaseline}% personal baseline to ${student.attendanceRecent}% (-${attendanceDiff} pts).`
      );
    }

    const assignmentDiff = student.assignmentsPrev - student.assignmentsRecent;
    if (assignmentDiff >= config.assignmentDropThresholdCount) {
      reasons.push(
        `Assignment participation reduced from ${student.assignmentsPrev}/${student.assignmentsTotal} to ${student.assignmentsRecent}/${student.assignmentsTotal}.`
      );
    }

    const mentoringDiff = student.mentoringPrev - student.mentoringRecent;
    if (mentoringDiff >= config.mentoringDropThresholdCount) {
      reasons.push(
        `Mentoring participation decreased from ${student.mentoringPrev}/${student.mentoringTotal} sessions to ${student.mentoringRecent}/${student.mentoringTotal}.`
      );
    }
  }

  const hasEngagementShift = reasons.length >= 2 || (student.attendanceBaseline - student.attendanceRecent >= config.attendanceDropThresholdPct && reasons.length >= 1);
  const hasDirectRequest =
    Boolean(directRequestContext?.requestedContact) ||
    Boolean(student.supportRequested) ||
    directRequestContext?.mood === 'Overwhelmed' ||
    directRequestContext?.mood === 'Stressed';

  if (directRequestContext?.mood && student.consent.shareCheckInWithMentor) {
    if (directRequestContext.mood === 'Overwhelmed' || directRequestContext.mood === 'Stressed') {
      const concernStr =
        directRequestContext.concerns && directRequestContext.concerns.length > 0
          ? ` regarding ${directRequestContext.concerns.join(', ')}`
          : '';
      reasons.push(
        `Voluntary check-in indicates feeling ${directRequestContext.mood.toLowerCase()}${concernStr}.`
      );
    }
  }

  if (hasEngagementShift && hasDirectRequest) {
    return {
      shouldNotifyMentor: true,
      triggerType: 'Check-in + Engagement',
      reasons,
      recommendedAction: 'Review context and offer a supportive 1-on-1 conversation.',
    };
  }

  if (hasDirectRequest && config.alwaysRouteDirectSupportRequest) {
    return {
      shouldNotifyMentor: true,
      triggerType: 'Direct Request',
      reasons:
        reasons.length > 0
          ? reasons
          : ['Student submitted a direct support request (engagement trends remain stable).'],
      recommendedAction: 'Respond to student request and guide them to an appropriate support team.',
    };
  }

  if (hasEngagementShift) {
    return {
      shouldNotifyMentor: true,
      triggerType: 'Engagement Change',
      reasons,
      recommendedAction: 'Review student context and consider checking in gently.',
    };
  }

  return {
    shouldNotifyMentor: false,
    triggerType: 'No Trigger',
    reasons: [
      'No meaningful shift vs. personal baseline (small variations do not trigger alerts).',
    ],
    recommendedAction: 'Continue normal mentoring rhythm.',
  };
}
