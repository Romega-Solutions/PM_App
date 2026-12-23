-- Align conversation helper function bodies between rebuilt databases and production.
--
-- Production runs the hardened bodies from 04_production_security_hardening.sql
-- (reset_unread_count checks auth.uid(); update_conversation_on_message uses
-- COALESCE(NEW.text, NEW.content, '')). Existing databases that already ran
-- 04_production_security_hardening.sql already have these exact function bodies,
-- so this migration is a no-op there apart from recording the version.
--
-- Keeps least-privilege EXECUTE grants established by
-- 20261121091000_revoke_reset_unread_count_execute.sql and
-- 20261120090000_harden_legacy_security_definer_helpers.sql:
-- - reset_unread_count is service_role-only (never re-grant to authenticated).
-- - update_conversation_on_message is trigger-only (no PUBLIC/anon/authenticated).

BEGIN;

CREATE OR REPLACE FUNCTION public.reset_unread_count(
  p_conversation_id UUID,
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_current_user UUID := auth.uid();
BEGIN
  IF v_current_user IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_user_id <> v_current_user THEN
    RAISE EXCEPTION 'Cannot reset unread count for another user' USING ERRCODE = '42501';
  END IF;

  UPDATE public.conversations
  SET
    participant_1_unread_count = CASE
      WHEN participant_1_id = v_current_user THEN 0
      ELSE participant_1_unread_count
    END,
    participant_2_unread_count = CASE
      WHEN participant_2_id = v_current_user THEN 0
      ELSE participant_2_unread_count
    END,
    updated_at = NOW()
  WHERE id = p_conversation_id
    AND (
      participant_1_id = v_current_user
      OR participant_2_id = v_current_user
    );
END;
$$;

REVOKE ALL ON FUNCTION public.reset_unread_count(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_unread_count(UUID, UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.update_conversation_on_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.conversation_id IS NOT NULL THEN
    UPDATE public.conversations
    SET
      last_message_id = NEW.id,
      last_message_text = COALESCE(NEW.text, NEW.content, ''),
      last_message_sender_id = NEW.sender_id,
      last_message_at = NEW.created_at,
      updated_at = NOW(),
      participant_1_unread_count = CASE
        WHEN participant_1_id = NEW.recipient_id THEN participant_1_unread_count + 1
        ELSE participant_1_unread_count
      END,
      participant_2_unread_count = CASE
        WHEN participant_2_id = NEW.recipient_id THEN participant_2_unread_count + 1
        ELSE participant_2_unread_count
      END
    WHERE id = NEW.conversation_id;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.update_conversation_on_message() FROM PUBLIC, anon, authenticated;

COMMIT;
