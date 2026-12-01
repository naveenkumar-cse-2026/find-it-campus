-- ============================================================================
-- Find It Campus - Registration Check RPC & Trigger Hardening
-- Migration: 005_registration_rpc_and_trigger_fix.sql
-- ============================================================================

-- 1. Safe boolean-only RPC to check if a Student ID is available before signUp
--    (Exposes zero PII to anon/authenticated callers)
CREATE OR REPLACE FUNCTION public.check_student_id_available(p_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT;
BEGIN
  v_clean := NULLIF(btrim(p_student_id), '');
  IF v_clean IS NULL THEN
    RETURN true;
  END IF;

  RETURN NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE lower(btrim(student_id)) = lower(v_clean)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_student_id_available(TEXT) TO anon, authenticated;

-- 2. Harden handle_new_user() trigger so metadata trims cleanly and avoids duplicate profile errors
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_student_id TEXT;
  v_department TEXT;
  v_phone TEXT;
  v_avatar_url TEXT;
BEGIN
  v_full_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1),
    'Campus User'
  );
  v_student_id := NULLIF(btrim(NEW.raw_user_meta_data ->> 'student_id'), '');
  v_department := NULLIF(btrim(NEW.raw_user_meta_data ->> 'department'), '');
  v_phone := NULLIF(btrim(NEW.raw_user_meta_data ->> 'phone'), '');
  v_avatar_url := NULLIF(btrim(NEW.raw_user_meta_data ->> 'avatar_url'), '');

  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    student_id,
    department,
    phone,
    role,
    avatar_url
  )
  VALUES (
    NEW.id,
    v_full_name,
    COALESCE(NEW.email, ''),
    v_student_id,
    v_department,
    v_phone,
    'student',
    v_avatar_url
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.profiles.full_name),
    student_id = COALESCE(EXCLUDED.student_id, public.profiles.student_id),
    department = COALESCE(EXCLUDED.department, public.profiles.department),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone);

  RETURN NEW;
END;
$$;
