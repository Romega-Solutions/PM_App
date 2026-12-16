-- Ticket #48 LOCAL ONLY proof for signup_signals retention (90-day age rule +
-- 7-day deleted/never-created account rule) and the weekly pg_cron jobs.
-- Run against a local `supabase start` database. Everything is rolled back.
--   psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/08_signup_signal_retention_proof.sql

BEGIN;

DO $$
DECLARE
  v_fn TEXT;
BEGIN
  -- 1. Grants and definer settings for both clean-up functions.
  FOREACH v_fn IN ARRAY ARRAY['public.purge_old_signup_signals(interval)', 'public.purge_orphan_signup_signals(interval)'] LOOP
    IF has_function_privilege('anon', v_fn, 'EXECUTE') OR has_function_privilege('authenticated', v_fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'FAIL: clients can execute %', v_fn;
    END IF;
    IF NOT has_function_privilege('service_role', v_fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'FAIL: service_role cannot execute %', v_fn;
    END IF;
  END LOOP;

  IF EXISTS (
    SELECT 1 FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.proname IN ('purge_old_signup_signals', 'purge_orphan_signup_signals')
      AND (NOT p.prosecdef OR NOT coalesce(p.proconfig, '{}'::TEXT[]) @> ARRAY['search_path=""'])
  ) THEN
    RAISE EXCEPTION 'FAIL: clean-up functions must be SECURITY DEFINER with search_path=""';
  END IF;

  RAISE NOTICE 'PASS: clean-up grants and search_path';
END;
$$;

-- 2. Fixtures: two real auth users, plus signal rows of different ages.
INSERT INTO auth.users (id, instance_id, aud, role, email, created_at, updated_at)
VALUES
  ('a1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'retention-91@example.test', now(), now()),
  ('a2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'retention-89@example.test', now(), now()),
  ('a5555555-5555-5555-5555-555555555555', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'retention-live-8d@example.test', now(), now());

INSERT INTO public.signup_signals (user_id, provider, lookup_status, soft_flag, created_at)
VALUES
  ('a1111111-1111-1111-1111-111111111111', 'ipqs', 'ok', 'none', now() - INTERVAL '91 days'),  -- live user, 91 d  -> age rule deletes
  ('a2222222-2222-2222-2222-222222222222', 'ipqs', 'ok', 'none', now() - INTERVAL '89 days'),  -- live user, 89 d  -> kept
  ('a3333333-3333-3333-3333-333333333333', 'ipqs', 'ok', 'none', now() - INTERVAL '8 days'),   -- no user, 8 d    -> orphan rule deletes
  ('a4444444-4444-4444-4444-444444444444', 'ipqs', 'ok', 'none', now() - INTERVAL '6 days'),   -- no user, 6 d    -> kept (grace)
  ('a5555555-5555-5555-5555-555555555555', 'ipqs', 'ok', 'none', now() - INTERVAL '8 days');   -- live user, 8 d  -> kept

DO $$
DECLARE
  v_old INTEGER;
  v_orphans INTEGER;
  v_left TEXT;
BEGIN
  v_old := public.purge_old_signup_signals();
  v_orphans := public.purge_orphan_signup_signals();

  SELECT string_agg(left(user_id::TEXT, 2), ',' ORDER BY user_id) INTO v_left
  FROM public.signup_signals
  WHERE user_id::TEXT LIKE 'a%-%-%-%-%' AND user_id::TEXT ~ '^a[1-5]{7}-';

  IF EXISTS (SELECT 1 FROM public.signup_signals WHERE user_id = 'a1111111-1111-1111-1111-111111111111') THEN
    RAISE EXCEPTION 'FAIL: 91-day-old row was not deleted';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.signup_signals WHERE user_id = 'a2222222-2222-2222-2222-222222222222') THEN
    RAISE EXCEPTION 'FAIL: 89-day-old row was deleted';
  END IF;
  IF EXISTS (SELECT 1 FROM public.signup_signals WHERE user_id = 'a3333333-3333-3333-3333-333333333333') THEN
    RAISE EXCEPTION 'FAIL: 8-day-old orphan row was not deleted';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.signup_signals WHERE user_id = 'a4444444-4444-4444-4444-444444444444') THEN
    RAISE EXCEPTION 'FAIL: 6-day-old orphan row was deleted before the 7-day grace';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.signup_signals WHERE user_id = 'a5555555-5555-5555-5555-555555555555') THEN
    RAISE EXCEPTION 'FAIL: 8-day-old row of a live user was deleted';
  END IF;

  RAISE NOTICE 'PASS: age rule deleted % row(s) (91 d gone, 89 d kept); orphan rule deleted % row(s) (8 d orphan gone, 6 d orphan and live user kept); left: %', v_old, v_orphans, v_left;
END;
$$;

-- 3. Deleting an account makes its row an orphan, cleaned after 7 days.
DELETE FROM auth.users WHERE id = 'a5555555-5555-5555-5555-555555555555';

DO $$
BEGIN
  PERFORM public.purge_orphan_signup_signals();
  IF EXISTS (SELECT 1 FROM public.signup_signals WHERE user_id = 'a5555555-5555-5555-5555-555555555555') THEN
    RAISE EXCEPTION 'FAIL: row of a deleted account (8 d) was not purged';
  END IF;
  RAISE NOTICE 'PASS: deleted-account row purged by the 7-day rule';
END;
$$;

-- 4. Weekly pg_cron jobs exist (when pg_cron is available).
DO $$
DECLARE
  v_jobs TEXT;
BEGIN
  IF to_regclass('cron.job') IS NULL THEN
    RAISE NOTICE 'SKIP: pg_cron not installed; jobs not scheduled';
    RETURN;
  END IF;

  SELECT string_agg(jobname || ' [' || schedule || '] ' || command, ' | ' ORDER BY jobname) INTO v_jobs
  FROM cron.job
  WHERE jobname IN ('signup-signals-purge-old', 'signup-signals-purge-orphans');

  IF (SELECT count(*) FROM cron.job WHERE jobname IN ('signup-signals-purge-old', 'signup-signals-purge-orphans')) <> 2 THEN
    RAISE EXCEPTION 'FAIL: expected 2 weekly clean-up jobs, found: %', coalesce(v_jobs, 'none');
  END IF;

  RAISE NOTICE 'PASS: weekly jobs scheduled: %', v_jobs;
END;
$$;

ROLLBACK;
