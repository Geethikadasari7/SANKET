import { supabase } from '../lib/supabase';
import {
  AlertRow,
  AppointmentRow,
  AssignmentRow,
  CampusOffice,
  CheckInRow,
  ConsentRow,
  DaySummaryOption,
  EngagementRecordRow,
  FollowUpRow,
  MoodOption,
  NotificationRow,
  PersonalBaselineRow,
  ProfileRow,
  ReferralRow,
  SupportRequestRow,
  WorkflowStatus,
} from '../types/database';

function requireClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.'
    );
  }
  return supabase;
}

export async function logAudit(
  actorId: string,
  action: string,
  targetTable: string,
  targetId?: string,
  metadata: Record<string, unknown> = {}
) {
  const sb = requireClient();
  await sb.from('audit_logs').insert({
    actor_id: actorId,
    action,
    target_table: targetTable,
    target_id: targetId ?? null,
    metadata,
  });
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const sb = requireClient();
  const { error } = await sb.from('contact_messages').insert({
    name: payload.name.trim(),
    email: payload.email.trim(),
    subject: payload.subject.trim(),
    message: payload.message.trim(),
  });
  if (error) throw error;
}

export async function fetchStudentBundle(studentId: string, profileId: string) {
  const sb = requireClient();
  const [
    { data: checkIns },
    { data: requests },
    { data: referrals },
    { data: followUps },
    { data: appointments },
    { data: notifications },
    { data: consent },
    { data: baseline },
    { data: engagement },
    { data: assignment },
  ] = await Promise.all([
    sb.from('student_checkins').select('*').eq('student_id', studentId).order('created_at', { ascending: false }),
    sb.from('support_requests').select('*').eq('student_id', studentId).order('created_at', { ascending: false }),
    sb.from('referrals').select('*').eq('student_id', studentId).order('created_at', { ascending: false }),
    sb.from('followups').select('*').eq('student_id', studentId).order('due_date', { ascending: true }),
    sb.from('appointments').select('*').eq('student_id', studentId).order('scheduled_date', { ascending: true }),
    sb.from('notifications').select('*').eq('recipient_profile_id', profileId).order('created_at', { ascending: false }),
    sb.from('consent_records').select('*').eq('student_id', studentId).maybeSingle(),
    sb.from('personal_baselines').select('*').eq('student_id', studentId).maybeSingle(),
    sb.from('engagement_records').select('*').eq('student_id', studentId).order('created_at', { ascending: true }),
    sb
      .from('mentor_student_assignments')
      .select('*, mentors(*, profiles(*))')
      .eq('student_id', studentId)
      .eq('active', true)
      .maybeSingle(),
  ]);

  return {
    checkIns: (checkIns ?? []) as CheckInRow[],
    requests: (requests ?? []) as SupportRequestRow[],
    referrals: (referrals ?? []) as ReferralRow[],
    followUps: (followUps ?? []) as FollowUpRow[],
    appointments: (appointments ?? []) as AppointmentRow[],
    notifications: (notifications ?? []) as NotificationRow[],
    consent: (consent as ConsentRow) ?? null,
    baseline: (baseline as PersonalBaselineRow) ?? null,
    engagement: (engagement ?? []) as EngagementRecordRow[],
    assignment: (assignment as AssignmentRow) ?? null,
  };
}

export async function createStudentCheckIn(params: {
  studentId: string;
  studentProfileId: string;
  studentName: string;
  assignedMentorId: string | null;
  assignedMentorProfileId: string | null;
  mood: MoodOption;
  daySummary: DaySummaryOption;
  challenges: string[];
  publicSummary: string;
  privateJournalNote: string;
  language: string;
  contactPreference: 'Yes, please.' | 'Not right now.' | 'I would like more information.';
  requestSupport: boolean;
  sharedWithMentor: boolean;
}) {
  const sb = requireClient();

  const { data: checkin, error } = await sb
    .from('student_checkins')
    .insert({
      student_id: params.studentId,
      mood: params.mood,
      day_summary: params.daySummary,
      challenges: params.challenges,
      public_summary: params.sharedWithMentor ? params.publicSummary.trim() || null : null,
      private_journal_note: params.privateJournalNote.trim() || null,
      language: params.language,
      contact_preference: params.contactPreference,
      request_support: params.requestSupport,
      shared_with_mentor: params.sharedWithMentor,
    })
    .select()
    .single();

  if (error) throw error;

  // Notify assigned mentor in real time when student shares or explicitly requests support
  const wantsHelp = params.requestSupport || params.contactPreference === 'Yes, please.';
  if (wantsHelp && params.assignedMentorId && params.assignedMentorProfileId) {
    await sb.from('alerts').insert({
      student_id: params.studentId,
      mentor_id: params.assignedMentorId,
      trigger_type: 'Direct Support Request',
      headline: `Support Check-in – ${params.studentName}`,
      what_changed: params.sharedWithMentor
        ? `${params.studentName} completed a check-in (${params.mood}) and requested mentor support.`
        : `${params.studentName} explicitly requested support (journal details kept private per consent).`,
      contributing_indicators: params.sharedWithMentor
        ? ['Voluntary self-check-in', 'Direct support request']
        : ['Direct support request'],
      historical_comparison: 'Student initiated Silent Signal support outreach.',
      suggested_followup: 'Reach out via the student’s preferred contact method and discuss support options.',
      status: 'New',
    });

    await sb.from('notifications').insert({
      recipient_profile_id: params.assignedMentorProfileId,
      actor_profile_id: params.studentProfileId,
      title: 'New student check-in submitted',
      message: `${params.studentName} submitted a check-in and requested human support.`,
      category: 'checkin',
      link_tab: 'checkins',
    });
  }

  return checkin as CheckInRow;
}

export async function createDirectSupportRequest(params: {
  studentId: string;
  studentProfileId: string;
  studentName: string;
  mentorId: string | null;
  mentorProfileId: string | null;
  category: CampusOffice;
  description: string;
  preferredMethod: string;
  preferredTime: string;
  shareWithMentor: boolean;
}) {
  const sb = requireClient();
  const { data, error } = await sb
    .from('support_requests')
    .insert({
      student_id: params.studentId,
      mentor_id: params.shareWithMentor ? params.mentorId : null,
      category: params.category,
      description: params.description.trim() || null,
      preferred_method: params.preferredMethod,
      preferred_time: params.preferredTime,
      share_with_mentor: params.shareWithMentor,
      status: 'New',
    })
    .select()
    .single();

  if (error) throw error;

  if (params.shareWithMentor && params.mentorId && params.mentorProfileId) {
    await sb.from('alerts').insert({
      student_id: params.studentId,
      mentor_id: params.mentorId,
      trigger_type: 'Direct Support Request',
      headline: `Direct Support Request – ${params.studentName}`,
      what_changed: `${params.studentName} requested help from ${params.category}.`,
      contributing_indicators: ['Direct student request'],
      historical_comparison: 'Routed directly regardless of attendance/academic trends.',
      suggested_followup: 'Review request context and offer a supportive conversation or referral.',
      status: 'New',
    });

    await sb.from('notifications').insert({
      recipient_profile_id: params.mentorProfileId,
      actor_profile_id: params.studentProfileId,
      title: `Support request: ${params.category}`,
      message: `${params.studentName} requested support (${params.preferredMethod}).`,
      category: 'request',
      link_tab: 'requests',
    });
  }

  return data as SupportRequestRow;
}

export async function updateConsentRecord(studentId: string, patch: Partial<ConsentRow>) {
  const sb = requireClient();
  const { data, error } = await sb
    .from('consent_records')
    .update(patch)
    .eq('student_id', studentId)
    .select()
    .single();
  if (error) throw error;
  return data as ConsentRow;
}

export async function fetchMentorBundle(mentorId: string, mentorProfileId: string) {
  const sb = requireClient();

  const { data: assignments } = await sb
    .from('mentor_student_assignments')
    .select('*, students(*, profiles(*))')
    .eq('mentor_id', mentorId)
    .eq('active', true);

  const studentIds = (assignments ?? []).map((a) => a.student_id);

  const [
    { data: checkIns },
    { data: alerts },
    { data: requests },
    { data: referrals },
    { data: followUps },
    { data: appointments },
    { data: notifications },
    { data: engagement },
    { data: baselines },
  ] = await Promise.all([
    studentIds.length
      ? sb.from('student_checkins').select('*').in('student_id', studentIds).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    sb.from('alerts').select('*').eq('mentor_id', mentorId).order('created_at', { ascending: false }),
    studentIds.length
      ? sb.from('support_requests').select('*').in('student_id', studentIds).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    sb.from('referrals').select('*').eq('mentor_id', mentorId).order('created_at', { ascending: false }),
    sb.from('followups').select('*').eq('mentor_id', mentorId).order('due_date', { ascending: true }),
    sb.from('appointments').select('*').eq('mentor_id', mentorId).order('scheduled_date', { ascending: true }),
    sb.from('notifications').select('*').eq('recipient_profile_id', mentorProfileId).order('created_at', { ascending: false }),
    studentIds.length
      ? sb.from('engagement_records').select('*').in('student_id', studentIds).order('created_at', { ascending: true })
      : Promise.resolve({ data: [] }),
    studentIds.length
      ? sb.from('personal_baselines').select('*').in('student_id', studentIds)
      : Promise.resolve({ data: [] }),
  ]);

  return {
    assignments: (assignments ?? []) as AssignmentRow[],
    checkIns: (checkIns ?? []) as CheckInRow[],
    alerts: (alerts ?? []) as AlertRow[],
    requests: (requests ?? []) as SupportRequestRow[],
    referrals: (referrals ?? []) as ReferralRow[],
    followUps: (followUps ?? []) as FollowUpRow[],
    appointments: (appointments ?? []) as AppointmentRow[],
    notifications: (notifications ?? []) as NotificationRow[],
    engagement: (engagement ?? []) as EngagementRecordRow[],
    baselines: (baselines ?? []) as PersonalBaselineRow[],
  };
}

export async function updateAlertWorkflow(
  alertId: string,
  status: WorkflowStatus,
  mentorProfileId: string
) {
  const sb = requireClient();
  const { error } = await sb
    .from('alerts')
    .update({
      status,
      reviewed_at: status !== 'New' ? new Date().toISOString() : null,
    })
    .eq('id', alertId);
  if (error) throw error;
  await logAudit(mentorProfileId, `alert_${status.toLowerCase()}`, 'alerts', alertId);
}

export async function createReferralAndNotify(params: {
  studentId: string;
  studentProfileId: string;
  mentorId: string;
  mentorProfileId: string;
  campusOffice: CampusOffice;
  reason: string;
  summary: string;
  supportRequestId?: string;
}) {
  const sb = requireClient();
  const { data: referral, error } = await sb
    .from('referrals')
    .insert({
      student_id: params.studentId,
      mentor_id: params.mentorId,
      support_request_id: params.supportRequestId ?? null,
      campus_office: params.campusOffice,
      reason: params.reason.trim(),
      summary: params.summary.trim() || null,
      consent_confirmed: true,
      status: 'Referred',
    })
    .select()
    .single();
  if (error) throw error;

  if (params.supportRequestId) {
    await sb
      .from('support_requests')
      .update({ status: 'Referred' })
      .eq('id', params.supportRequestId);
  }

  await sb.from('notifications').insert({
    recipient_profile_id: params.studentProfileId,
    actor_profile_id: params.mentorProfileId,
    title: `Referral created: ${params.campusOffice}`,
    message: 'Your mentor has connected you with a campus support office. View details in My Support.',
    category: 'referral',
    link_tab: 'support',
  });

  await logAudit(params.mentorProfileId, 'create_referral', 'referrals', referral.id, {
    office: params.campusOffice,
  });

  return referral as ReferralRow;
}

export async function scheduleAppointmentAndNotify(params: {
  studentId: string;
  studentProfileId: string;
  mentorId: string;
  mentorProfileId: string;
  referralId?: string;
  scheduledDate: string;
  scheduledTime: string;
  locationOrMode: string;
  notes?: string;
}) {
  const sb = requireClient();
  const { data, error } = await sb
    .from('appointments')
    .insert({
      student_id: params.studentId,
      mentor_id: params.mentorId,
      referral_id: params.referralId ?? null,
      scheduled_date: params.scheduledDate,
      scheduled_time: params.scheduledTime,
      location_or_mode: params.locationOrMode,
      status: 'Scheduled',
      notes: params.notes?.trim() || null,
    })
    .select()
    .single();
  if (error) throw error;

  await sb.from('notifications').insert({
    recipient_profile_id: params.studentProfileId,
    actor_profile_id: params.mentorProfileId,
    title: 'Your appointment has been scheduled',
    message: `Scheduled for ${params.scheduledDate} at ${params.scheduledTime} (${params.locationOrMode}).`,
    category: 'appointment',
    link_tab: 'appointments',
  });

  return data as AppointmentRow;
}

export async function createOrUpdateFollowUp(params: {
  studentId: string;
  studentProfileId: string;
  mentorId: string;
  mentorProfileId: string;
  referralId?: string;
  dueDate: string;
  actionRequired: string;
  notes?: string;
  status: WorkflowStatus;
}) {
  const sb = requireClient();
  const { data, error } = await sb
    .from('followups')
    .insert({
      student_id: params.studentId,
      mentor_id: params.mentorId,
      referral_id: params.referralId ?? null,
      due_date: params.dueDate,
      action_required: params.actionRequired.trim(),
      notes: params.notes?.trim() || null,
      status: params.status,
    })
    .select()
    .single();
  if (error) throw error;

  await sb.from('notifications').insert({
    recipient_profile_id: params.studentProfileId,
    actor_profile_id: params.mentorProfileId,
    title: 'Your mentor has updated your support request',
    message: `Follow-up status: ${params.status} (${params.actionRequired}).`,
    category: 'followup',
    link_tab: 'support',
  });

  return data as FollowUpRow;
}

export async function updateFollowUpStatus(
  followUpId: string,
  status: WorkflowStatus,
  studentProfileId: string | undefined,
  mentorProfileId: string
) {
  const sb = requireClient();
  const { error } = await sb.from('followups').update({ status }).eq('id', followUpId);
  if (error) throw error;

  if (studentProfileId) {
    await sb.from('notifications').insert({
      recipient_profile_id: studentProfileId,
      actor_profile_id: mentorProfileId,
      title: 'Your mentor has updated your support request',
      message: `Follow-up status updated to "${status}".`,
      category: 'followup',
      link_tab: 'support',
    });
  }
}

export async function fetchAdminOverview() {
  const sb = requireClient();
  const [
    { data: profiles },
    { data: students },
    { data: mentors },
    { data: assignments },
    { data: invitations },
    { data: auditLogs },
    { data: contactMessages },
  ] = await Promise.all([
    sb.from('profiles').select('*').order('created_at', { ascending: false }),
    sb.from('students').select('*, profiles(*)'),
    sb.from('mentors').select('*, profiles(*)'),
    sb.from('mentor_student_assignments').select('*, students(*, profiles(*)), mentors(*, profiles(*))').eq('active', true),
    sb.from('team_invitations').select('*').order('created_at', { ascending: false }),
    sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(25),
    sb.from('contact_messages').select('*').order('created_at', { ascending: false }),
  ]);

  return {
    profiles: (profiles ?? []) as ProfileRow[],
    students: students ?? [],
    mentors: mentors ?? [],
    assignments: (assignments ?? []) as AssignmentRow[],
    invitations: invitations ?? [],
    auditLogs: auditLogs ?? [],
    contactMessages: contactMessages ?? [],
  };
}
