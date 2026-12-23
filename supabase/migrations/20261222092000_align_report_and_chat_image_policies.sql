-- Align report and chat-image RLS policies between repo migrations and production.
--
-- 1. Drop the inert INSERT policy "Users can create own reports" on
--    public.user_reports. authenticated has no INSERT grant on user_reports
--    (report creation goes through public.submit_user_report).
-- 2. Codify the owner-based DELETE policy "Users can delete own chat images"
--    on storage.objects for the chat-images bucket to match production.

BEGIN;

DROP POLICY IF EXISTS "Users can create own reports" ON public.user_reports;

DROP POLICY IF EXISTS "Users can delete own chat images" ON storage.objects;
CREATE POLICY "Users can delete own chat images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'chat-images'
    AND owner = (SELECT auth.uid())
  );

COMMIT;
