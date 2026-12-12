export type UserRole = 'student' | 'mentor' | 'admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type WorkflowStatus =
  | 'New'
  | 'Reviewed'
  | 'Contacted'
  | 'Follow-up Scheduled'
  | 'Referred'
  | 'Resolved';

export type MoodOption = 'Great' | 'Good' | 'Okay' | 'Stressed' | 'Overwhelmed';
export type DaySummaryOption = 'Smooth' | 'Steady' | 'Challenging' | 'Heavy';
export type CampusOffice =
  | 'Academic Support'
  | 'Financial Aid'
  | 'Counselling & Wellbeing'
  | 'Student Welfare';

export interface ProfileRow {
  id: string;
  role: UserRole;
  requested_role: 'student' | 'mentor';
  approval_status: ApprovalStatus;
  full_name: string;
  email: string;
  phone: string | null;
  university: string;
  department: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentRow {
  id: string;
  profile_id: string;
  student_code: string | null;
  year_of_study: string;
  preferred_language: string;
  is_demo: boolean;
  created_at: string;
  profiles?: ProfileRow;
}

export interface MentorRow {
  id: string;
  profile_id: string;
  designation: string;
  institution_verified: boolean;
  approved_by: string | null;
  approved_at: string | null;
  profiles?: ProfileRow;
}

export interface AssignmentRow {
  id: string;
  mentor_id: string;
  student_id: string;
  active: boolean;
  students?: StudentRow & { profiles?: ProfileRow };
  mentors?: MentorRow & { profiles?: ProfileRow };
}

export interface ConsentRow {
  id: string;
  student_id: string;
  participate_checkins: boolean;
  share_checkins_with_mentor: boolean;
  share_private_notes: boolean;
  enable_attendance_indicator: boolean;
  enable_academic_indicator: boolean;
  enable_checkin_pattern: boolean;
  enable_digital_indicator: boolean;
  preferred_contact_method: string;
  safeguarding_acknowledged: boolean;
  updated_at: string;
}

export interface PersonalBaselineRow {
  id: string;
  student_id: string;
  attendance_baseline: number | null;
  academic_baseline: number | null;
  checkin_frequency_baseline: number | null;
  rule_attendance_drop_pct: number;
  rule_academic_drop_pct: number;
  sufficient_history: boolean;
  baseline_note: string;
}

export interface EngagementRecordRow {
  id: string;
  student_id: string;
  period_label: string;
  attendance_pct: number;
  academic_pct: number;
  mentoring_pct: number;
  digital_engagement_pct: number | null;
  is_demo: boolean;
  created_at: string;
}

export interface CheckInRow {
  id: string;
  student_id: string;
  mood: MoodOption;
  day_summary: DaySummaryOption;
  challenges: string[];
  public_summary: string | null;
  private_journal_note: string | null;
  language: string;
  contact_preference: 'Yes, please.' | 'Not right now.' | 'I would like more information.';
  request_support: boolean;
  shared_with_mentor: boolean;
  is_demo: boolean;
  created_at: string;
}

export interface SupportRequestRow {
  id: string;
  student_id: string;
  mentor_id: string | null;
  confirmation_code: string;
  category: CampusOffice;
  description: string | null;
  preferred_method: string;
  preferred_time: string;
  share_with_mentor: boolean;
  status: WorkflowStatus;
  created_at: string;
}

export interface AlertRow {
  id: string;
  student_id: string;
  mentor_id: string | null;
  trigger_type: 'Baseline Shift' | 'Direct Support Request' | 'Check-in & Baseline';
  headline: string;
  what_changed: string;
  contributing_indicators: string[];
  historical_comparison: string;
  suggested_followup: string;
  status: WorkflowStatus;
  reviewed_at: string | null;
  created_at: string;
}

export interface ReferralRow {
  id: string;
  student_id: string;
  mentor_id: string;
  support_request_id: string | null;
  campus_office: CampusOffice;
  reason: string;
  summary: string | null;
  consent_confirmed: boolean;
  acknowledged: boolean;
  acknowledged_at: string | null;
  status: WorkflowStatus;
  created_at: string;
}

export interface FollowUpRow {
  id: string;
  student_id: string;
  mentor_id: string;
  referral_id: string | null;
  due_date: string;
  action_required: string;
  notes: string | null;
  status: WorkflowStatus;
  created_at: string;
}

export interface AppointmentRow {
  id: string;
  student_id: string;
  mentor_id: string;
  referral_id: string | null;
  scheduled_date: string;
  scheduled_time: string;
  location_or_mode: string;
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled';
  notes: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  recipient_profile_id: string;
  actor_profile_id: string | null;
  title: string;
  message: string;
  category: 'checkin' | 'alert' | 'request' | 'referral' | 'appointment' | 'followup' | 'general';
  link_tab: string | null;
  is_read: boolean;
  created_at: string;
}

export interface TeamInvitationRow {
  id: string;
  invite_code: string;
  invitee_name: string;
  university: string;
  intended_role: 'student' | 'mentor';
  consent_confirmed: boolean;
  claimed_by: string | null;
  claimed_at: string | null;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  target_table: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
