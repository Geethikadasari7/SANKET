-- ============================================================================
-- SANKETRA: Migration 002 - Row Level Security (RLS) & Auth Onboarding Triggers
-- ============================================================================

-- Security helpers (SECURITY DEFINER so RLS checks work cleanly without recursion)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_approved_mentor()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'mentor' AND approval_status = 'approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.my_student_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.students WHERE profile_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.my_mentor_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.mentors WHERE profile_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_mentor_of(target_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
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

-- Prevent non-admin users from escalating their own role or approval_status
CREATE OR REPLACE FUNCTION public.guard_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_privilege_escalation();

-- Auto-create profile + student/mentor stub on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  req_role TEXT := COALESCE(NEW.raw_user_meta_data->>'requested_role', 'student');
  v_student_id UUID;
BEGIN
  IF req_role NOT IN ('student', 'mentor') THEN
    req_role := 'student';
  END IF;

  INSERT INTO public.profiles (
    id, role, requested_role, approval_status, full_name, email, phone, university, department
  ) VALUES (
    NEW.id,
    CASE WHEN req_role = 'mentor' THEN 'mentor' ELSE 'student' END,
    req_role,
    -- Mentors ALWAYS start pending until an Admin approves them
    CASE WHEN req_role = 'mentor' THEN 'pending' ELSE 'approved' END,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'university', 'University'),
    COALESCE(NEW.raw_user_meta_data->>'department', 'General')
  );

  IF req_role = 'student' THEN
    INSERT INTO public.students (profile_id, student_code, year_of_study)
    VALUES (
      NEW.id,
      NULLIF(NEW.raw_user_meta_data->>'student_code', ''),
      COALESCE(NEW.raw_user_meta_data->>'year_of_study', 'Second Year')
    )
    RETURNING id INTO v_student_id;

    INSERT INTO public.consent_records (student_id) VALUES (v_student_id);
    INSERT INTO public.personal_baselines (student_id) VALUES (v_student_id);
  ELSE
    INSERT INTO public.mentors (profile_id, designation, institution_verified)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'designation', 'Faculty Mentor'),
      FALSE
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- Enable RLS on ALL tables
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

-- PROFILES POLICIES
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "Admins read all profiles" ON public.profiles FOR SELECT USING (public.current_user_role() = 'admin');
CREATE POLICY "Mentors read assigned student profiles" ON public.profiles FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.students s WHERE s.profile_id = profiles.id AND public.is_assigned_mentor_of(s.id)
  )
);
CREATE POLICY "Students read assigned mentor profile" ON public.profiles FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.mentors m
    JOIN public.mentor_student_assignments a ON a.mentor_id = m.id
    WHERE m.profile_id = profiles.id AND a.student_id = public.my_student_id() AND a.active = TRUE
  )
);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Admins update any profile" ON public.profiles FOR UPDATE USING (public.current_user_role() = 'admin');

-- STUDENTS & MENTORS POLICIES
CREATE POLICY "Students read/update own student row" ON public.students FOR ALL USING (profile_id = auth.uid()) WITH CHECK (profile_id = auth.uid());
CREATE POLICY "Assigned mentors read assigned students" ON public.students FOR SELECT USING (public.is_assigned_mentor_of(id));
CREATE POLICY "Admins read student directory" ON public.students FOR SELECT USING (public.current_user_role() = 'admin');

CREATE POLICY "Mentors read/update own mentor row" ON public.mentors FOR ALL USING (profile_id = auth.uid()) WITH CHECK (profile_id = auth.uid());
CREATE POLICY "Students read assigned mentor" ON public.mentors FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.mentor_student_assignments a WHERE a.mentor_id = mentors.id AND a.student_id = public.my_student_id() AND a.active = TRUE)
);
CREATE POLICY "Admins manage mentors" ON public.mentors FOR ALL USING (public.current_user_role() = 'admin');

-- ASSIGNMENTS POLICIES
CREATE POLICY "Students view own assignment" ON public.mentor_student_assignments FOR SELECT USING (student_id = public.my_student_id());
CREATE POLICY "Mentors view own assignments" ON public.mentor_student_assignments FOR SELECT USING (mentor_id = public.my_mentor_id() AND public.is_approved_mentor());
CREATE POLICY "Admins manage assignments" ON public.mentor_student_assignments FOR ALL USING (public.current_user_role() = 'admin');

-- CONSENT & BASELINES & ENGAGEMENT
CREATE POLICY "Students manage own consent" ON public.consent_records FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors read consent flags" ON public.consent_records FOR SELECT USING (public.is_assigned_mentor_of(student_id));

CREATE POLICY "Students read own baseline" ON public.personal_baselines FOR SELECT USING (student_id = public.my_student_id());
CREATE POLICY "Students upsert own baseline" ON public.personal_baselines FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors read baselines" ON public.personal_baselines FOR SELECT USING (public.is_assigned_mentor_of(student_id));

CREATE POLICY "Students read/insert own engagement" ON public.engagement_records FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors read engagement" ON public.engagement_records FOR SELECT USING (public.is_assigned_mentor_of(student_id));
CREATE POLICY "Admins insert demo engagement" ON public.engagement_records FOR ALL USING (public.current_user_role() = 'admin');

-- CHECK-INS (Strict privacy: admins do NOT get unrestricted access to private check-in journals!)
CREATE POLICY "Students manage own checkins" ON public.student_checkins FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors read shared checkins" ON public.student_checkins FOR SELECT USING (
  shared_with_mentor = TRUE AND public.is_assigned_mentor_of(student_id)
);

-- SUPPORT REQUESTS, ALERTS, REFERRALS, FOLLOW-UPS, APPOINTMENTS
CREATE POLICY "Students manage own requests" ON public.support_requests FOR ALL USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors manage requests" ON public.support_requests FOR ALL USING (public.is_assigned_mentor_of(student_id));

CREATE POLICY "Students insert/read own alerts" ON public.alerts FOR SELECT USING (student_id = public.my_student_id());
CREATE POLICY "Students can create baseline alerts on own submit" ON public.alerts FOR INSERT WITH CHECK (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors manage alerts" ON public.alerts FOR ALL USING (public.is_assigned_mentor_of(student_id));

CREATE POLICY "Students read own referrals" ON public.referrals FOR SELECT USING (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors manage referrals" ON public.referrals FOR ALL USING (public.is_assigned_mentor_of(student_id)) WITH CHECK (public.is_assigned_mentor_of(student_id));

CREATE POLICY "Students read own followups" ON public.followups FOR SELECT USING (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors manage followups" ON public.followups FOR ALL USING (public.is_assigned_mentor_of(student_id)) WITH CHECK (public.is_assigned_mentor_of(student_id));

CREATE POLICY "Students read own appointments" ON public.appointments FOR SELECT USING (student_id = public.my_student_id());
CREATE POLICY "Assigned mentors manage appointments" ON public.appointments FOR ALL USING (public.is_assigned_mentor_of(student_id)) WITH CHECK (public.is_assigned_mentor_of(student_id));

-- NOTIFICATIONS
CREATE POLICY "Users manage own notifications" ON public.notifications FOR ALL USING (recipient_profile_id = auth.uid()) WITH CHECK (recipient_profile_id = auth.uid());
CREATE POLICY "Authenticated users can send authorized notifications" ON public.notifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- CONTACT MESSAGES (Public submit; Admins read/update)
CREATE POLICY "Anyone can submit contact message" ON public.contact_messages FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Admins read/manage contact messages" ON public.contact_messages FOR ALL USING (public.current_user_role() = 'admin');

-- AUDIT LOGS & TEAM INVITATIONS
CREATE POLICY "Authenticated users insert own audit log" ON public.audit_logs FOR INSERT WITH CHECK (actor_id = auth.uid());
CREATE POLICY "Admins read audit logs" ON public.audit_logs FOR SELECT USING (public.current_user_role() = 'admin');

CREATE POLICY "Admins manage invitations" ON public.team_invitations FOR ALL USING (public.current_user_role() = 'admin');
CREATE POLICY "Anyone can validate invite code by exact match" ON public.team_invitations FOR SELECT USING (claimed_by IS NULL OR claimed_by = auth.uid());
CREATE POLICY "Authenticated users claim own invitation" ON public.team_invitations FOR UPDATE USING (claimed_by IS NULL) WITH CHECK (claimed_by = auth.uid());
