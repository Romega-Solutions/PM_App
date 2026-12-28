-- Standardize public.user_reports.status on 'pending'.
--
-- Production created user_reports with DEFAULT 'open' and a CHECK constraint
-- excluding 'pending', while submit_user_report() and
-- idx_user_reports_open_report_dedupe check status IN ('pending', 'reviewing').
-- Because new rows defaulted to 'open', duplicate-report dedupe never matched
-- in production.
--
-- This migration:
-- 1. Drops the existing status CHECK constraint (defensively matching any
--    CHECK constraint on public.user_reports referencing status).
-- 2. Backfills existing 'open' (and any NULL) rows to 'pending'.
-- 3. Sets the column default to 'pending'.
-- 4. Re-adds user_reports_status_check with ('pending', 'reviewing', 'resolved', 'dismissed').

BEGIN;

DO $$
DECLARE
  v_conname TEXT;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    WHERE c.conrelid = 'public.user_reports'::regclass
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ~* '\mstatus\M'
  LOOP
    EXECUTE format('ALTER TABLE public.user_reports DROP CONSTRAINT IF EXISTS %I', v_conname);
  END LOOP;
END;
$$;

UPDATE public.user_reports
SET status = 'pending'
WHERE status = 'open' OR status IS NULL;

ALTER TABLE public.user_reports
  ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE public.user_reports
  ADD CONSTRAINT user_reports_status_check
  CHECK (status IN ('pending', 'reviewing', 'resolved', 'dismissed'));

COMMIT;
