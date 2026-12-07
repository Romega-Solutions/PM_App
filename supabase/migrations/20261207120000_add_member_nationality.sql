-- Add member nationality to the profile and the Discover read model.
--
-- Sign-up asks members from abroad for their nationality, shown on their
-- profile next to their city. 999_restore_profile_visibility_filter.sql sorts
-- after this file and rebuilds the same view, so it lists nationality too.

BEGIN;

-- Members from abroad can save their nationality (Sir Robbie, Dec 7, 2026).
-- The column exists since 04_production_core_hardening.sql; members could not
-- write it, and Discover could not read it.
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

-- Same read model as 999_restore_profile_visibility_filter.sql, plus nationality.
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

COMMIT;
