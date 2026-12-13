-- ============================================================================
-- SANKETRA: Migration 003 - Synthetic Demonstration Seed RPC (Optional)
-- Note: Only seeds clearly labelled synthetic engagement rows for an existing
-- authenticated student profile so Personal Baseline Intelligence can be shown.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.seed_synthetic_student_history(target_student_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Security guard: only the student themselves or an admin may invoke
  IF NOT (
    target_student_id = public.my_student_id()
    OR public.current_user_role() = 'admin'
  ) THEN
    RAISE EXCEPTION 'Not authorized to seed demonstration records for this student.';
  END IF;

  -- Skip if records already exist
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
