-- ============================================================================
-- Find It Campus - Row Level Security (RLS) Policies
-- Migration: 002_rls_policies.sql
-- ============================================================================

-- 1. Enable RLS on all 10 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.found_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.handover_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- 2. Non-recursive Role Helper Functions (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role IN ('admin', 'staff') FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

-- ============================================================================
-- 3. Profiles Policies
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_admin_or_staff()
  );

DROP POLICY IF EXISTS "profiles_update_own_policy" ON public.profiles;
CREATE POLICY "profiles_update_own_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = public.get_my_role()
  );

DROP POLICY IF EXISTS "profiles_update_admin_policy" ON public.profiles;
CREATE POLICY "profiles_update_admin_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================================
-- 4. Categories & Campus Locations Policies
-- ============================================================================
DROP POLICY IF EXISTS "categories_select_all" ON public.categories;
CREATE POLICY "categories_select_all"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "categories_admin_insert" ON public.categories;
CREATE POLICY "categories_admin_insert"
  ON public.categories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "categories_admin_update" ON public.categories;
CREATE POLICY "categories_admin_update"
  ON public.categories
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "categories_admin_delete" ON public.categories;
CREATE POLICY "categories_admin_delete"
  ON public.categories
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "campus_locations_select_all" ON public.campus_locations;
CREATE POLICY "campus_locations_select_all"
  ON public.campus_locations
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "campus_locations_admin_insert" ON public.campus_locations;
CREATE POLICY "campus_locations_admin_insert"
  ON public.campus_locations
  FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "campus_locations_admin_update" ON public.campus_locations;
CREATE POLICY "campus_locations_admin_update"
  ON public.campus_locations
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "campus_locations_admin_delete" ON public.campus_locations;
CREATE POLICY "campus_locations_admin_delete"
  ON public.campus_locations
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 5. Lost Items Policies
-- ============================================================================
DROP POLICY IF EXISTS "lost_items_select_policy" ON public.lost_items;
CREATE POLICY "lost_items_select_policy"
  ON public.lost_items
  FOR SELECT
  TO authenticated
  USING (
    status IN ('Approved', 'Matched', 'Returned')
    OR user_id = auth.uid()
    OR public.is_admin_or_staff()
  );

DROP POLICY IF EXISTS "lost_items_insert_own" ON public.lost_items;
CREATE POLICY "lost_items_insert_own"
  ON public.lost_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
  );

DROP POLICY IF EXISTS "lost_items_update_own_pending" ON public.lost_items;
CREATE POLICY "lost_items_update_own_pending"
  ON public.lost_items
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND status = 'Pending'
  )
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'Pending'
  );

DROP POLICY IF EXISTS "lost_items_update_admin_staff" ON public.lost_items;
CREATE POLICY "lost_items_update_admin_staff"
  ON public.lost_items
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

DROP POLICY IF EXISTS "lost_items_delete_admin" ON public.lost_items;
CREATE POLICY "lost_items_delete_admin"
  ON public.lost_items
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 6. Found Items Policies
-- ============================================================================
DROP POLICY IF EXISTS "found_items_select_policy" ON public.found_items;
CREATE POLICY "found_items_select_policy"
  ON public.found_items
  FOR SELECT
  TO authenticated
  USING (
    status IN ('Approved', 'Matched', 'Returned')
    OR user_id = auth.uid()
    OR public.is_admin_or_staff()
  );

DROP POLICY IF EXISTS "found_items_insert_own" ON public.found_items;
CREATE POLICY "found_items_insert_own"
  ON public.found_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
  );

DROP POLICY IF EXISTS "found_items_update_own_pending" ON public.found_items;
CREATE POLICY "found_items_update_own_pending"
  ON public.found_items
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND status = 'Pending'
  )
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'Pending'
  );

DROP POLICY IF EXISTS "found_items_update_admin_staff" ON public.found_items;
CREATE POLICY "found_items_update_admin_staff"
  ON public.found_items
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

DROP POLICY IF EXISTS "found_items_delete_admin" ON public.found_items;
CREATE POLICY "found_items_delete_admin"
  ON public.found_items
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 7. Item Matches Policies
-- ============================================================================
DROP POLICY IF EXISTS "item_matches_select_policy" ON public.item_matches;
CREATE POLICY "item_matches_select_policy"
  ON public.item_matches
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_or_staff()
    OR EXISTS (
      SELECT 1 FROM public.lost_items li
      WHERE li.id = lost_item_id AND li.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.found_items fi
      WHERE fi.id = found_item_id AND fi.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "item_matches_admin_staff_insert" ON public.item_matches;
CREATE POLICY "item_matches_admin_staff_insert"
  ON public.item_matches
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_or_staff());

DROP POLICY IF EXISTS "item_matches_admin_staff_update" ON public.item_matches;
CREATE POLICY "item_matches_admin_staff_update"
  ON public.item_matches
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

DROP POLICY IF EXISTS "item_matches_admin_delete" ON public.item_matches;
CREATE POLICY "item_matches_admin_delete"
  ON public.item_matches
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 8. Item Claims Policies
-- ============================================================================
DROP POLICY IF EXISTS "item_claims_select_policy" ON public.item_claims;
CREATE POLICY "item_claims_select_policy"
  ON public.item_claims
  FOR SELECT
  TO authenticated
  USING (
    claimant_id = auth.uid()
    OR public.is_admin_or_staff()
  );

DROP POLICY IF EXISTS "item_claims_insert_own" ON public.item_claims;
CREATE POLICY "item_claims_insert_own"
  ON public.item_claims
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = claimant_id
    AND NOT EXISTS (
      SELECT 1 FROM public.item_claims existing
      WHERE existing.found_item_id = item_claims.found_item_id
        AND existing.claimant_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "item_claims_update_admin" ON public.item_claims;
CREATE POLICY "item_claims_update_admin"
  ON public.item_claims
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "item_claims_update_staff_complete" ON public.item_claims;
CREATE POLICY "item_claims_update_staff_complete"
  ON public.item_claims
  FOR UPDATE
  TO authenticated
  USING (
    public.get_my_role() = 'staff'
    AND status = 'Approved'
  )
  WITH CHECK (
    public.get_my_role() = 'staff'
    AND status = 'Completed'
  );

DROP POLICY IF EXISTS "item_claims_delete_admin" ON public.item_claims;
CREATE POLICY "item_claims_delete_admin"
  ON public.item_claims
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 9. Handover Records Policies
-- ============================================================================
DROP POLICY IF EXISTS "handover_records_select_policy" ON public.handover_records;
CREATE POLICY "handover_records_select_policy"
  ON public.handover_records
  FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    OR public.is_admin_or_staff()
  );

DROP POLICY IF EXISTS "handover_records_insert_staff_admin" ON public.handover_records;
CREATE POLICY "handover_records_insert_staff_admin"
  ON public.handover_records
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_or_staff());

DROP POLICY IF EXISTS "handover_records_update_admin" ON public.handover_records;
CREATE POLICY "handover_records_update_admin"
  ON public.handover_records
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================================
-- 10. Notifications Policies
-- ============================================================================
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'admin'
  );

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_insert_policy" ON public.notifications;
CREATE POLICY "notifications_insert_policy"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin_or_staff()
    OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own"
  ON public.notifications
  FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'admin'
  );

-- ============================================================================
-- 11. Activity Logs Policies
-- ============================================================================
DROP POLICY IF EXISTS "activity_logs_select_admin" ON public.activity_logs;
CREATE POLICY "activity_logs_select_admin"
  ON public.activity_logs
  FOR SELECT
  TO authenticated
  USING (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "activity_logs_insert_authenticated" ON public.activity_logs;
CREATE POLICY "activity_logs_insert_authenticated"
  ON public.activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    OR actor_id IS NULL
  );
