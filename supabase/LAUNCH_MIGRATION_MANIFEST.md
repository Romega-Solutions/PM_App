# PinayMate Launch Migration Manifest

Date: 2026-06-11
Status: Source manifest only - applied state must be proven in staging and production

Apply these migrations in filename-runner order for the launch security, privacy, messaging, storage, OCR, and safety contract:

1. `00_complete_database_setup.sql`
2. `02_chat_schema_updates.sql`
3. `03_add_conversations_table.sql`
4. `04_production_security_hardening.sql`
5. `05_restore_archived_profile_message_columns.sql`
6. `20260610090000_restore_legacy_security_primitives.sql`
7. `20260610094806_add_pinaymate_storage_buckets.sql`
8. `20260610100323_add_ocr_rate_limit.sql`
9. `20260610100523_add_basic_info_rpc.sql`
10. `20260610112000_add_account_deletion_requests.sql`
11. `20260610113000_add_privacy_settings.sql`
12. `20260610114000_respect_read_receipts_privacy.sql`
13. `20260610115000_respect_online_status_privacy.sql`
14. `20260611040010_pass_profile_rpc.sql`
15. `20260611120000_secure_send_message_rpc.sql`
16. `20260611121000_harden_user_report_payload.sql`
17. `20260611122000_fix_discovery_privacy_read_model.sql`
18. `20260611123000_add_notification_preferences.sql`
19. `20260611124000_repair_profile_creation_trigger.sql`
20. `20260611125000_add_waitlist_interest_capture.sql`
21. `20260611130000_add_report_review_workflow.sql`
22. `20260611131000_add_verification_review_workflow.sql`
23. `20260611132000_harden_report_abuse_and_discovery_read_model.sql`
24. `20260611133000_require_report_reviewer_and_waitlist_burst_control.sql`
25. `20260611134000_harden_moderation_audit_privileges.sql`
26. `20260611135000_harden_verification_review_and_evidence_retention.sql`
27. `20260611140000_add_waitlist_edge_abuse_control.sql`
28. `20260611141000_restrict_conversation_creation_rpc.sql`
29. `20260611142000_hide_empty_conversations_from_inbox.sql`
30. `20260611143000_restrict_public_function_execute_defaults.sql`
31. `999_restore_profile_visibility_filter.sql`
32. `20260611144000_final_release_security_hardening.sql`
33. `20261120090000_harden_legacy_security_definer_helpers.sql`
34. `20261121100000_add_server_side_rate_limits.sql`
35. `20261121120000_private_profile_photos.sql`
36. `20261121140000_add_signup_geo_signals.sql`
37. `20261204090000_schedule_signup_signal_cleanup.sql`
38. `20261222090000_align_conversation_helper_bodies.sql`
39. `20261222091000_standardize_user_reports_status_pending.sql`
40. `20261222092000_align_report_and_chat_image_policies.sql`
41. `20261226090000_add_member_nationality_and_neutral_signup.sql`

## Migration purposes

- `05_restore_archived_profile_message_columns.sql` re-adds the profile location, match-preference and verification columns and the `messages.text`, `messages.type` and `messages.read_at` columns first created by `04_production_security_hardening.sql` (now restored as the active version-`04` migration matching production). Every statement is `ADD COLUMN IF NOT EXISTS`, so it is a safe idempotent no-op. Its version (`05`) sorts before the timestamped files, so `supabase db push` on an existing project needs `--include-all`.
- `20261120090000_harden_legacy_security_definer_helpers.sql` sets an empty `search_path` on legacy `SECURITY DEFINER` helpers (including `reset_unread_count` and `update_conversation_on_message`) and revokes `update_conversation_on_message()` execute from `PUBLIC`, `anon` and `authenticated`, so a rebuilt database passes `04_safety_smoke_test.sql`. It only changes function configuration and grants, and skips any signature that does not exist.
- `20260610090000_restore_legacy_security_primitives.sql` promotes the report, block, unmatch, and helper-function hardening from `04_production_security_hardening.sql` into a timestamped migration so fresh environments rebuild safely even when historical version `04` was previously recorded.
- `20261121100000_add_server_side_rate_limits.sql` adds `public.rate_limit_rules` and `public.rate_limit_events` with per-user database triggers and Storage upload policies enforcing server-side rate limits across messaging, conversations, likes, passes, reports, verification submissions, and Storage uploads.
- `20261121120000_private_profile_photos.sql` converts `profile-photos` to a private bucket (10 MB limit, JPEG/PNG/WebP/HEIC only), removes direct member INSERT/UPDATE storage policies so uploads go solely through `profile-photo-ingest`, adds `profile_photo_storage_path`, `can_view_profile_photo` (SELECT RLS policy for discoverable/matched unblocked members), `claim_profile_photo_ingest` (service-role-only upload rate limiter reusing `rate_limit_events`), and `enforce_profile_photo_paths` trigger on `profiles.photos`.
- `20261121140000_add_signup_geo_signals.sql` adds `public.signup_signals` (with RLS enabled/forced and no raw IP stored), the `service_role`-only writer `public.record_signup_signal(...)`, the `authenticated`-only reader `public.get_my_signup_signal()` (soft flag only), and `public.purge_orphan_signup_signals(INTERVAL)` for the `before-user-created` Auth hook.
- `20261204090000_schedule_signup_signal_cleanup.sql` adds `service_role`-only `public.purge_old_signup_signals(INTERVAL)` (90-day default, 30-day minimum) and safely schedules weekly `pg_cron` retention jobs (`signup-signals-purge-old` and `signup-signals-purge-orphans`) when `pg_cron` is available and enabled.
- `20261222090000_align_conversation_helper_bodies.sql` aligns `public.reset_unread_count(uuid, uuid)` and `public.update_conversation_on_message()` in rebuilt databases with the hardened production bodies from `04_production_security_hardening.sql` while preserving least-privilege grants (`reset_unread_count` remains `service_role`-only; `update_conversation_on_message` remains trigger-only). This is a no-op on production apart from recording the migration version.
- `20261222091000_standardize_user_reports_status_pending.sql` standardizes `public.user_reports.status` on `'pending'` by dropping the old status check constraint, backfilling `'open'` (and any `NULL`) rows to `'pending'`, setting the column default to `'pending'`, and re-adding `user_reports_status_check` allowing `('pending', 'reviewing', 'resolved', 'dismissed')`. This activates duplicate-report dedupe in `submit_user_report()` and `idx_user_reports_open_report_dedupe` in production.
- `20261222092000_align_report_and_chat_image_policies.sql` drops the inert `public.user_reports` INSERT policy `"Users can create own reports"` (since `authenticated` has no direct INSERT grant) and codifies the production owner-based `storage.objects` DELETE policy `"Users can delete own chat images"` on the `chat-images` bucket.
- `20261226090000_add_member_nationality_and_neutral_signup.sql` adds `public.profiles.nationality` (with length check 2-60 and least-privilege `GRANT UPDATE (nationality)` to `authenticated`), rebuilds `public.discoverable_profiles` including `p.nationality`, and removes `user_type`-derived `gender`/`looking_for_gender` assumptions from `public.save_basic_info` and `public.handle_new_user`. Uses a standard 14-digit UTC timestamp matching recent migrations (safe for Supabase CLI local/remote version comparison; requires `--include-all` on existing projects where legacy version `999` is already recorded). For clean-rebuild parity only, `999_restore_profile_visibility_filter.sql` also lists `p.nationality` (production already recorded version `999` and skips it).
- `20260611040010_pass_profile_rpc.sql` adds the `pass_profile` RPC so pass actions can be validated against the discovery read model before writing to `passes`, and it includes `REVOKE INSERT ON public.passes FROM authenticated` so direct app-client pass writes stay denied.
- `20260611143000_restrict_public_function_execute_defaults.sql` removes inherited `PUBLIC` and `anon` function execution from the public schema and changes future public function defaults so launch RPC access stays explicit through authenticated or service-role grants.
- `20260611123000_add_notification_preferences.sql` creates the RPC-backed `user_notification_preferences` table contract for saved notification intent while keeping direct client writes denied. It also repairs partially existing tables with idempotent column/default/not-null hardening and enforces `user_notification_preferences_push_children_check` so push-dependent child flags cannot remain enabled when `push_enabled` is false.
- `20260611124000_repair_profile_creation_trigger.sql` re-tracks the auth user to profile lifecycle as an idempotent migration. It recreates `public.handle_new_user()` with `SECURITY DEFINER SET search_path = ''`, revokes direct client execute grants, creates both confirmed-at-insert and email-verified update triggers, and preserves completed onboarding values if a client fallback profile already exists.
- `20260611125000_add_waitlist_interest_capture.sql` creates the minimal `waitlist_signups` table and `submit_waitlist_signup` RPC so PM_Web/PM_App launch interest can become backend-backed without granting direct table writes.
- `20260611130000_add_report_review_workflow.sql` adds service-role-only report review metadata and `review_user_report` so safety/support can move reports through `reviewing`, `resolved`, or `dismissed` without app-client table writes; later reviewer hardening blocks overwrite of a final review decision.
- `20260611131000_add_verification_review_workflow.sql` adds service-role-only profile verification review metadata, including `verification_reviewer_id`, and `review_profile_verification` so reviewers can move pending submitted evidence to `approved` or `rejected` without app-client table writes.
- `20260611132000_harden_report_abuse_and_discovery_read_model.sql` merges duplicate open reports, suppresses repeated same-pair report writes during a short cooldown, and documents the privileged discovery view as a narrow profile-card read model.
- `20260611133000_require_report_reviewer_and_waitlist_burst_control.sql` requires reviewer identity on report review decisions, requires that identity to be an active reviewer in `moderation_reviewers`, routes reviewer registry create/update/deactivation through service-role reviewer management RPCs with operator/reason capture, records reviewer registry changes in a reviewer audit log, blocks finalized report decision overwrites, and adds source/platform burst throttling for new waitlist rows with matching advisory bucket locking, public source restriction, and generic accepted responses.
- `20260611134000_harden_moderation_audit_privileges.sql` removes direct service-role writes to `moderation_reviewer_audit_log`, keeps reviewer registry writes behind the reviewer-management RPCs, and forces RLS on moderation reviewer, moderation audit, and waitlist tables.
- `20260611135000_harden_verification_review_and_evidence_retention.sql` requires profile verification reviewers to be active registry entries and blocks deletion of pending verification evidence through a restrictive storage policy.
- `20260611140000_add_waitlist_edge_abuse_control.sql` moves public waitlist capture behind the `waitlist-signup` Edge Function, adds service-role-only edge-attempt throttling, revokes direct table grants from `waitlist_signups`, and makes `submit_waitlist_signup` service-role-only for public launch.
- `20260611141000_restrict_conversation_creation_rpc.sql` makes `get_or_create_conversation` a private helper for `send_message` so app clients cannot create empty visible conversation rows without sending a message.
- `20260611142000_hide_empty_conversations_from_inbox.sql` hardens `get_user_conversations` so app inboxes only show matched, unblocked conversations that already have a real last message.

## Required proof after apply

- Capture migration history/list output for the target environment.
- Run `supabase/tests/05_release_preflight_audit.sql`.
- Run `supabase/tests/04_safety_smoke_test.sql`.
- Confirm preflight covers `user_notification_preferences_push_children_check`.
- Confirm preflight covers `public.handle_new_user()` and the `on_auth_user_created` / `on_auth_user_verified` triggers on `auth.users`.
- Confirm preflight covers `waitlist_signups`, direct table-write denial, and `submit_waitlist_signup`.
- Confirm preflight covers `review_user_report` and proves app clients cannot execute it.
- Confirm preflight covers `review_profile_verification`, reviewer metadata columns, pending evidence requirements, and proves app clients cannot execute it.
- Confirm preflight covers report abuse controls and forbids sensitive columns in `discoverable_profiles`.
- Confirm preflight covers inherited `PUBLIC`/`anon` execute denial for public-schema `SECURITY DEFINER` functions.
- If an environment already applied the earlier timestamped launch migrations before `20260611143000_restrict_public_function_execute_defaults.sql` existed, apply this migration before enabling backend capture flags and record the migration history/list output that proves the hardening migration is present.
- Confirm preflight covers required report reviewer identity, active reviewer authorization, reviewer management RPCs, reviewer audit logging, denial of direct audit-log writes, finalized report decision protection, waitlist burst controls, matching advisory bucket locking, public source restriction, and generic waitlist responses.
- Confirm preflight covers `waitlist_edge_attempts`, `claim_waitlist_edge_attempt`, direct table-grant denial for `waitlist_signups`, service-role-only `submit_waitlist_signup`, and `waitlist-signup` Edge Function deploy/secrets proof before PM_Web backend capture flags are enabled.
- Confirm preflight covers direct execution denial for `get_or_create_conversation` while `send_message` remains the only authenticated message/conversation creation path.
- Confirm preflight covers `get_user_conversations` hiding conversations where `last_message_id` is still null.
- Confirm preflight covers `pass_profile` and direct `INSERT` denial on `public.passes`.
- Confirm smoke SQL covers `save_notification_preferences(FALSE, TRUE, TRUE, TRUE, TRUE)` and proves child flags are cleared when push is disabled.
- Record redacted output in `docs/LAUNCH_EVIDENCE_PACKET.md`.

This file is not deployment proof. It is the source-of-truth order that staging and production evidence must match.

## Tail migration ordering note

`20260611144000_final_release_security_hardening.sql` is the final timestamped release hardening migration. `999_restore_profile_visibility_filter.sql` remains a legacy tail migration whose filename sorts after the timestamped `202606...` migrations in a normal filename-ordered runner. Both must remain safe if applied late:

- `20260611144000_final_release_security_hardening.sql` must not grant direct `INSERT` on `public.messages`; message creation must stay behind `public.send_message`.
- `20260611144000_final_release_security_hardening.sql` must not grant direct execute on `public.get_or_create_conversation`; conversation creation must stay behind `public.send_message`.
- `20260611144000_final_release_security_hardening.sql` must not grant direct `INSERT` on `public.passes`; pass actions must stay behind `public.pass_profile`.
- `20260611144000_final_release_security_hardening.sql` must keep `public.get_user_conversations` filtered to rows with `last_message_id IS NOT NULL`.
- `20260611144000_final_release_security_hardening.sql`, `999_restore_profile_visibility_filter.sql`, and `20260611122000_fix_discovery_privacy_read_model.sql` must keep `public.discoverable_profiles` as `security_invoker = false` and enforce `user_privacy_settings.profile_visible`.
- Staging and production evidence must record the actual migration history/list output before claiming the backend privacy contract is live.
- Environments that already applied earlier `20260611...` launch migrations must still include `20260611143000_restrict_public_function_execute_defaults.sql` in migration history before backend waitlist capture is considered safe to enable.
- `999_restore_profile_visibility_filter.sql` is kept through beta for compatibility with existing migration history. Because `2026*` timestamped versions sort before `999`, local `supabase db push` against an existing project requires `--include-all`. A baseline squash is planned post-beta.
