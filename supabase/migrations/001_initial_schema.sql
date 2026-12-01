-- ============================================================================
-- Find It Campus - Phase 1 Initial Database Schema
-- Migration: 001_initial_schema.sql
-- ============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Shared Trigger Function: Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- 3. Sequences for Human-Readable Report & Claim Codes
CREATE SEQUENCE IF NOT EXISTS public.lost_item_report_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.found_item_report_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.item_claim_code_seq START WITH 1 INCREMENT BY 1;

-- Trigger Functions for Auto-Generated Codes
CREATE OR REPLACE FUNCTION public.generate_lost_report_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.report_code IS NULL OR btrim(NEW.report_code) = '' THEN
    NEW.report_code := 'FIC-LOST-' || lpad(nextval('public.lost_item_report_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_found_report_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.report_code IS NULL OR btrim(NEW.report_code) = '' THEN
    NEW.report_code := 'FIC-FOUND-' || lpad(nextval('public.found_item_report_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_claim_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.claim_code IS NULL OR btrim(NEW.claim_code) = '' THEN
    NEW.claim_code := 'FIC-CLAIM-' || lpad(nextval('public.item_claim_code_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 4. Tables
-- ============================================================================

-- 4.1 Profiles (linked 1:1 to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  student_id TEXT UNIQUE,
  department TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'staff', 'admin')),
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_student_id ON public.profiles(student_id);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4.2 Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  icon TEXT,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_categories_is_active ON public.categories(is_active);

-- 4.3 Campus Locations
CREATE TABLE IF NOT EXISTS public.campus_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  building_code TEXT,
  zone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_campus_locations_is_active ON public.campus_locations(is_active);
CREATE INDEX IF NOT EXISTS idx_campus_locations_zone ON public.campus_locations(zone);

-- 4.4 Lost Items
CREATE TABLE IF NOT EXISTS public.lost_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  item_color TEXT NOT NULL,
  last_seen_date DATE NOT NULL,
  location_id UUID REFERENCES public.campus_locations(id) ON DELETE SET NULL,
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  identifying_details TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN ('Pending', 'Under Review', 'Approved', 'Matched', 'Claimed', 'Rejected', 'Returned', 'Closed')
  ),
  is_suspicious BOOLEAN NOT NULL DEFAULT false,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_lost_items_user_id ON public.lost_items(user_id);
CREATE INDEX IF NOT EXISTS idx_lost_items_category_id ON public.lost_items(category_id);
CREATE INDEX IF NOT EXISTS idx_lost_items_location_id ON public.lost_items(location_id);
CREATE INDEX IF NOT EXISTS idx_lost_items_status ON public.lost_items(status);
CREATE INDEX IF NOT EXISTS idx_lost_items_last_seen_date ON public.lost_items(last_seen_date DESC);
CREATE INDEX IF NOT EXISTS idx_lost_items_created_at ON public.lost_items(created_at DESC);

DROP TRIGGER IF EXISTS trg_lost_items_report_code ON public.lost_items;
CREATE TRIGGER trg_lost_items_report_code
  BEFORE INSERT ON public.lost_items
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_lost_report_code();

DROP TRIGGER IF EXISTS trg_lost_items_updated_at ON public.lost_items;
CREATE TRIGGER trg_lost_items_updated_at
  BEFORE UPDATE ON public.lost_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4.5 Found Items
CREATE TABLE IF NOT EXISTS public.found_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  item_color TEXT,
  found_date DATE NOT NULL,
  location_id UUID REFERENCES public.campus_locations(id) ON DELETE SET NULL,
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  storage_location TEXT,
  finder_details TEXT,
  hidden_identifying_details TEXT,
  is_verified_physical BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN ('Pending', 'Under Review', 'Approved', 'Matched', 'Claimed', 'Rejected', 'Returned', 'Closed')
  ),
  is_suspicious BOOLEAN NOT NULL DEFAULT false,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_found_items_user_id ON public.found_items(user_id);
CREATE INDEX IF NOT EXISTS idx_found_items_assigned_staff_id ON public.found_items(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_found_items_category_id ON public.found_items(category_id);
CREATE INDEX IF NOT EXISTS idx_found_items_location_id ON public.found_items(location_id);
CREATE INDEX IF NOT EXISTS idx_found_items_status ON public.found_items(status);
CREATE INDEX IF NOT EXISTS idx_found_items_found_date ON public.found_items(found_date DESC);
CREATE INDEX IF NOT EXISTS idx_found_items_created_at ON public.found_items(created_at DESC);

DROP TRIGGER IF EXISTS trg_found_items_report_code ON public.found_items;
CREATE TRIGGER trg_found_items_report_code
  BEFORE INSERT ON public.found_items
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_found_report_code();

DROP TRIGGER IF EXISTS trg_found_items_updated_at ON public.found_items;
CREATE TRIGGER trg_found_items_updated_at
  BEFORE UPDATE ON public.found_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4.6 Item Matches
CREATE TABLE IF NOT EXISTS public.item_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lost_item_id UUID NOT NULL REFERENCES public.lost_items(id) ON DELETE CASCADE,
  found_item_id UUID NOT NULL REFERENCES public.found_items(id) ON DELETE CASCADE,
  match_score INTEGER NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
  matching_characteristics JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_dismissed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (lost_item_id, found_item_id)
);

CREATE INDEX IF NOT EXISTS idx_item_matches_lost_item_id ON public.item_matches(lost_item_id);
CREATE INDEX IF NOT EXISTS idx_item_matches_found_item_id ON public.item_matches(found_item_id);
CREATE INDEX IF NOT EXISTS idx_item_matches_score ON public.item_matches(match_score DESC);

-- 4.7 Item Claims
CREATE TABLE IF NOT EXISTS public.item_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_code TEXT UNIQUE NOT NULL,
  found_item_id UUID NOT NULL REFERENCES public.found_items(id) ON DELETE CASCADE,
  lost_item_id UUID REFERENCES public.lost_items(id) ON DELETE SET NULL,
  claimant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  identifying_proof TEXT NOT NULL,
  supporting_photo_urls TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN ('Pending', 'Under Review', 'Approved', 'Rejected', 'Completed')
  ),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (found_item_id, claimant_id)
);

CREATE INDEX IF NOT EXISTS idx_item_claims_found_item_id ON public.item_claims(found_item_id);
CREATE INDEX IF NOT EXISTS idx_item_claims_lost_item_id ON public.item_claims(lost_item_id);
CREATE INDEX IF NOT EXISTS idx_item_claims_claimant_id ON public.item_claims(claimant_id);
CREATE INDEX IF NOT EXISTS idx_item_claims_status ON public.item_claims(status);
CREATE INDEX IF NOT EXISTS idx_item_claims_created_at ON public.item_claims(created_at DESC);

DROP TRIGGER IF EXISTS trg_item_claims_code ON public.item_claims;
CREATE TRIGGER trg_item_claims_code
  BEFORE INSERT ON public.item_claims
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_claim_code();

DROP TRIGGER IF EXISTS trg_item_claims_updated_at ON public.item_claims;
CREATE TRIGGER trg_item_claims_updated_at
  BEFORE UPDATE ON public.item_claims
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4.8 Handover Records
CREATE TABLE IF NOT EXISTS public.handover_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID UNIQUE NOT NULL REFERENCES public.item_claims(id) ON DELETE CASCADE,
  found_item_id UUID NOT NULL REFERENCES public.found_items(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  staff_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  student_id_verified BOOLEAN NOT NULL DEFAULT false,
  verification_method TEXT NOT NULL,
  handover_notes TEXT,
  handed_over_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_handover_records_claim_id ON public.handover_records(claim_id);
CREATE INDEX IF NOT EXISTS idx_handover_records_found_item_id ON public.handover_records(found_item_id);
CREATE INDEX IF NOT EXISTS idx_handover_records_student_id ON public.handover_records(student_id);
CREATE INDEX IF NOT EXISTS idx_handover_records_staff_id ON public.handover_records(staff_id);

-- 4.9 Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'match', 'claim', 'status', 'system')),
  related_entity_type TEXT,
  related_entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- 4.10 Activity Logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_actor_id ON public.activity_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON public.activity_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);

-- ============================================================================
-- 5. Auth User Provisioning Trigger
-- ============================================================================
-- Always defaults role to 'student' to prevent client-side privilege escalation.
-- Admin/Staff roles must be assigned by an admin or service_role after creation.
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
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 6. Public View for Found Items (Omits hidden_identifying_details & finder_details)
-- ============================================================================
-- Uses security_invoker = true so RLS policies on public.found_items apply.
CREATE OR REPLACE VIEW public.public_found_items
WITH (security_invoker = true) AS
SELECT
  id,
  report_code,
  user_id,
  assigned_staff_id,
  item_name,
  category_id,
  description,
  item_color,
  found_date,
  location_id,
  photo_urls,
  storage_location,
  is_verified_physical,
  status,
  is_suspicious,
  created_at,
  updated_at
FROM public.found_items;

GRANT SELECT ON public.public_found_items TO authenticated, anon;
