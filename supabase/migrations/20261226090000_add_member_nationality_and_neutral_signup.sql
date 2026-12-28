-- Add member nationality to profiles and discoverable_profiles, and drop
-- nationality-derived gender assumptions from save_basic_info and handle_new_user.
--
-- Replaces the earlier 20261207120000_add_member_nationality.sql migration and
-- reverts edits to the already-applied 999_restore_profile_visibility_filter.sql.
-- Uses a standard 14-digit UTC timestamp matching recent migrations (safe for
-- Supabase CLI local/remote version comparison; requires --include-all on
-- existing projects where legacy version 999 is already recorded).

BEGIN;

-- 1. Add profiles.nationality (absent on main/production after aligning migration 04
-- with production's 04_production_security_hardening.sql).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS nationality TEXT;

-- Least-privilege column grant matching 20260610100523_add_basic_info_rpc.sql.
GRANT UPDATE (nationality) ON public.profiles TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_nationality_length'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_nationality_length
      CHECK (nationality IS NULL OR char_length(btrim(nationality)) BETWEEN 2 AND 60);
  END IF;
END;
$$;

-- 2. Rebuild public.discoverable_profiles with p.nationality included while
-- preserving the privacy and block filters from 999_restore_profile_visibility_filter.sql.
DROP VIEW IF EXISTS public.discoverable_profiles;
CREATE VIEW public.discoverable_profiles
WITH (security_invoker = false) AS
SELECT
  p.id,
  p.first_name,
  p.age,
  p.gender,
  p.user_type,
  p.photos,
  p.bio,
  p.country,
  p.nationality,
  p.city,
  p.height_cm,
  p.body_type,
  p.education,
  p.occupation,
  p.relationship_goal,
  p.languages,
  p.interests,
  p.looking_for_gender,
  p.age_preference_min,
  p.age_preference_max,
  p.distance_preference_km,
  p.is_verified,
  CASE
    WHEN COALESCE(privacy_settings.show_online_status, FALSE)
      THEN COALESCE(p.is_active, FALSE)
    ELSE FALSE
  END AS is_active,
  p.is_premium,
  p.created_at,
  CASE
    WHEN COALESCE(privacy_settings.show_online_status, FALSE)
      THEN p.last_active_at
    ELSE NULL
  END AS last_active_at
FROM public.profiles p
LEFT JOIN public.user_privacy_settings privacy_settings
  ON privacy_settings.user_id = p.id
WHERE p.is_active = TRUE
  AND p.is_verified = TRUE
  AND COALESCE(privacy_settings.profile_visible, TRUE) = TRUE
  AND p.id <> (SELECT auth.uid())
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_blocks b
    WHERE (
      b.blocker_id = (SELECT auth.uid())
      AND b.blocked_user_id = p.id
    )
    OR (
      b.blocker_id = p.id
      AND b.blocked_user_id = (SELECT auth.uid())
    )
  );

REVOKE ALL ON public.discoverable_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.discoverable_profiles TO authenticated;

-- 3. Remove user_type -> gender derivation from public.save_basic_info while
-- keeping its 4-param signature, auth checks, and post-setup immutability.
CREATE OR REPLACE FUNCTION public.save_basic_info(
  p_first_name TEXT,
  p_last_name TEXT,
  p_age INTEGER,
  p_user_type TEXT
)
RETURNS TABLE (
  updated_at TIMESTAMPTZ,
  gender TEXT,
  user_type TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_current_user UUID := auth.uid();
  v_existing RECORD;
  v_gender TEXT;
  v_updated_at TIMESTAMPTZ;
BEGIN
  IF v_current_user IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_user_type NOT IN ('filipina', 'foreigner') THEN
    RAISE EXCEPTION 'Invalid account type' USING ERRCODE = '22023';
  END IF;

  IF p_first_name IS NULL OR LENGTH(BTRIM(p_first_name)) < 2 THEN
    RAISE EXCEPTION 'First name must be at least 2 characters' USING ERRCODE = '22023';
  END IF;

  IF p_age IS NULL OR p_age < 18 OR p_age > 100 THEN
    RAISE EXCEPTION 'Age must be between 18 and 100' USING ERRCODE = '22023';
  END IF;

  SELECT basic_info_completed, profiles.user_type, profiles.gender
  INTO v_existing
  FROM public.profiles
  WHERE id = v_current_user
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
  END IF;

  IF COALESCE(v_existing.basic_info_completed, FALSE)
    AND v_existing.user_type IS DISTINCT FROM p_user_type
  THEN
    RAISE EXCEPTION 'Account type cannot be changed after profile setup'
      USING ERRCODE = '42501';
  END IF;

  -- Do not infer gender from account type / location.
  v_gender := v_existing.gender;

  UPDATE public.profiles
  SET
    first_name = BTRIM(p_first_name),
    last_name = NULLIF(BTRIM(COALESCE(p_last_name, '')), ''),
    age = p_age,
    gender = v_gender,
    user_type = p_user_type,
    basic_info_completed = TRUE,
    updated_at = NOW()
  WHERE id = v_current_user
  RETURNING profiles.updated_at INTO v_updated_at;

  RETURN QUERY
  SELECT v_updated_at, v_gender, p_user_type;
END;
$$;

REVOKE ALL ON FUNCTION public.save_basic_info(TEXT, TEXT, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_basic_info(TEXT, TEXT, INTEGER, TEXT) TO authenticated;

-- 4. Remove user_type -> gender/looking_for_gender derivation from handle_new_user.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_first_name TEXT;
  v_user_type TEXT;
  v_gender TEXT;
  v_looking_for_gender TEXT;
BEGIN
  IF NEW.email_confirmed_at IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.email IS NULL OR BTRIM(NEW.email) = '' THEN
    RAISE LOG 'PinayMate profile creation skipped for auth user % because email is missing', NEW.id;
    RETURN NEW;
  END IF;

  v_first_name := LEFT(
    COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'first_name'), ''), 'User'),
    120
  );

  v_user_type := CASE
    WHEN NEW.raw_user_meta_data ->> 'user_type' IN ('filipina', 'foreigner')
      THEN NEW.raw_user_meta_data ->> 'user_type'
    ELSE 'foreigner'
  END;

  v_gender := NULL;
  v_looking_for_gender := 'both';

  INSERT INTO public.profiles (
    id,
    email,
    first_name,
    user_type,
    gender,
    looking_for_gender,
    age_preference_min,
    age_preference_max,
    distance_preference_km
  )
  VALUES (
    NEW.id,
    BTRIM(NEW.email),
    v_first_name,
    v_user_type,
    v_gender,
    v_looking_for_gender,
    18,
    70,
    100
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    first_name = CASE
      WHEN COALESCE(public.profiles.basic_info_completed, FALSE)
        THEN public.profiles.first_name
      ELSE EXCLUDED.first_name
    END,
    user_type = CASE
      WHEN COALESCE(public.profiles.basic_info_completed, FALSE)
        THEN public.profiles.user_type
      ELSE EXCLUDED.user_type
    END,
    gender = COALESCE(public.profiles.gender, EXCLUDED.gender),
    looking_for_gender = COALESCE(
      public.profiles.looking_for_gender,
      EXCLUDED.looking_for_gender
    ),
    age_preference_min = COALESCE(
      public.profiles.age_preference_min,
      EXCLUDED.age_preference_min
    ),
    age_preference_max = COALESCE(
      public.profiles.age_preference_max,
      EXCLUDED.age_preference_max
    ),
    distance_preference_km = COALESCE(
      public.profiles.distance_preference_km,
      EXCLUDED.distance_preference_km
    );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'PinayMate profile creation failed for auth user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

COMMIT;
