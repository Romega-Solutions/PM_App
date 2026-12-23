-- Retention schedule for public.signup_signals (90-day age rule + 7-day orphan cleanup).
--
-- Two clean-ups, both weekly:
--   1. Age: delete any signup_signals row older than 90 days (new function below).
--   2. Orphans: delete rows whose auth user was never created (blocked/failed
--      sign-up) or has been deleted, after 7 days (existing
--      public.purge_orphan_signup_signals from 20261121140000).
--
-- Scheduling uses pg_cron, which Supabase offers on every plan. This repo did
-- not use pg_cron before, so the migration enables it only when the server
-- offers it, and skips scheduling with a NOTICE otherwise (the functions still
-- exist and can be run by hand or from another scheduler).
-- Jobs are (re)created by name, so re-running this migration is safe.

CREATE OR REPLACE FUNCTION public.purge_old_signup_signals(p_max_age INTERVAL DEFAULT INTERVAL '90 days')
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  -- Never allow a caller to shrink retention below 30 days by mistake.
  DELETE FROM public.signup_signals s
  WHERE s.created_at < now() - greatest(coalesce(p_max_age, INTERVAL '90 days'), INTERVAL '30 days');

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

COMMENT ON FUNCTION public.purge_old_signup_signals(INTERVAL) IS
  'Delete signup_signals rows older than the retention period (default 90 days, minimum 30). Run weekly by pg_cron job signup-signals-purge-old.';

REVOKE ALL ON FUNCTION public.purge_old_signup_signals(INTERVAL) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_old_signup_signals(INTERVAL) TO service_role;

-- Re-assert the orphan clean-up grants from 20261121140000 (unchanged behavior).
REVOKE ALL ON FUNCTION public.purge_orphan_signup_signals(INTERVAL) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_orphan_signup_signals(INTERVAL) TO service_role;

-- Weekly schedule: Sundays 18:00 UTC = Mondays 02:00 Asia/Manila (quiet hours).
DO $$
DECLARE
  v_job TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    RAISE NOTICE 'pg_cron is not available on this server; signup_signals clean-up is NOT scheduled. Run public.purge_old_signup_signals() and public.purge_orphan_signup_signals() weekly by hand.';
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    BEGIN
      CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
    EXCEPTION
      WHEN insufficient_privilege OR feature_not_supported OR undefined_file THEN
        RAISE NOTICE 'pg_cron could not be enabled automatically (%); enable pg_cron in the database dashboard or run purge_old_signup_signals() and purge_orphan_signup_signals() weekly by hand.', SQLERRM;
        RETURN;
    END;
  END IF;

  IF to_regclass('cron.job') IS NULL THEN
    RAISE NOTICE 'cron.job is not available; signup_signals clean-up is NOT scheduled.';
    RETURN;
  END IF;

  FOREACH v_job IN ARRAY ARRAY['signup-signals-purge-old', 'signup-signals-purge-orphans'] LOOP
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = v_job) THEN
      PERFORM cron.unschedule(v_job);
    END IF;
  END LOOP;

  PERFORM cron.schedule(
    'signup-signals-purge-old',
    '0 18 * * 0',
    $job$SELECT public.purge_old_signup_signals(INTERVAL '90 days')$job$
  );

  PERFORM cron.schedule(
    'signup-signals-purge-orphans',
    '5 18 * * 0',
    $job$SELECT public.purge_orphan_signup_signals(INTERVAL '7 days')$job$
  );
END;
$$;
