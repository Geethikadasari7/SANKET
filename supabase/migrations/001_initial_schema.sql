-- ============================================================================
-- SANKETRA: Beyond Prediction. Into Prevention.
-- Migration 001: Complete PostgreSQL Schema + Indexes + Realtime Publication
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. PROFILES (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'mentor', 'admin')),
  requested_role TEXT NOT NULL DEFAULT 'student' CHECK (requested_role IN ('student', 'mentor')),
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  university TEXT NOT NULL,
  department TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. STUDENTS
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_code TEXT,
  year_of_study TEXT NOT NULL DEFAULT 'Second Year',
  preferred_language TEXT NOT NULL DEFAULT 'English',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. MENTORS
CREATE TABLE IF NOT EXISTS public.mentors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  designation TEXT NOT NULL DEFAULT 'Faculty Mentor',
  institution_verified BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. MENTOR-STUDENT ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.mentor_student_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (mentor_id, student_id)
);

-- 5. CONSENT RECORDS
CREATE TABLE IF NOT EXISTS public.consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  participate_checkins BOOLEAN NOT NULL DEFAULT TRUE,
  share_checkins_with_mentor BOOLEAN NOT NULL DEFAULT TRUE,
  share_private_notes BOOLEAN NOT NULL DEFAULT FALSE,
  enable_attendance_indicator BOOLEAN NOT NULL DEFAULT TRUE,
  enable_academic_indicator BOOLEAN NOT NULL DEFAULT TRUE,
  enable_checkin_pattern BOOLEAN NOT NULL DEFAULT TRUE,
  enable_digital_indicator BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_contact_method TEXT NOT NULL DEFAULT 'In-app / Campus Meeting',
  safeguarding_acknowledged BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PERSONAL BASELINES (Non-diagnostic, per-student routine only)
CREATE TABLE IF NOT EXISTS public.personal_baselines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  attendance_baseline NUMERIC(5,2),
  academic_baseline NUMERIC(5,2),
  checkin_frequency_baseline NUMERIC(5,2),
  digital_engagement_baseline NUMERIC(5,2),
  rule_attendance_drop_pct NUMERIC(5,2) NOT NULL DEFAULT 15.0,
  rule_academic_drop_pct NUMERIC(5,2) NOT NULL DEFAULT 20.0,
  sufficient_history BOOLEAN NOT NULL DEFAULT FALSE,
  baseline_note TEXT NOT NULL DEFAULT 'Building your personal baseline',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ENGAGEMENT RECORDS
CREATE TABLE IF NOT EXISTS public.engagement_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  period_label TEXT NOT NULL,
  attendance_pct NUMERIC(5,2) NOT NULL CHECK (attendance_pct >= 0 AND attendance_pct <= 100),
  academic_pct NUMERIC(5,2) NOT NULL CHECK (academic_pct >= 0 AND academic_pct <= 100),
  mentoring_pct NUMERIC(5,2) NOT NULL CHECK (mentoring_pct >= 0 AND mentoring_pct <= 100),
  digital_engagement_pct NUMERIC(5,2) CHECK (digital_engagement_pct >= 0 AND digital_engagement_pct <= 100),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. STUDENT CHECK-INS (Silent Signal)
CREATE TABLE IF NOT EXISTS public.student_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mood TEXT NOT NULL CHECK (mood IN ('Great', 'Good', 'Okay', 'Stressed', 'Overwhelmed')),
  day_summary TEXT NOT NULL DEFAULT 'Steady' CHECK (day_summary IN ('Smooth', 'Steady', 'Challenging', 'Heavy')),
  challenges TEXT[] NOT NULL DEFAULT '{}',
  public_summary TEXT,
  private_journal_note TEXT,
  language TEXT NOT NULL DEFAULT 'English',
  contact_preference TEXT NOT NULL DEFAULT 'Not right now.' CHECK (contact_preference IN ('Yes, please.', 'Not right now.', 'I would like more information.')),
  request_support BOOLEAN NOT NULL DEFAULT FALSE,
  shared_with_mentor BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. SUPPORT REQUESTS
CREATE TABLE IF NOT EXISTS public.support_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mentor_id UUID REFERENCES public.mentors(id) ON DELETE SET NULL,
  confirmation_code TEXT NOT NULL DEFAULT ('SAA-' || substr(md5(random()::text), 1, 6)),
  category TEXT NOT NULL CHECK (category IN ('Academic Support', 'Financial Aid', 'Counselling & Wellbeing', 'Student Welfare')),
  description TEXT,
  preferred_method TEXT NOT NULL DEFAULT 'In-app / Campus Meeting',
  preferred_time TEXT NOT NULL DEFAULT 'Flexible',
  share_with_mentor BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Contacted', 'Follow-up Scheduled', 'Referred', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. EXPLAINABLE ALERTS
CREATE TABLE IF NOT EXISTS public.alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mentor_id UUID REFERENCES public.mentors(id) ON DELETE SET NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('Baseline Shift', 'Direct Support Request', 'Check-in & Baseline')),
  headline TEXT NOT NULL,
  what_changed TEXT NOT NULL,
  contributing_indicators TEXT[] NOT NULL DEFAULT '{}',
  historical_comparison TEXT NOT NULL,
  suggested_followup TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Contacted', 'Follow-up Scheduled', 'Referred', 'Resolved')),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. REFERRALS
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  support_request_id UUID REFERENCES public.support_requests(id) ON DELETE SET NULL,
  campus_office TEXT NOT NULL CHECK (campus_office IN ('Academic Support', 'Financial Aid', 'Counselling & Wellbeing', 'Student Welfare')),
  reason TEXT NOT NULL,
  summary TEXT,
  consent_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'Referred' CHECK (status IN ('New', 'Reviewed', 'Contacted', 'Follow-up Scheduled', 'Referred', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. FOLLOW-UPS
CREATE TABLE IF NOT EXISTS public.followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  referral_id UUID REFERENCES public.referrals(id) ON DELETE SET NULL,
  due_date DATE NOT NULL,
  action_required TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'Follow-up Scheduled' CHECK (status IN ('New', 'Reviewed', 'Contacted', 'Follow-up Scheduled', 'Referred', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. APPOINTMENTS
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  referral_id UUID REFERENCES public.referrals(id) ON DELETE SET NULL,
  scheduled_date DATE NOT NULL,
  scheduled_time TEXT NOT NULL,
  location_or_mode TEXT NOT NULL DEFAULT 'Campus Support Office',
  status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'Completed', 'Rescheduled', 'Cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. IN-APP NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('checkin', 'alert', 'request', 'referral', 'appointment', 'followup', 'general')),
  link_tab TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. CONTACT MESSAGES (Public Contact Us submissions)
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. TEAM 91 / INSTITUTION INVITATIONS (Admin-controlled onboarding)
CREATE TABLE IF NOT EXISTS public.team_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code TEXT NOT NULL UNIQUE DEFAULT upper(substr(md5(random()::text), 1, 8)),
  invitee_name TEXT NOT NULL,
  university TEXT NOT NULL,
  intended_role TEXT NOT NULL DEFAULT 'mentor' CHECK (intended_role IN ('student', 'mentor')),
  consent_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  claimed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  claimed_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_students_profile ON public.students(profile_id);
CREATE INDEX IF NOT EXISTS idx_mentors_profile ON public.mentors(profile_id);
CREATE INDEX IF NOT EXISTS idx_assignments_mentor ON public.mentor_student_assignments(mentor_id) WHERE active = TRUE;
CREATE INDEX IF NOT EXISTS idx_assignments_student ON public.mentor_student_assignments(student_id) WHERE active = TRUE;
CREATE INDEX IF NOT EXISTS idx_checkins_student_created ON public.student_checkins(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_engagement_student_created ON public.engagement_records(student_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_alerts_mentor_created ON public.alerts(mentor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_student ON public.support_requests(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_referrals_student ON public.referrals(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_followups_mentor ON public.followups(mentor_id, due_date ASC);
CREATE INDEX IF NOT EXISTS idx_appointments_student ON public.appointments(student_id, scheduled_date ASC);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_profile_id, created_at DESC);

-- UPDATED_AT TRIGGERS
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles','students','mentors','mentor_student_assignments','consent_records',
    'personal_baselines','engagement_records','student_checkins','support_requests',
    'alerts','referrals','followups','appointments','notifications','contact_messages','team_invitations'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_updated_at_%I ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_updated_at_%I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
  END LOOP;
END;
$$;

-- ENABLE REALTIME ON INTERACTIVE TABLES
ALTER PUBLICATION supabase_realtime ADD TABLE public.student_checkins;
ALTER PUBLICATION supabase_realtime ADD TABLE public.alerts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.referrals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.followups;
ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
