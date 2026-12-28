-- Proof for 20261226090000_add_member_nationality_and_neutral_signup.sql
-- Verifies profiles.nationality, discoverable_profiles.nationality,
-- least-privilege grants, and neutral gender handling in handle_new_user()
-- and save_basic_info(). Runs inside a single rolled-back transaction.

BEGIN;

-- 1. Schema, constraint, and privilege assertions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'nationality'
  ) THEN
    RAISE EXCEPTION 'Missing column: public.profiles.nationality';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_nationality_length'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    RAISE EXCEPTION 'Missing constraint: profiles_nationality_length';
  END IF;

  IF NOT has_column_privilege('authenticated', 'public.profiles', 'nationality', 'UPDATE') THEN
    RAISE EXCEPTION 'authenticated must have UPDATE on public.profiles(nationality)';
  END IF;

  IF has_column_privilege('authenticated', 'public.profiles', 'gender', 'UPDATE')
    OR has_column_privilege('authenticated', 'public.profiles', 'user_type', 'UPDATE')
  THEN
    RAISE EXCEPTION 'authenticated must not have direct UPDATE on gender or user_type';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'discoverable_profiles'
      AND column_name = 'nationality'
  ) THEN
    RAISE EXCEPTION 'Missing column: public.discoverable_profiles.nationality';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_class c
    WHERE c.oid = 'public.discoverable_profiles'::regclass
      AND 'security_invoker=true' = ANY(COALESCE(c.reloptions, ARRAY[]::TEXT[]))
  ) THEN
    RAISE EXCEPTION 'public.discoverable_profiles must not use security_invoker=true';
  END IF;

  IF pg_get_viewdef('public.discoverable_profiles'::regclass, true) NOT ILIKE '%profile_visible%' THEN
    RAISE EXCEPTION 'public.discoverable_profiles must reference profile_visible';
  END IF;

  IF NOT has_table_privilege('authenticated', 'public.discoverable_profiles', 'SELECT') THEN
    RAISE EXCEPTION 'authenticated must have SELECT on public.discoverable_profiles';
  END IF;

  IF has_table_privilege('authenticated', 'public.discoverable_profiles', 'INSERT')
    OR has_table_privilege('authenticated', 'public.discoverable_profiles', 'UPDATE')
    OR has_table_privilege('authenticated', 'public.discoverable_profiles', 'DELETE')
  THEN
    RAISE EXCEPTION 'authenticated must not have write privileges on public.discoverable_profiles';
  END IF;

  IF has_table_privilege('anon', 'public.discoverable_profiles', 'SELECT') THEN
    RAISE EXCEPTION 'anon must not have SELECT on public.discoverable_profiles';
  END IF;

  RAISE NOTICE 'PASS: profiles.nationality, constraint, discoverable_profiles, and grants verified.';
END;
$$;

-- 2. handle_new_user() must not derive gender or looking_for_gender from user_type
INSERT INTO auth.users (
  id,
  aud,
  role,
  email,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
  (
    '33333333-3333-4333-8333-333333333333'::UUID,
    'authenticated',
    'authenticated',
    'neutral-proof-ph@example.invalid',
    NOW(),
    '{"provider":"email","providers":["email"]}'::JSONB,
    '{"first_name":"Alex","user_type":"filipina"}'::JSONB,
    NOW(),
    NOW()
  ),
  (
    '44444444-4444-4444-8444-444444444444'::UUID,
    'authenticated',
    'authenticated',
    'neutral-proof-abroad@example.invalid',
    NOW(),
    '{"provider":"email","providers":["email"]}'::JSONB,
    '{"first_name":"Jordan","user_type":"foreigner"}'::JSONB,
    NOW(),
    NOW()
  );

DO $$
DECLARE
  v_ph RECORD;
  v_abroad RECORD;
BEGIN
  SELECT gender, looking_for_gender, user_type
  INTO v_ph
  FROM public.profiles
  WHERE id = '33333333-3333-4333-8333-333333333333'::UUID;

  SELECT gender, looking_for_gender, user_type
  INTO v_abroad
  FROM public.profiles
  WHERE id = '44444444-4444-4444-8444-444444444444'::UUID;

  IF NOT FOUND OR v_ph.user_type <> 'filipina' THEN
    RAISE EXCEPTION 'Expected filipina profile row created by handle_new_user';
  END IF;

  IF v_ph.gender IS NOT NULL OR v_ph.looking_for_gender <> 'both' THEN
    RAISE EXCEPTION 'handle_new_user derived gender/looking_for_gender for filipina: gender=%, looking_for=%',
      v_ph.gender, v_ph.looking_for_gender;
  END IF;

  IF v_abroad.user_type <> 'foreigner' OR v_abroad.gender IS NOT NULL OR v_abroad.looking_for_gender <> 'both' THEN
    RAISE EXCEPTION 'handle_new_user derived gender/looking_for_gender for foreigner: gender=%, looking_for=%',
      v_abroad.gender, v_abroad.looking_for_gender;
  END IF;

  RAISE NOTICE 'PASS: handle_new_user leaves gender NULL and looking_for_gender = both.';
END;
$$;

-- 3. save_basic_info() must leave gender NULL for both user types, and nationality CHECK works
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', TRUE);

DO $$
DECLARE
  v_res RECORD;
  v_profile RECORD;
BEGIN
  SELECT * INTO v_res FROM public.save_basic_info('Alex', 'Reyes', 29, 'filipina');
  IF v_res.gender IS NOT NULL OR v_res.user_type <> 'filipina' THEN
    RAISE EXCEPTION 'save_basic_info derived gender for filipina: %', v_res.gender;
  END IF;

  SELECT gender, basic_info_completed INTO v_profile
  FROM public.profiles
  WHERE id = '33333333-3333-4333-8333-333333333333'::UUID;

  IF v_profile.gender IS NOT NULL OR v_profile.basic_info_completed IS NOT TRUE THEN
    RAISE EXCEPTION 'Unexpected profile state after save_basic_info (filipina): gender=%, completed=%',
      v_profile.gender, v_profile.basic_info_completed;
  END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', TRUE);

DO $$
DECLARE
  v_res RECORD;
  v_bad_rejected BOOLEAN := FALSE;
  v_saved_nationality TEXT;
BEGIN
  SELECT * INTO v_res FROM public.save_basic_info('Jordan', 'Lee', 32, 'foreigner');
  IF v_res.gender IS NOT NULL OR v_res.user_type <> 'foreigner' THEN
    RAISE EXCEPTION 'save_basic_info derived gender for foreigner: %', v_res.gender;
  END IF;

  UPDATE public.profiles
  SET nationality = 'Canadian'
  WHERE id = '44444444-4444-4444-8444-444444444444'::UUID;

  SELECT nationality INTO v_saved_nationality
  FROM public.profiles
  WHERE id = '44444444-4444-4444-8444-444444444444'::UUID;

  IF v_saved_nationality <> 'Canadian' THEN
    RAISE EXCEPTION 'Expected nationality Canadian, got %', v_saved_nationality;
  END IF;

  BEGIN
    UPDATE public.profiles
    SET nationality = 'A'
    WHERE id = '44444444-4444-4444-8444-444444444444'::UUID;
  EXCEPTION
    WHEN check_violation THEN
      v_bad_rejected := TRUE;
  END;

  IF NOT v_bad_rejected THEN
    RAISE EXCEPTION 'Expected profiles_nationality_length CHECK violation for 1-char nationality';
  END IF;

  RAISE NOTICE 'PASS: save_basic_info neutral gender and nationality update/CHECK verified.';
END;
$$;

-- 4. Legacy non-null gender must be preserved when save_basic_info runs again
RESET ROLE;
UPDATE public.profiles
SET gender = 'female'
WHERE id = '33333333-3333-4333-8333-333333333333'::UUID;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', TRUE);

DO $$
DECLARE
  v_res RECORD;
  v_gender TEXT;
BEGIN
  SELECT * INTO v_res FROM public.save_basic_info('Alex', 'Reyes', 30, 'filipina');
  IF v_res.gender IS DISTINCT FROM 'female' THEN
    RAISE EXCEPTION 'Expected legacy gender female to be preserved by save_basic_info, got %', v_res.gender;
  END IF;

  SELECT gender INTO v_gender
  FROM public.profiles
  WHERE id = '33333333-3333-4333-8333-333333333333'::UUID;

  IF v_gender IS DISTINCT FROM 'female' THEN
    RAISE EXCEPTION 'Expected stored legacy gender female to be preserved, got %', v_gender;
  END IF;

  RAISE NOTICE 'PASS: legacy gender preserved by save_basic_info.';
END;
$$;

RESET ROLE;

SELECT 'PASS: nationality and neutral signup proof completed; transaction will roll back' AS result;

ROLLBACK;
