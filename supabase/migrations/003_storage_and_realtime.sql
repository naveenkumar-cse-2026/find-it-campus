-- ============================================================================
-- Find It Campus - Storage Bucket & Realtime Publication
-- Migration: 003_storage_and_realtime.sql
-- ============================================================================

-- 1. Create 'item-photos' Storage Bucket (Public read, 5MB limit, Images only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-photos',
  'item-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage RLS Policies for 'item-photos'
DROP POLICY IF EXISTS "item_photos_public_read" ON storage.objects;
CREATE POLICY "item_photos_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'item-photos');

DROP POLICY IF EXISTS "item_photos_authenticated_upload" ON storage.objects;
CREATE POLICY "item_photos_authenticated_upload"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'item-photos');

DROP POLICY IF EXISTS "item_photos_owner_or_admin_update" ON storage.objects;
CREATE POLICY "item_photos_owner_or_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'item-photos'
    AND (owner = auth.uid() OR public.get_my_role() = 'admin')
  )
  WITH CHECK (
    bucket_id = 'item-photos'
    AND (owner = auth.uid() OR public.get_my_role() = 'admin')
  );

DROP POLICY IF EXISTS "item_photos_owner_or_admin_delete" ON storage.objects;
CREATE POLICY "item_photos_owner_or_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'item-photos'
    AND (owner = auth.uid() OR public.get_my_role() = 'admin')
  );

-- 3. Add Core Tables to Supabase Realtime Publication
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'notifications',
    'lost_items',
    'found_items',
    'item_claims',
    'handover_records'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    EXCEPTION
      WHEN duplicate_object THEN
        NULL;
    END;
  END LOOP;
END;
$$;
