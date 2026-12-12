-- ============================================================================
-- SANKETRA: Migration 004 - Full 8-Student Judge Prototype Showcase RPCs
-- Populates realistic fictional demo students, baseline records, check-ins,
-- explainable alerts, support requests, referrals, follow-ups, appointments,
-- and notifications inside real PostgreSQL tables (marked is_demo = TRUE).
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
  v_stu RECORD;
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

  -- 1. Ensure 8 fictional demo students exist and are assigned to target_mentor_id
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

  -- 2. Personal engagement baselines (Rahul declines vs own baseline; others stable/minor)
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

  -- 3. Consented Student Check-ins (Silent Signal)
  IF NOT EXISTS (SELECT 1 FROM public.student_checkins WHERE student_id = rahul_sid AND is_demo = TRUE) THEN
    INSERT INTO public.student_checkins (student_id, mood, day_summary, challenges, public_summary, language, contact_preference, request_support, shared_with_mentor, is_demo) VALUES
      (rahul_sid, 'Overwhelmed', 'Heavy', ARRAY['Academic pressure','Time management'], 'Falling behind on second-year CS lab submissions and feeling overwhelmed.', 'English', 'Yes, please.', TRUE, TRUE, TRUE),
      (aisha_sid, 'Stressed', 'Challenging', ARRAY['Financial concerns'], 'Need guidance on semester fee extension and scholarship paperwork.', 'English', 'Yes, please.', TRUE, TRUE, TRUE),
      (meera_sid, 'Okay', 'Steady', ARRAY['Time management'], 'Adjusting to first-year schedule; managing coursework steadily.', 'English', 'Not right now.', FALSE, TRUE, TRUE),
      (arjun_sid, 'Good', 'Smooth', ARRAY[]::TEXT[], 'All mechanical workshop labs on track this week.', 'English', 'Not right now.', FALSE, TRUE, TRUE),
      (sneha_sid, 'Great', 'Smooth', ARRAY[]::TEXT[], 'Group survey project going well!', 'English', 'Not right now.', FALSE, TRUE, TRUE);
  END IF;

  -- 4. Explainable Live Alerts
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

  -- 5. Direct Support Requests
  IF NOT EXISTS (SELECT 1 FROM public.support_requests WHERE mentor_id = target_mentor_id AND student_id = rahul_sid) THEN
    INSERT INTO public.support_requests (student_id, mentor_id, confirmation_code, category, description, preferred_method, preferred_time, share_with_mentor, status) VALUES
      (rahul_sid, target_mentor_id, 'SNK-RAHUL1', 'Academic Support', 'Need help catching up on Data Structures labs and pacing.', 'In-person Mentor Office', 'Afternoon (2 PM – 5 PM)', TRUE, 'New'),
      (aisha_sid, target_mentor_id, 'SNK-AISHA2', 'Financial Aid', 'Guidance on merit-cum-means scholarship deadline.', 'Video Call', 'Morning (9 AM – 12 PM)', TRUE, 'New'),
      (karthik_sid, target_mentor_id, 'SNK-KARTH3', 'Academic Support', 'Third-year elective selection and exam prep balance.', 'Campus Email', 'Flexible', TRUE, 'Contacted');

    INSERT INTO public.support_requests (student_id, mentor_id, confirmation_code, category, description, preferred_method, preferred_time, share_with_mentor, status)
    VALUES (nisha_sid, target_mentor_id, 'SNK-NISHA4', 'Student Welfare', 'Hostel transition & peer support inquiry.', 'In-person Mentor Office', 'Afternoon (2 PM – 5 PM)', TRUE, 'Referred')
    RETURNING id INTO v_req_id;

    -- 6. Referrals
    INSERT INTO public.referrals (student_id, mentor_id, support_request_id, campus_office, reason, summary, consent_confirmed, acknowledged, acknowledged_at, status)
    VALUES (nisha_sid, target_mentor_id, v_req_id, 'Student Welfare', 'First-year campus hostel adjustment support', 'Student consented to warm handoff to Student Welfare advisor.', TRUE, TRUE, NOW(), 'Referred')
    RETURNING id INTO v_ref_id;

    INSERT INTO public.referrals (student_id, mentor_id, campus_office, reason, summary, consent_confirmed, acknowledged, status)
    VALUES (karthik_sid, target_mentor_id, 'Academic Support', 'Coursework pacing coaching', 'Requested structured weekly milestone review.', TRUE, FALSE, 'Follow-up Scheduled');

    -- 7. Follow-ups across multiple workflow states
    INSERT INTO public.followups (student_id, mentor_id, referral_id, due_date, action_required, notes, status) VALUES
      (rahul_sid, target_mentor_id, NULL, CURRENT_DATE + 1, 'Reach out to Rahul for supportive 1-on-1 conversation', 'Prioritize warm non-judgmental check-in', 'New'),
      (karthik_sid, target_mentor_id, NULL, CURRENT_DATE + 2, 'Check after first Academic Support coaching session', 'Verify study timetable feels manageable', 'Contacted'),
      (nisha_sid, target_mentor_id, v_ref_id, CURRENT_DATE + 3, 'Confirm Student Welfare orientation visit completed', 'Office acknowledged referral', 'Follow-up Scheduled'),
      (sneha_sid, target_mentor_id, NULL, CURRENT_DATE - 1, 'Semester start mentoring check-in', 'Student doing well; no additional support needed', 'Resolved');

    -- 8. Scheduled Appointments
    INSERT INTO public.appointments (student_id, mentor_id, referral_id, scheduled_date, scheduled_time, location_or_mode, status, notes) VALUES
      (karthik_sid, target_mentor_id, NULL, CURRENT_DATE + 2, '11:30 AM', 'CS Mentoring Room 204', 'Scheduled', 'Elective & project pacing review'),
      (nisha_sid, target_mentor_id, v_ref_id, CURRENT_DATE + 3, '03:00 PM', 'Student Welfare Centre', 'Scheduled', 'Warm handoff introduction');

    -- 9. Live Notifications for Mentor
    INSERT INTO public.notifications (recipient_profile_id, title, message, category, link_tab, is_read) VALUES
      (v_mentor_profile_id, 'New student check-in submitted', 'Rahul Sharma checked in (Overwhelmed) and requested mentor support.', 'checkin', 'checkins', FALSE),
      (v_mentor_profile_id, 'Support request: Financial Aid', 'Aisha Khan requested Financial Aid guidance (Video Call).', 'request', 'requests', FALSE),
      (v_mentor_profile_id, 'Follow-up scheduled: Nisha Verma', 'Student Welfare referral acknowledged; follow-up due in 3 days.', 'followup', 'followups', FALSE);
  END IF;
END;
$$;

-- Optional Student-Side Full Journey Showcase RPC (so logged-in Student can preview all tabs live)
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
