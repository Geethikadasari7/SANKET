-- ============================================================================
-- SANKETRA / SAATHI: Complete One-Click Supabase Setup Script
-- Safe to run once (or re-run). Includes schema, RLS, triggers, Realtime,
-- synthetic demo RPC, and backfill for any already-registered Auth users.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. TABLES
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

CREATE TABLE IF NOT EXISTS public.support_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mentor_id UUID REFERENCES public.mentors(id) ON DELETE SET NULL,
  confirmation_code TEXT NOT NULL DEFAULT ('SNK-' || substr(md5(random()::text), 1, 6)),
  category TEXT NOT NULL CHECK (category IN ('Academic Support', 'Financial Aid', 'Counselling & Wellbeing', 'Student Welfare')),
  description TEXT,
  preferred_method TEXT NOT NULL DEFAULT 'In-app / Campus Meeting',
  preferred_time TEXT NOT NULL DEFAULT 'Flexible',
  share_with_mentor BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Contacted', 'Follow-up Scheduled', 'Referred', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

-- 2. INDEXES & UPDATED_AT TRIGGERS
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

DO $$
DECLARE t TEXT;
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

-- 3. REALTIME PUBLICATION (idempotent)
DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'student_checkins','alerts','support_requests','referrals','followups','appointments','notifications'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
    END IF;
  END LOOP;
END;
$$;

-- 4. SECURITY HELPERS & AUTH TRIGGER
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT role FROM public.profiles WHERE id = auth.uid(); $$;

CREATE OR REPLACE FUNCTION public.is_approved_mentor()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'mentor' AND approval_status = 'approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.my_student_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT id FROM public.students WHERE profile_id = auth.uid(); $$;

CREATE OR REPLACE FUNCTION public.my_mentor_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT id FROM public.mentors WHERE profile_id = auth.uid(); $$;

CREATE OR REPLACE FUNCTION public.is_assigned_mentor_of(target_student_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.mentor_student_assignments a
    JOIN public.mentors m ON m.id = a.mentor_id
    JOIN public.profiles p ON p.id = m.profile_id
    WHERE a.student_id = target_student_id
      AND a.active = TRUE
      AND m.profile_id = auth.uid()
      AND p.role = 'mentor'
      AND p.approval_status = 'approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.guard_profile_privilege_escalation()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND (SELECT role FROM public.profiles WHERE id = auth.uid()) IS DISTINCT FROM 'admin' THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
      RAISE EXCEPTION 'Only administrators may modify roles or mentor approval status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_escalation ON public.profiles;
CREATE TRIGGER trg_guard_profile_escalation
  BEFORE UPDATE ON public.profiles FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_privilege_escalation();

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  req_role TEXT := COALESCE(NEW.raw_user_meta_data->>'requested_role', 'student');
  v_student_id UUID;
BEGIN
  IF req_role NOT IN ('student', 'mentor') THEN req_role := 'student'; END IF;

  INSERT INTO public.profiles (
    id, role, requested_role, approval_status, full_name, email, phone, university, department
  ) VALUES (
    NEW.id,
    CASE WHEN req_role = 'mentor' THEN 'mentor' ELSE 'student' END,
    req_role,
    CASE WHEN req_role = 'mentor' THEN 'pending' ELSE 'approved' END,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'university', 'University'),
    COALESCE(NEW.raw_user_meta_data->>'department', 'General')
  )
  ON CONFLICT (id) DO NOTHING;

  IF req_role = 'student' THEN
    INSERT INTO public.students (profile_id, student_code, year_of_study)
    VALUES (
      NEW.id,
      NULLIF(NEW.raw_user_meta_data->>'student_code', ''),
      COALESCE(NEW.raw_user_meta_data->>'year_of_study', 'Second Year')
    )
    ON CONFLICT (profile_id) DO NOTHING;

    SELECT id INTO v_student_id FROM public.students WHERE profile_id = NEW.id;
    INSERT INTO public.consent_records (student_id) VALUES (v_student_id) ON CONFLICT (student_id) DO NOTHING;
    INSERT INTO public.personal_baselines (student_id) VALUES (v_student_id) ON CONFLICT (student_id) DO NOTHING;
  ELSE
    INSERT INTO public.mentors (profile_id, designation, institution_verified)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'designation', 'Faculty Mentor'), FALSE)
    ON CONFLICT (profile_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 5. ENABLE RLS & POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_student_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;

-- Drop & recreate policies cleanly so re-runs never error
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (id = auth.uid());
DROP POLICY IF EXISTS "Admins read all profiles" ON public.profiles;
CREATE POLICY "Admins read all profiles" ON public.profiles FOR SELECT USING (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Mentors read assigned student profiles" ON public.profiles;
CREATE POLICY "Mentors read assigned student profiles" ON public.profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.students s WHERE s.profile_id = profiles.id AND public.is_assigned_mentor_of(s.id))
);
DROP POLICY IF EXISTS "Students read assigned mentor profile" ON public.profiles;
CREATE POLICY "Students read assigned mentor profile" ON public.profiles FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.mentors m
    JOIN public.mentor_student_assignments a ON a.mentor_id = m.id
    WHERE m.profile_id = profiles.id AND a.student_id = public.my_student_id() AND a.active = TRUE
  )
);
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "Admins update any profile" ON public.profiles;
CREATE POLICY "Admins update any profile" ON public.profiles FOR UPDATE USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Students read/update own student row" ON public.students;
CREATE POLICY "Students read/update own student row" ON public.students FOR ALL USING (profile_id = auth.uid()) WITH CHECK (profile_id = auth.uid());
DROP POLICY IF EXISTS "Assigned mentors read assigned students" ON public.students;
CREATE POLICY "Assigned mentors read assigned students" ON public.students FOR SELECT USING (public.is_assigned_mentor_of(id));
DROP POLICY IF EXISTS "Admins read student directory" ON public.students;
CREATE POLICY "Admins read student directory" ON public.students FOR SELECT USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Mentors read/update own mentor row" ON public.mentors;
CREATE POLICY "Mentors read/update own mentor row" ON public.mentors FOR ALL USING (profile_id = auth.uid()) WITH CHECK (profile_id = auth.uid());
DROP POLICY IF EXISTS "Students read assigned mentor" ON public.mentors;
CREATE POLICY "Students read assigned mentor" ON public.mentors FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.mentor_student_assignments a WHERE a.mentor_id = mentors.id AND a.student_id = public.my_student_id() AND a.active = TRUE)
);
DROP POLICY IF EXISTS "Admins manage mentors" ON public.mentors;
CREATE POLICY "Admins manage mentors" ON public.mentors FOR ALL USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Students view own assignment" ON public.mentor_student_assignments;
CREATE POLICY "Students view own assignment" ON public.mentor_student_assignments FOR SELECT USING (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Mentors view own assignments" ON public.mentor_student_assignments;
CREATE POLICY "Mentors view own assignments" ON public.mentor_student_assignments FOR SELECT USING (mentor_id = public.my_mentor_id() AND public.is_approved_mentor());
DROP POLICY IF EXISTS "Admins manage assignments" ON public.mentor_student_assignments;
CREATE POLICY "Admins manage assignments" ON public.mentor_student_assignments FOR ALL USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Students manage own consent" ON public.consent_records;
CREATE POLICY "Students manage own consent" ON public.consent_records FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors read consent flags" ON public.consent_records;
CREATE POLICY "Assigned mentors read consent flags" ON public.consent_records FOR SELECT USING (public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Students read own baseline" ON public.personal_baselines;
CREATE POLICY "Students read own baseline" ON public.personal_baselines FOR SELECT USING (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Students upsert own baseline" ON public.personal_baselines;
CREATE POLICY "Students upsert own baseline" ON public.personal_baselines FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors read baselines" ON public.personal_baselines;
CREATE POLICY "Assigned mentors read baselines" ON public.personal_baselines FOR SELECT USING (public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Students read/insert own engagement" ON public.engagement_records;
CREATE POLICY "Students read/insert own engagement" ON public.engagement_records FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors read engagement" ON public.engagement_records;
CREATE POLICY "Assigned mentors read engagement" ON public.engagement_records FOR SELECT USING (public.is_assigned_mentor_of(student_id));
DROP POLICY IF EXISTS "Admins insert demo engagement" ON public.engagement_records;
CREATE POLICY "Admins insert demo engagement" ON public.engagement_records FOR ALL USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Students manage own checkins" ON public.student_checkins;
CREATE POLICY "Students manage own checkins" ON public.student_checkins FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors read shared checkins" ON public.student_checkins;
CREATE POLICY "Assigned mentors read shared checkins" ON public.student_checkins FOR SELECT USING (shared_with_mentor = TRUE AND public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Students manage own requests" ON public.support_requests;
CREATE POLICY "Students manage own requests" ON public.support_requests FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors manage requests" ON public.support_requests;
CREATE POLICY "Assigned mentors manage requests" ON public.support_requests FOR ALL USING (public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Students insert/read own alerts" ON public.alerts;
CREATE POLICY "Students insert/read own alerts" ON public.alerts FOR SELECT USING (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Students can create baseline alerts on own submit" ON public.alerts;
CREATE POLICY "Students can create baseline alerts on own submit" ON public.alerts FOR INSERT WITH CHECK (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors manage alerts" ON public.alerts;
CREATE POLICY "Assigned mentors manage alerts" ON public.alerts FOR ALL USING (public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Students read own referrals" ON public.referrals;
CREATE POLICY "Students read own referrals" ON public.referrals FOR SELECT USING (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors manage referrals" ON public.referrals;
CREATE POLICY "Assigned mentors manage referrals" ON public.referrals FOR ALL USING (public.is_assigned_mentor_of(student_id)) WITH CHECK (public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Students read own followups" ON public.followups;
CREATE POLICY "Students read own followups" ON public.followups FOR SELECT USING (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors manage followups" ON public.followups;
CREATE POLICY "Assigned mentors manage followups" ON public.followups FOR ALL USING (public.is_assigned_mentor_of(student_id)) WITH CHECK (public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Students read own appointments" ON public.appointments;
CREATE POLICY "Students read own appointments" ON public.appointments FOR SELECT USING (student_id = public.my_student_id());
DROP POLICY IF EXISTS "Assigned mentors manage appointments" ON public.appointments;
CREATE POLICY "Assigned mentors manage appointments" ON public.appointments FOR ALL USING (public.is_assigned_mentor_of(student_id)) WITH CHECK (public.is_assigned_mentor_of(student_id));

DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
CREATE POLICY "Users manage own notifications" ON public.notifications FOR ALL USING (recipient_profile_id = auth.uid()) WITH CHECK (recipient_profile_id = auth.uid());
DROP POLICY IF EXISTS "Authenticated users can send authorized notifications" ON public.notifications;
CREATE POLICY "Authenticated users can send authorized notifications" ON public.notifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can submit contact message" ON public.contact_messages;
CREATE POLICY "Anyone can submit contact message" ON public.contact_messages FOR INSERT WITH CHECK (TRUE);
DROP POLICY IF EXISTS "Admins read/manage contact messages" ON public.contact_messages;
CREATE POLICY "Admins read/manage contact messages" ON public.contact_messages FOR ALL USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Authenticated users insert own audit log" ON public.audit_logs;
CREATE POLICY "Authenticated users insert own audit log" ON public.audit_logs FOR INSERT WITH CHECK (actor_id = auth.uid());
DROP POLICY IF EXISTS "Admins read audit logs" ON public.audit_logs;
CREATE POLICY "Admins read audit logs" ON public.audit_logs FOR SELECT USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins manage invitations" ON public.team_invitations;
CREATE POLICY "Admins manage invitations" ON public.team_invitations FOR ALL USING (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Anyone can validate invite code by exact match" ON public.team_invitations;
CREATE POLICY "Anyone can validate invite code by exact match" ON public.team_invitations FOR SELECT USING (claimed_by IS NULL OR claimed_by = auth.uid());
DROP POLICY IF EXISTS "Authenticated users claim own invitation" ON public.team_invitations;
CREATE POLICY "Authenticated users claim own invitation" ON public.team_invitations FOR UPDATE USING (claimed_by IS NULL) WITH CHECK (claimed_by = auth.uid());

-- 6. DEMO SEED RPC
CREATE OR REPLACE FUNCTION public.seed_synthetic_student_history(target_student_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (target_student_id = public.my_student_id() OR public.current_user_role() = 'admin') THEN
    RAISE EXCEPTION 'Not authorized to seed demonstration records for this student.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.engagement_records WHERE student_id = target_student_id) THEN
    RETURN;
  END IF;

  INSERT INTO public.engagement_records (student_id, period_label, attendance_pct, academic_pct, mentoring_pct, is_demo)
  VALUES
    (target_student_id, 'Week 1', 94, 90, 100, TRUE),
    (target_student_id, 'Week 2', 92, 90, 100, TRUE),
    (target_student_id, 'Week 3', 90, 88, 100, TRUE),
    (target_student_id, 'Week 4', 82, 78, 75,  TRUE),
    (target_student_id, 'Week 5', 71, 62, 50,  TRUE),
    (target_student_id, 'Week 6', 65, 50, 25,  TRUE);

  UPDATE public.personal_baselines
  SET attendance_baseline = 92.0,
      academic_baseline = 90.0,
      checkin_frequency_baseline = 100.0,
      sufficient_history = TRUE,
      baseline_note = 'Calculated from prior 3-week normal routine (Synthetic Demo Data)'
  WHERE student_id = target_student_id;
END;
$$;

-- 7. BACKFILL ANY EXISTING AUTH USERS WHO REGISTERED BEFORE TABLES EXISTED
DO $$
DECLARE
  u RECORD;
  req_role TEXT;
  v_student_id UUID;
BEGIN
  FOR u IN SELECT * FROM auth.users WHERE email IS NOT NULL LOOP
    req_role := COALESCE(u.raw_user_meta_data->>'requested_role', 'student');
    IF req_role NOT IN ('student', 'mentor') THEN req_role := 'student'; END IF;

    INSERT INTO public.profiles (
      id, role, requested_role, approval_status, full_name, email, phone, university, department
    ) VALUES (
      u.id,
      CASE WHEN req_role = 'mentor' THEN 'mentor' ELSE 'student' END,
      req_role,
      CASE WHEN req_role = 'mentor' THEN 'pending' ELSE 'approved' END,
      COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
      u.email,
      u.raw_user_meta_data->>'phone',
      COALESCE(u.raw_user_meta_data->>'university', 'University'),
      COALESCE(u.raw_user_meta_data->>'department', 'General')
    )
    ON CONFLICT (id) DO NOTHING;

    IF req_role = 'student' THEN
      INSERT INTO public.students (profile_id, student_code, year_of_study)
      VALUES (
        u.id,
        NULLIF(u.raw_user_meta_data->>'student_code', ''),
        COALESCE(u.raw_user_meta_data->>'year_of_study', 'Second Year')
      )
      ON CONFLICT (profile_id) DO NOTHING;

      SELECT id INTO v_student_id FROM public.students WHERE profile_id = u.id;
      IF v_student_id IS NOT NULL THEN
        INSERT INTO public.consent_records (student_id) VALUES (v_student_id) ON CONFLICT (student_id) DO NOTHING;
        INSERT INTO public.personal_baselines (student_id) VALUES (v_student_id) ON CONFLICT (student_id) DO NOTHING;
      END IF;
    ELSE
      INSERT INTO public.mentors (profile_id, designation, institution_verified)
      VALUES (u.id, COALESCE(u.raw_user_meta_data->>'designation', 'Faculty Mentor'), FALSE)
      ON CONFLICT (profile_id) DO NOTHING;
    END IF;
  END LOOP;
END;
$$;


-- ============================================================================
-- 8. JUDGE SHOWCASE DEMO RPCs (8 Fictional Students + Full Prototype Workflows)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.seed_judge_showcase_demo(target_mentor_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_mentor_profile_id UUID;
  v_req_id UUID;
  v_ref_id UUID;
  v_stu_id UUID;
  v_uid UUID;
  demo_students CONSTANT JSONB := '[
    {"id":"11111111-1111-4111-8111-111111111101","email":"rahul.demo@sanketra.edu","name":"Rahul Sharma","dept":"Computer Science","year":"Second Year","code":"STU2026-001"},
    {"id":"11111111-1111-4111-8111-111111111102","email":"aisha.demo@sanketra.edu","name":"Aisha Khan","dept":"Electronics","year":"Third Year","code":"STU2026-002"},
    {"id":"11111111-1111-4111-8111-111111111103","email":"arjun.demo@sanketra.edu","name":"Arjun Reddy","dept":"Mechanical Engineering","year":"Second Year","code":"STU2026-003"},
    {"id":"11111111-1111-4111-8111-111111111104","email":"meera.demo@sanketra.edu","name":"Meera Nair","dept":"Business Administration","year":"First Year","code":"STU2026-004"},
    {"id":"11111111-1111-4111-8111-111111111105","email":"karthik.demo@sanketra.edu","name":"Karthik Rao","dept":"Computer Science","year":"Third Year","code":"STU2026-005"},
    {"id":"11111111-1111-4111-8111-111111111106","email":"sneha.demo@sanketra.edu","name":"Sneha Iyer","dept":"Civil Engineering","year":"Second Year","code":"STU2026-006"},
    {"id":"11111111-1111-4111-8111-111111111107","email":"dev.demo@sanketra.edu","name":"Dev Patel","dept":"Information Technology","year":"Fourth Year","code":"STU2026-007"},
    {"id":"11111111-1111-4111-8111-111111111108","email":"nisha.demo@sanketra.edu","name":"Nisha Verma","dept":"Electrical Engineering","year":"First Year","code":"STU2026-008"}
  ]'::jsonb;
  elem JSONB;
  rahul_sid UUID;
  aisha_sid UUID;
  arjun_sid UUID;
  meera_sid UUID;
  karthik_sid UUID;
  sneha_sid UUID;
  dev_sid UUID;
  nisha_sid UUID;
BEGIN
  IF NOT (
    target_mentor_id = public.my_mentor_id()
    OR public.current_user_role() = 'admin'
  ) THEN
    RAISE EXCEPTION 'Not authorized to load judge demo data for this mentor.';
  END IF;

  SELECT profile_id INTO v_mentor_profile_id FROM public.mentors WHERE id = target_mentor_id;
  IF v_mentor_profile_id IS NULL THEN
    RAISE EXCEPTION 'Mentor record not found.';
  END IF;

  FOR elem IN SELECT * FROM jsonb_array_elements(demo_students) LOOP
    v_uid := (elem->>'id')::uuid;

    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_uid OR email = elem->>'email') THEN
      INSERT INTO auth.users (
        id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change
      ) VALUES (
        v_uid,
        '00000000-0000-0000-0000-000000000000'::uuid,
        'authenticated',
        'authenticated',
        elem->>'email',
        crypt('DemoOnly!2026', gen_salt('bf')),
        NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object(
          'full_name', elem->>'name',
          'requested_role', 'student',
          'university', 'SANKETRA Demo University',
          'department', elem->>'dept',
          'year_of_study', elem->>'year',
          'student_code', elem->>'code'
        ),
        NOW(), NOW(), '', '', '', ''
      );
    END IF;

    SELECT id INTO v_stu_id FROM public.students WHERE profile_id = v_uid;
    IF v_stu_id IS NULL THEN
      SELECT s.id INTO v_stu_id
      FROM public.students s
      JOIN public.profiles p ON p.id = s.profile_id
      WHERE p.email = elem->>'email';
    END IF;

    UPDATE public.profiles SET is_demo = TRUE WHERE id = v_uid;
    UPDATE public.students SET is_demo = TRUE WHERE id = v_stu_id;

    INSERT INTO public.mentor_student_assignments (mentor_id, student_id, active)
    VALUES (target_mentor_id, v_stu_id, TRUE)
    ON CONFLICT (mentor_id, student_id) DO UPDATE SET active = TRUE;

    IF elem->>'code' = 'STU2026-001' THEN rahul_sid := v_stu_id;
    ELSIF elem->>'code' = 'STU2026-002' THEN aisha_sid := v_stu_id;
    ELSIF elem->>'code' = 'STU2026-003' THEN arjun_sid := v_stu_id;
    ELSIF elem->>'code' = 'STU2026-004' THEN meera_sid := v_stu_id;
    ELSIF elem->>'code' = 'STU2026-005' THEN karthik_sid := v_stu_id;
    ELSIF elem->>'code' = 'STU2026-006' THEN sneha_sid := v_stu_id;
    ELSIF elem->>'code' = 'STU2026-007' THEN dev_sid := v_stu_id;
    ELSIF elem->>'code' = 'STU2026-008' THEN nisha_sid := v_stu_id;
    END IF;
  END LOOP;

  IF NOT EXISTS (SELECT 1 FROM public.engagement_records WHERE student_id = rahul_sid) THEN
    INSERT INTO public.engagement_records (student_id, period_label, attendance_pct, academic_pct, mentoring_pct, is_demo) VALUES
      (rahul_sid, 'Week 1', 94, 90, 100, TRUE),
      (rahul_sid, 'Week 2', 92, 90, 100, TRUE),
      (rahul_sid, 'Week 3', 90, 88, 100, TRUE),
      (rahul_sid, 'Week 4', 80, 76, 75,  TRUE),
      (rahul_sid, 'Week 5', 70, 60, 50,  TRUE),
      (rahul_sid, 'Week 6', 65, 50, 25,  TRUE),
      (aisha_sid, 'Week 1', 90, 88, 100, TRUE),
      (aisha_sid, 'Week 2', 91, 86, 100, TRUE),
      (aisha_sid, 'Week 3', 89, 88, 100, TRUE),
      (aisha_sid, 'Week 4', 90, 87, 100, TRUE),
      (dev_sid,   'Week 1', 88, 84, 100, TRUE),
      (dev_sid,   'Week 2', 86, 82, 100, TRUE),
      (dev_sid,   'Week 3', 84, 80, 50,  TRUE),
      (dev_sid,   'Week 4', 82, 78, 25,  TRUE);

    UPDATE public.personal_baselines
    SET attendance_baseline = 92.0, academic_baseline = 90.0, checkin_frequency_baseline = 100.0,
        sufficient_history = TRUE, baseline_note = 'Compared strictly against Rahul''s prior 3-week routine (Synthetic Demo)'
    WHERE student_id = rahul_sid;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.student_checkins WHERE student_id = rahul_sid AND is_demo = TRUE) THEN
    INSERT INTO public.student_checkins (student_id, mood, day_summary, challenges, public_summary, language, contact_preference, request_support, shared_with_mentor, is_demo) VALUES
      (rahul_sid, 'Overwhelmed', 'Heavy', ARRAY['Academic pressure','Time management'], 'Falling behind on second-year CS lab submissions and feeling overwhelmed.', 'English', 'Yes, please.', TRUE, TRUE, TRUE),
      (aisha_sid, 'Stressed', 'Challenging', ARRAY['Financial concerns'], 'Need guidance on semester fee extension and scholarship paperwork.', 'English', 'Yes, please.', TRUE, TRUE, TRUE),
      (meera_sid, 'Okay', 'Steady', ARRAY['Time management'], 'Adjusting to first-year schedule; managing coursework steadily.', 'English', 'Not right now.', FALSE, TRUE, TRUE),
      (arjun_sid, 'Good', 'Smooth', ARRAY[]::TEXT[], 'All mechanical workshop labs on track this week.', 'English', 'Not right now.', FALSE, TRUE, TRUE),
      (sneha_sid, 'Great', 'Smooth', ARRAY[]::TEXT[], 'Group survey project going well!', 'English', 'Not right now.', FALSE, TRUE, TRUE);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.alerts WHERE mentor_id = target_mentor_id AND student_id = rahul_sid) THEN
    INSERT INTO public.alerts (student_id, mentor_id, trigger_type, headline, what_changed, contributing_indicators, historical_comparison, suggested_followup, status) VALUES
      (rahul_sid, target_mentor_id, 'Check-in & Baseline', 'Support Check-in & Routine Shift – Rahul Sharma',
       'Attendance shifted from 92% to 65%, assignments dropped from 9/10 to 5/10, and Rahul requested contact.',
       ARRAY['Attendance trend','Academic participation','Voluntary self-check-in'],
       'Compared solely against Rahul''s 92% normal baseline—not peer averages or clinical labels.',
       'Invite Rahul for a warm 15-minute check-in conversation and offer Academic Support.', 'New'),
      (aisha_sid, target_mentor_id, 'Direct Support Request', 'Direct Support Request – Aisha Khan',
       'Aisha directly requested Financial Aid guidance despite stable attendance (90%).',
       ARRAY['Direct student request','Voluntary self-check-in'],
       'Demonstrates that direct student requests reach mentors even when grades/attendance are steady.',
       'Connect Aisha with the Financial Aid office for scholarship & fee assistance.', 'New'),
      (dev_sid, target_mentor_id, 'Baseline Shift', 'Mentoring Rhythm Shift – Dev Patel',
       'Mentoring check-in participation dropped from 100% baseline to 25% over two weeks.',
       ARRAY['Mentoring / check-in rhythm'],
       'Gradual reduction compared with Dev''s earlier final-year mentoring cadence.',
       'Send a brief friendly message checking on project workload.', 'Reviewed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.support_requests WHERE mentor_id = target_mentor_id AND student_id = rahul_sid) THEN
    INSERT INTO public.support_requests (student_id, mentor_id, confirmation_code, category, description, preferred_method, preferred_time, share_with_mentor, status) VALUES
      (rahul_sid, target_mentor_id, 'SNK-RAHUL1', 'Academic Support', 'Need help catching up on Data Structures labs and pacing.', 'In-person Mentor Office', 'Afternoon (2 PM – 5 PM)', TRUE, 'New'),
      (aisha_sid, target_mentor_id, 'SNK-AISHA2', 'Financial Aid', 'Guidance on merit-cum-means scholarship deadline.', 'Video Call', 'Morning (9 AM – 12 PM)', TRUE, 'New'),
      (karthik_sid, target_mentor_id, 'SNK-KARTH3', 'Academic Support', 'Third-year elective selection and exam prep balance.', 'Campus Email', 'Flexible', TRUE, 'Contacted');

    INSERT INTO public.support_requests (student_id, mentor_id, confirmation_code, category, description, preferred_method, preferred_time, share_with_mentor, status)
    VALUES (nisha_sid, target_mentor_id, 'SNK-NISHA4', 'Student Welfare', 'Hostel transition & peer support inquiry.', 'In-person Mentor Office', 'Afternoon (2 PM – 5 PM)', TRUE, 'Referred')
    RETURNING id INTO v_req_id;

    INSERT INTO public.referrals (student_id, mentor_id, support_request_id, campus_office, reason, summary, consent_confirmed, acknowledged, acknowledged_at, status)
    VALUES (nisha_sid, target_mentor_id, v_req_id, 'Student Welfare', 'First-year campus hostel adjustment support', 'Student consented to warm handoff to Student Welfare advisor.', TRUE, TRUE, NOW(), 'Referred')
    RETURNING id INTO v_ref_id;

    INSERT INTO public.referrals (student_id, mentor_id, campus_office, reason, summary, consent_confirmed, acknowledged, status)
    VALUES (karthik_sid, target_mentor_id, 'Academic Support', 'Coursework pacing coaching', 'Requested structured weekly milestone review.', TRUE, FALSE, 'Follow-up Scheduled');

    INSERT INTO public.followups (student_id, mentor_id, referral_id, due_date, action_required, notes, status) VALUES
      (rahul_sid, target_mentor_id, NULL, CURRENT_DATE + 1, 'Reach out to Rahul for supportive 1-on-1 conversation', 'Prioritize warm non-judgmental check-in', 'New'),
      (karthik_sid, target_mentor_id, NULL, CURRENT_DATE + 2, 'Check after first Academic Support coaching session', 'Verify study timetable feels manageable', 'Contacted'),
      (nisha_sid, target_mentor_id, v_ref_id, CURRENT_DATE + 3, 'Confirm Student Welfare orientation visit completed', 'Office acknowledged referral', 'Follow-up Scheduled'),
      (sneha_sid, target_mentor_id, NULL, CURRENT_DATE - 1, 'Semester start mentoring check-in', 'Student doing well; no additional support needed', 'Resolved');

    INSERT INTO public.appointments (student_id, mentor_id, referral_id, scheduled_date, scheduled_time, location_or_mode, status, notes) VALUES
      (karthik_sid, target_mentor_id, NULL, CURRENT_DATE + 2, '11:30 AM', 'CS Mentoring Room 204', 'Scheduled', 'Elective & project pacing review'),
      (nisha_sid, target_mentor_id, v_ref_id, CURRENT_DATE + 3, '03:00 PM', 'Student Welfare Centre', 'Scheduled', 'Warm handoff introduction');

    INSERT INTO public.notifications (recipient_profile_id, title, message, category, link_tab, is_read) VALUES
      (v_mentor_profile_id, 'New student check-in submitted', 'Rahul Sharma checked in (Overwhelmed) and requested mentor support.', 'checkin', 'checkins', FALSE),
      (v_mentor_profile_id, 'Support request: Financial Aid', 'Aisha Khan requested Financial Aid guidance (Video Call).', 'request', 'requests', FALSE),
      (v_mentor_profile_id, 'Follow-up scheduled: Nisha Verma', 'Student Welfare referral acknowledged; follow-up due in 3 days.', 'followup', 'followups', FALSE);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.seed_student_judge_demo(target_student_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_profile_id UUID;
  v_mentor_id UUID;
  v_req_id UUID;
  v_ref_id UUID;
BEGIN
  IF NOT (target_student_id = public.my_student_id() OR public.current_user_role() = 'admin') THEN
    RAISE EXCEPTION 'Not authorized to seed student demo journey.';
  END IF;

  PERFORM public.seed_synthetic_student_history(target_student_id);

  SELECT profile_id INTO v_student_profile_id FROM public.students WHERE id = target_student_id;
  SELECT mentor_id INTO v_mentor_id
  FROM public.mentor_student_assignments
  WHERE student_id = target_student_id AND active = TRUE
  LIMIT 1;

  IF NOT EXISTS (SELECT 1 FROM public.student_checkins WHERE student_id = target_student_id AND is_demo = TRUE) THEN
    INSERT INTO public.student_checkins (student_id, mood, day_summary, challenges, public_summary, language, contact_preference, request_support, shared_with_mentor, is_demo)
    VALUES (
      target_student_id, 'Stressed', 'Challenging',
      ARRAY['Academic pressure','Time management'],
      'Demo Check-in: Balancing project deadlines and exam prep this week.',
      'English', 'Yes, please.', TRUE, TRUE, TRUE
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.support_requests WHERE student_id = target_student_id) THEN
    INSERT INTO public.support_requests (student_id, mentor_id, confirmation_code, category, description, preferred_method, preferred_time, share_with_mentor, status)
    VALUES (target_student_id, v_mentor_id, 'SNK-DEMO01', 'Academic Support', 'Demo Request: Study timetable & mentoring review.', 'In-person Mentor Office', 'Afternoon (2 PM – 5 PM)', TRUE, 'Referred')
    RETURNING id INTO v_req_id;

    IF v_mentor_id IS NOT NULL THEN
      INSERT INTO public.referrals (student_id, mentor_id, support_request_id, campus_office, reason, summary, consent_confirmed, acknowledged, acknowledged_at, status)
      VALUES (target_student_id, v_mentor_id, v_req_id, 'Academic Support', 'Weekly study planning & coursework guidance', 'Mentor coordinated Academic Support coaching.', TRUE, TRUE, NOW(), 'Referred')
      RETURNING id INTO v_ref_id;

      INSERT INTO public.followups (student_id, mentor_id, referral_id, due_date, action_required, notes, status)
      VALUES (target_student_id, v_mentor_id, v_ref_id, CURRENT_DATE + 3, 'Review first Academic Support mentoring session', 'Demo follow-up synced live', 'Follow-up Scheduled');

      INSERT INTO public.appointments (student_id, mentor_id, referral_id, scheduled_date, scheduled_time, location_or_mode, status, notes)
      VALUES (target_student_id, v_mentor_id, v_ref_id, CURRENT_DATE + 2, '04:00 PM', 'Academic Advising Room 102', 'Scheduled', '15-minute supportive mentoring conversation');
    END IF;

    INSERT INTO public.notifications (recipient_profile_id, title, message, category, link_tab, is_read)
    VALUES
      (v_student_profile_id, 'Your mentor has updated your support request', 'Academic Support referral created and appointment scheduled.', 'referral', 'support', FALSE),
      (v_student_profile_id, 'Upcoming mentoring conversation', 'Scheduled for 4:00 PM at Academic Advising Room 102.', 'appointment', 'appointments', FALSE);
  END IF;
END;
$$;
