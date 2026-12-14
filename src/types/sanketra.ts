export type RoleView = 'student' | 'mentor';

export type AppScreenMode = 'hero' | 'student-login' | 'mentor-login' | 'about' | 'app';

export type StudentNavTab =
  | 'home'
  | 'wellbeing'
  | 'checkin'
  | 'request-support'
  | 'services'
  | 'journey'
  | 'notifications'
  | 'privacy';

export type MentorNavTab =
  | 'overview'
  | 'students'
  | 'notifications'
  | 'support-requests'
  | 'referrals'
  | 'calendar'
  | 'insights';

export type MoodOption = 'Great' | 'Good' | 'Okay' | 'Stressed' | 'Overwhelmed';

export type SupportConcern =
  | 'Academic pressure'
  | 'Financial concerns'
  | 'Personal challenges'
  | 'Social or relationship concerns'
  | 'Time management'
  | 'Other';

export type ContactPreference =
  | 'Yes, please.'
  | 'Not right now.'
  | 'I would like more information.';

export type SupportDepartment =
  | 'Academic Support'
  | 'Financial Aid'
  | 'Counselling & Wellbeing'
  | 'Student Welfare';

export type StudentReviewStatus =
  | 'New Notification'
  | 'New Support Request'
  | 'Awaiting Review'
  | 'Contact Needed'
  | 'Contacted'
  | 'Monitor Context'
  | 'Referral Pending'
  | 'Follow-up Due'
  | 'Completed'
  | 'No Action Required';

export type JourneyStatus =
  | 'Submitted'
  | 'Awaiting Mentor Review'
  | 'Contacted'
  | 'Referred'
  | 'Appointment Scheduled'
  | 'Follow-up Due'
  | 'Completed';

export type ContactOutcome = 'Accepted contact' | 'Declined contact' | 'No response yet';

export interface ConsentSettings {
  voluntaryCheckIns: boolean;
  shareCheckInWithMentor: boolean;
  authorisedEngagementTrends: boolean;
  supportNotifications: boolean;
  aggregatedInsights: boolean;
}

export interface WeeklyEngagementPoint {
  week: string;
  attendance: number;
  assignments: number; // percentage 0-100
  mentoring: number; // sessions attended 0-1 or %
  baselineAttendance: number;
}

export interface CheckInRecord {
  id: string;
  studentId: string;
  date: string;
  mood: MoodOption;
  concerns: SupportConcern[];
  note: string;
  contactPreference: ContactPreference;
  sharedWithMentor: boolean;
}

export interface SupportRequest {
  id: string;
  confirmationCode: string;
  studentId: string;
  studentName: string;
  category: SupportDepartment;
  description: string;
  preferredMethod: 'Campus Video / In-person' | 'University Email' | 'Phone Call';
  preferredTime: string;
  shareWithMentor: boolean;
  createdAt: string;
  source: 'Direct Request' | 'Wellbeing Check-in';
  status: JourneyStatus;
}

export interface MentorNotification {
  id: string;
  studentId: string;
  studentName: string;
  title: string;
  summary: string;
  reasons: string[];
  noticedAt: string;
  requestedContact: boolean;
  triggerType: 'Engagement Change' | 'Direct Request' | 'Check-in + Engagement';
  reviewed: boolean;
  reviewedAt?: string;
}

export interface MentorInteraction {
  id: string;
  studentId: string;
  date: string;
  summary: string;
  outcome: ContactOutcome;
  internalNote?: string;
}

export interface DepartmentReferral {
  id: string;
  studentId: string;
  studentName: string;
  department: SupportDepartment;
  reason: string;
  summary: string;
  consentConfirmed: boolean;
  createdAt: string;
  assignedContact: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  appointmentStatus: 'Pending Scheduling' | 'Scheduled' | 'Attended';
}

export interface FollowUpTask {
  id: string;
  studentId: string;
  studentName: string;
  referralId?: string;
  department?: SupportDepartment;
  dueDate: string;
  actionRequired: string;
  note: string;
  completed: boolean;
  completedAt?: string;
}

export interface StudentNotification {
  id: string;
  studentId: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'checkin' | 'mentor' | 'referral' | 'appointment' | 'followup';
  read: boolean;
}

export interface JourneyStepState {
  key:
    | 'submitted'
    | 'notified'
    | 'reviewed'
    | 'contacted'
    | 'referred'
    | 'acknowledged'
    | 'appointment'
    | 'followup';
  label: string;
  done: boolean;
  timestamp?: string;
  detail?: string;
}

export interface StudentRecord {
  id: string;
  name: string;
  department: string;
  programme: string;
  year: string;
  mentorName: string;
  avatarInitials: string;
  attendanceBaseline: number;
  attendanceRecent: number;
  assignmentsPrev: number;
  assignmentsTotal: number;
  assignmentsRecent: number;
  mentoringPrev: number;
  mentoringTotal: number;
  mentoringRecent: number;
  engagementLabel: string;
  latestMood?: MoodOption;
  latestConcern?: string;
  supportRequested: boolean;
  status: StudentReviewStatus;
  weeklyHistory: WeeklyEngagementPoint[];
  consent: ConsentSettings;
  journeyStatus: JourneyStatus;
  journeySteps: JourneyStepState[];
}

export interface PrototypeRuleConfig {
  attendanceDropThresholdPct: number;
  assignmentDropThresholdCount: number;
  mentoringDropThresholdCount: number;
  alwaysRouteDirectSupportRequest: boolean;
}

export interface SanketraState {
  screenMode: AppScreenMode;
  loggedIn: boolean;
  activeRole: RoleView;
  studentNav: StudentNavTab;
  mentorNav: MentorNavTab;
  activeStudentId: string; // Rahul by default ('STU2026-001')
  selectedMentorStudentId: string;
  selectedNotificationId: string | null;
  students: StudentRecord[];
  checkIns: CheckInRecord[];
  supportRequests: SupportRequest[];
  mentorNotifications: MentorNotification[];
  interactions: MentorInteraction[];
  referrals: DepartmentReferral[];
  followUps: FollowUpTask[];
  studentNotifications: StudentNotification[];
  ruleConfig: PrototypeRuleConfig;
  lastUpdatedAt: string;
}
