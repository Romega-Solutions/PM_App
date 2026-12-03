# Catalog diff: production (production_catalog.csv) vs local (local_catalog.csv)

| Section | Prod | Local | Same | Prod only | Local only | Differ |
|---|---:|---:|---:|---:|---:|---:|
| meta | 1 | 1 | 0 | 0 | 0 | 1 |
| extensions | 5 | 5 | 4 | 0 | 0 | 1 |
| enums | 0 | 0 | 0 | 0 | 0 | 0 |
| relations | 18 | 26 | 18 | 0 | 8 | 0 |
| columns | 208 | 285 | 207 | 0 | 77 | 1 |
| constraints | 81 | 120 | 80 | 1 | 40 | 0 |
| indexes | 59 | 85 | 59 | 0 | 26 | 0 |
| views | 1 | 1 | 1 | 0 | 0 | 0 |
| functions | 38 | 51 | 29 | 0 | 13 | 9 |
| relation_grants | 30 | 54 | 30 | 0 | 24 | 0 |
| column_grants | 38 | 38 | 38 | 0 | 0 | 0 |
| function_grants | 63 | 89 | 63 | 0 | 26 | 0 |
| default_privileges | 17 | 17 | 17 | 0 | 0 | 0 |
| policies | 31 | 50 | 29 | 2 | 21 | 0 |
| triggers | 6 | 11 | 6 | 0 | 5 | 0 |
| storage_buckets | 3 | 3 | 3 | 0 | 0 | 0 |
| publication_tables | 0 | 0 | 0 | 0 | 0 | 0 |
| migration_history | 39 | 41 | 38 | 0 | 2 | 1 |

## meta

**Different:**

- `server_version`
  - server_version: prod="17.11" local="17.12"


## extensions

**Different:**

- `supabase_vault`
  - version: prod="0.3.1" local="0.3.2"


## relations

**Only in the local rebuild:**

- `blocks`  {"key": "blocks", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}
- `interests`  {"key": "interests", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}
- `notification_events`  {"key": "notification_events", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}
- `profile_photos`  {"key": "profile_photos", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}
- `reports`  {"key": "reports", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}
- `subscriptions`  {"key": "subscriptions", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}
- `user_interests`  {"key": "user_interests", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}
- `verification_events`  {"key": "verification_events", "kind": "r", "owner": "postgres", "options": null, "rls_forced": false, "rls_enabled": true}


## columns

**Only in the local rebuild:**

- `blocks.blocked_id`  {"key": "blocks.blocked_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `blocks.blocker_id`  {"key": "blocks.blocker_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `blocks.created_at`  {"key": "blocks.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `blocks.id`  {"key": "blocks.id", "type": "uuid", "default": "gen_random_uuid()", "identity": null, "not_null": true, "generated": null}
- `blocks.reason`  {"key": "blocks.reason", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `interests.category`  {"key": "interests.category", "type": "text", "default": "'general'::text", "identity": null, "not_null": false, "generated": null}
- `interests.created_at`  {"key": "interests.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `interests.id`  {"key": "interests.id", "type": "uuid", "default": "gen_random_uuid()", "identity": null, "not_null": true, "generated": null}
- `interests.label`  {"key": "interests.label", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `interests.slug`  {"key": "interests.slug", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `notification_events.created_at`  {"key": "notification_events.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `notification_events.delivered_at`  {"key": "notification_events.delivered_at", "type": "timestamp with time zone", "default": null, "identity": null, "not_null": false, "generated": null}
- `notification_events.delivery_status`  {"key": "notification_events.delivery_status", "type": "text", "default": "'pending'::text", "identity": null, "not_null": true, "generated": null}
- `notification_events.event_type`  {"key": "notification_events.event_type", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `notification_events.id`  {"key": "notification_events.id", "type": "uuid", "default": "gen_random_uuid()", "identity": null, "not_null": true, "generated": null}
- `notification_events.payload`  {"key": "notification_events.payload", "type": "jsonb", "default": "'{}'::jsonb", "identity": null, "not_null": true, "generated": null}
- `notification_events.user_id`  {"key": "notification_events.user_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `profile_photos.created_at`  {"key": "profile_photos.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `profile_photos.id`  {"key": "profile_photos.id", "type": "uuid", "default": "gen_random_uuid()", "identity": null, "not_null": true, "generated": null}
- `profile_photos.moderation_status`  {"key": "profile_photos.moderation_status", "type": "text", "default": "'pending'::text", "identity": null, "not_null": true, "generated": null}
- `profile_photos.position`  {"key": "profile_photos.position", "type": "integer", "default": "0", "identity": null, "not_null": true, "generated": null}
- `profile_photos.public_url`  {"key": "profile_photos.public_url", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `profile_photos.rejection_reason`  {"key": "profile_photos.rejection_reason", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `profile_photos.storage_path`  {"key": "profile_photos.storage_path", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `profile_photos.updated_at`  {"key": "profile_photos.updated_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `profile_photos.user_id`  {"key": "profile_photos.user_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `profiles.anonymous_mode`  {"key": "profiles.anonymous_mode", "type": "boolean", "default": "false", "identity": null, "not_null": false, "generated": null}
- `profiles.app_role`  {"key": "profiles.app_role", "type": "text", "default": "'member'::text", "identity": null, "not_null": false, "generated": null}
- `profiles.deleted_at`  {"key": "profiles.deleted_at", "type": "timestamp with time zone", "default": null, "identity": null, "not_null": false, "generated": null}
- `profiles.membership_tier`  {"key": "profiles.membership_tier", "type": "text", "default": "'free'::text", "identity": null, "not_null": false, "generated": null}
- `profiles.nationality`  {"key": "profiles.nationality", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `profiles.profile_visibility`  {"key": "profiles.profile_visibility", "type": "text", "default": "'discoverable'::text", "identity": null, "not_null": false, "generated": null}
- `profiles.revenuecat_app_user_id`  {"key": "profiles.revenuecat_app_user_id", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `profiles.show_distance`  {"key": "profiles.show_distance", "type": "boolean", "default": "true", "identity": null, "not_null": false, "generated": null}
- `profiles.show_read_receipts`  {"key": "profiles.show_read_receipts", "type": "boolean", "default": "true", "identity": null, "not_null": false, "generated": null}
- `profiles.stripe_customer_id`  {"key": "profiles.stripe_customer_id", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `profiles.subscription_status`  {"key": "profiles.subscription_status", "type": "text", "default": "'none'::text", "identity": null, "not_null": false, "generated": null}
- `reports.conversation_id`  {"key": "reports.conversation_id", "type": "uuid", "default": null, "identity": null, "not_null": false, "generated": null}
- `reports.created_at`  {"key": "reports.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `reports.details`  {"key": "reports.details", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `reports.id`  {"key": "reports.id", "type": "uuid", "default": "gen_random_uuid()", "identity": null, "not_null": true, "generated": null}
- `reports.reason`  {"key": "reports.reason", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `reports.reported_id`  {"key": "reports.reported_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `reports.reporter_id`  {"key": "reports.reporter_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `reports.resolution_note`  {"key": "reports.resolution_note", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `reports.resolved_at`  {"key": "reports.resolved_at", "type": "timestamp with time zone", "default": null, "identity": null, "not_null": false, "generated": null}
- `reports.resolved_by`  {"key": "reports.resolved_by", "type": "uuid", "default": null, "identity": null, "not_null": false, "generated": null}
- `reports.status`  {"key": "reports.status", "type": "text", "default": "'open'::text", "identity": null, "not_null": true, "generated": null}
- `reports.updated_at`  {"key": "reports.updated_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `subscriptions.cancel_at_period_end`  {"key": "subscriptions.cancel_at_period_end", "type": "boolean", "default": "false", "identity": null, "not_null": false, "generated": null}
- `subscriptions.created_at`  {"key": "subscriptions.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `subscriptions.current_period_end`  {"key": "subscriptions.current_period_end", "type": "timestamp with time zone", "default": null, "identity": null, "not_null": false, "generated": null}
- `subscriptions.current_period_start`  {"key": "subscriptions.current_period_start", "type": "timestamp with time zone", "default": null, "identity": null, "not_null": false, "generated": null}
- `subscriptions.id`  {"key": "subscriptions.id", "type": "uuid", "default": "gen_random_uuid()", "identity": null, "not_null": true, "generated": null}
- `subscriptions.provider`  {"key": "subscriptions.provider", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `subscriptions.provider_customer_id`  {"key": "subscriptions.provider_customer_id", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `subscriptions.provider_subscription_id`  {"key": "subscriptions.provider_subscription_id", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `subscriptions.status`  {"key": "subscriptions.status", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `subscriptions.tier`  {"key": "subscriptions.tier", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `subscriptions.updated_at`  {"key": "subscriptions.updated_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `subscriptions.user_id`  {"key": "subscriptions.user_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `user_interests.created_at`  {"key": "user_interests.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `user_interests.interest_id`  {"key": "user_interests.interest_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `user_interests.user_id`  {"key": "user_interests.user_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}
- `verification_events.created_at`  {"key": "verification_events.created_at", "type": "timestamp with time zone", "default": "now()", "identity": null, "not_null": true, "generated": null}
- `verification_events.document_url`  {"key": "verification_events.document_url", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.extracted_age`  {"key": "verification_events.extracted_age", "type": "integer", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.extracted_first_name`  {"key": "verification_events.extracted_first_name", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.extracted_last_name`  {"key": "verification_events.extracted_last_name", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.id`  {"key": "verification_events.id", "type": "uuid", "default": "gen_random_uuid()", "identity": null, "not_null": true, "generated": null}
- `verification_events.mismatch_reasons`  {"key": "verification_events.mismatch_reasons", "type": "text[]", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.provider`  {"key": "verification_events.provider", "type": "text", "default": "'manual'::text", "identity": null, "not_null": true, "generated": null}
- `verification_events.reviewed_at`  {"key": "verification_events.reviewed_at", "type": "timestamp with time zone", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.reviewed_by`  {"key": "verification_events.reviewed_by", "type": "uuid", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.selfie_url`  {"key": "verification_events.selfie_url", "type": "text", "default": null, "identity": null, "not_null": false, "generated": null}
- `verification_events.status`  {"key": "verification_events.status", "type": "text", "default": null, "identity": null, "not_null": true, "generated": null}
- `verification_events.user_id`  {"key": "verification_events.user_id", "type": "uuid", "default": null, "identity": null, "not_null": true, "generated": null}

**Different:**

- `user_reports.status`
  - default: prod="'open'::text" local="'pending'::text"


## constraints

**Only in production:**

- `user_reports :: CHECK ((status = ANY (ARRAY['open'::text, 'reviewing'::text, 'resolved'::text, 'dismissed'::text])))`  {"key": "user_reports :: CHECK ((status = ANY (ARRAY['open'::text, 'reviewing'::text, 'resolved'::text, 'dismissed'::text])))", "name": "user_reports_status_check", "type": "c", "deferrable": false}

**Only in the local rebuild:**

- `blocks :: CHECK ((blocker_id <> blocked_id))`  {"key": "blocks :: CHECK ((blocker_id <> blocked_id))", "name": "blocks_check", "type": "c", "deferrable": false}
- `blocks :: FOREIGN KEY (blocked_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "blocks :: FOREIGN KEY (blocked_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "blocks_blocked_id_fkey", "type": "f", "deferrable": false}
- `blocks :: FOREIGN KEY (blocker_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "blocks :: FOREIGN KEY (blocker_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "blocks_blocker_id_fkey", "type": "f", "deferrable": false}
- `blocks :: PRIMARY KEY (id)`  {"key": "blocks :: PRIMARY KEY (id)", "name": "blocks_pkey", "type": "p", "deferrable": false}
- `blocks :: UNIQUE (blocker_id, blocked_id)`  {"key": "blocks :: UNIQUE (blocker_id, blocked_id)", "name": "blocks_blocker_id_blocked_id_key", "type": "u", "deferrable": false}
- `interests :: PRIMARY KEY (id)`  {"key": "interests :: PRIMARY KEY (id)", "name": "interests_pkey", "type": "p", "deferrable": false}
- `interests :: UNIQUE (slug)`  {"key": "interests :: UNIQUE (slug)", "name": "interests_slug_key", "type": "u", "deferrable": false}
- `notification_events :: CHECK ((delivery_status = ANY (ARRAY['pending'::text, 'sent'::text, 'failed'::text, 'skipped'::text])))`  {"key": "notification_events :: CHECK ((delivery_status = ANY (ARRAY['pending'::text, 'sent'::text, 'failed'::text, 'skipped'::text])))", "name": "notification_events_delivery_status_check", "type": "c", "deferrable": false}
- `notification_events :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "notification_events :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "notification_events_user_id_fkey", "type": "f", "deferrable": false}
- `notification_events :: PRIMARY KEY (id)`  {"key": "notification_events :: PRIMARY KEY (id)", "name": "notification_events_pkey", "type": "p", "deferrable": false}
- `profile_photos :: CHECK (("position" >= 0))`  {"key": "profile_photos :: CHECK ((\"position\" >= 0))", "name": "profile_photos_position_check", "type": "c", "deferrable": false}
- `profile_photos :: CHECK ((moderation_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))`  {"key": "profile_photos :: CHECK ((moderation_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))", "name": "profile_photos_moderation_status_check", "type": "c", "deferrable": false}
- `profile_photos :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "profile_photos :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "profile_photos_user_id_fkey", "type": "f", "deferrable": false}
- `profile_photos :: PRIMARY KEY (id)`  {"key": "profile_photos :: PRIMARY KEY (id)", "name": "profile_photos_pkey", "type": "p", "deferrable": false}
- `profile_photos :: UNIQUE (user_id, storage_path)`  {"key": "profile_photos :: UNIQUE (user_id, storage_path)", "name": "profile_photos_user_id_storage_path_key", "type": "u", "deferrable": false}
- `profiles :: CHECK ((app_role = ANY (ARRAY['member'::text, 'moderator'::text, 'admin'::text])))`  {"key": "profiles :: CHECK ((app_role = ANY (ARRAY['member'::text, 'moderator'::text, 'admin'::text])))", "name": "profiles_app_role_check", "type": "c", "deferrable": false}
- `profiles :: CHECK ((membership_tier = ANY (ARRAY['free'::text, 'gold'::text, 'platinum'::text])))`  {"key": "profiles :: CHECK ((membership_tier = ANY (ARRAY['free'::text, 'gold'::text, 'platinum'::text])))", "name": "profiles_membership_tier_check", "type": "c", "deferrable": false}
- `profiles :: CHECK ((profile_visibility = ANY (ARRAY['discoverable'::text, 'hidden'::text, 'paused'::text])))`  {"key": "profiles :: CHECK ((profile_visibility = ANY (ARRAY['discoverable'::text, 'hidden'::text, 'paused'::text])))", "name": "profiles_profile_visibility_check", "type": "c", "deferrable": false}
- `profiles :: CHECK ((subscription_status = ANY (ARRAY['none'::text, 'trialing'::text, 'active'::text, 'past_due'::text, 'canceled'::text])))`  {"key": "profiles :: CHECK ((subscription_status = ANY (ARRAY['none'::text, 'trialing'::text, 'active'::text, 'past_due'::text, 'canceled'::text])))", "name": "profiles_subscription_status_check", "type": "c", "deferrable": false}
- `reports :: CHECK ((reporter_id <> reported_id))`  {"key": "reports :: CHECK ((reporter_id <> reported_id))", "name": "reports_check", "type": "c", "deferrable": false}
- `reports :: CHECK ((status = ANY (ARRAY['open'::text, 'reviewing'::text, 'resolved'::text, 'dismissed'::text])))`  {"key": "reports :: CHECK ((status = ANY (ARRAY['open'::text, 'reviewing'::text, 'resolved'::text, 'dismissed'::text])))", "name": "reports_status_check", "type": "c", "deferrable": false}
- `reports :: FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE SET NULL`  {"key": "reports :: FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE SET NULL", "name": "reports_conversation_id_fkey", "type": "f", "deferrable": false}
- `reports :: FOREIGN KEY (reported_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "reports :: FOREIGN KEY (reported_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "reports_reported_id_fkey", "type": "f", "deferrable": false}
- `reports :: FOREIGN KEY (reporter_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "reports :: FOREIGN KEY (reporter_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "reports_reporter_id_fkey", "type": "f", "deferrable": false}
- `reports :: FOREIGN KEY (resolved_by) REFERENCES profiles(id) ON DELETE SET NULL`  {"key": "reports :: FOREIGN KEY (resolved_by) REFERENCES profiles(id) ON DELETE SET NULL", "name": "reports_resolved_by_fkey", "type": "f", "deferrable": false}
- `reports :: PRIMARY KEY (id)`  {"key": "reports :: PRIMARY KEY (id)", "name": "reports_pkey", "type": "p", "deferrable": false}
- `subscriptions :: CHECK ((provider = ANY (ARRAY['stripe'::text, 'revenuecat'::text, 'manual'::text])))`  {"key": "subscriptions :: CHECK ((provider = ANY (ARRAY['stripe'::text, 'revenuecat'::text, 'manual'::text])))", "name": "subscriptions_provider_check", "type": "c", "deferrable": false}
- `subscriptions :: CHECK ((status = ANY (ARRAY['trialing'::text, 'active'::text, 'past_due'::text, 'canceled'::text, 'expired'::text])))`  {"key": "subscriptions :: CHECK ((status = ANY (ARRAY['trialing'::text, 'active'::text, 'past_due'::text, 'canceled'::text, 'expired'::text])))", "name": "subscriptions_status_check", "type": "c", "deferrable": false}
- `subscriptions :: CHECK ((tier = ANY (ARRAY['gold'::text, 'platinum'::text])))`  {"key": "subscriptions :: CHECK ((tier = ANY (ARRAY['gold'::text, 'platinum'::text])))", "name": "subscriptions_tier_check", "type": "c", "deferrable": false}
- `subscriptions :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "subscriptions :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "subscriptions_user_id_fkey", "type": "f", "deferrable": false}
- `subscriptions :: PRIMARY KEY (id)`  {"key": "subscriptions :: PRIMARY KEY (id)", "name": "subscriptions_pkey", "type": "p", "deferrable": false}
- `subscriptions :: UNIQUE (provider, provider_subscription_id)`  {"key": "subscriptions :: UNIQUE (provider, provider_subscription_id)", "name": "subscriptions_provider_provider_subscription_id_key", "type": "u", "deferrable": false}
- `user_interests :: FOREIGN KEY (interest_id) REFERENCES interests(id) ON DELETE CASCADE`  {"key": "user_interests :: FOREIGN KEY (interest_id) REFERENCES interests(id) ON DELETE CASCADE", "name": "user_interests_interest_id_fkey", "type": "f", "deferrable": false}
- `user_interests :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "user_interests :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "user_interests_user_id_fkey", "type": "f", "deferrable": false}
- `user_interests :: PRIMARY KEY (user_id, interest_id)`  {"key": "user_interests :: PRIMARY KEY (user_id, interest_id)", "name": "user_interests_pkey", "type": "p", "deferrable": false}
- `user_reports :: CHECK ((status = ANY (ARRAY['pending'::text, 'open'::text, 'reviewing'::text, 'resolved'::text, 'dismissed'::text])))`  {"key": "user_reports :: CHECK ((status = ANY (ARRAY['pending'::text, 'open'::text, 'reviewing'::text, 'resolved'::text, 'dismissed'::text])))", "name": "user_reports_status_check", "type": "c", "deferrable": false}
- `verification_events :: CHECK ((status = ANY (ARRAY['pending'::text, 'in_review'::text, 'approved'::text, 'rejected'::text])))`  {"key": "verification_events :: CHECK ((status = ANY (ARRAY['pending'::text, 'in_review'::text, 'approved'::text, 'rejected'::text])))", "name": "verification_events_status_check", "type": "c", "deferrable": false}
- `verification_events :: FOREIGN KEY (reviewed_by) REFERENCES profiles(id) ON DELETE SET NULL`  {"key": "verification_events :: FOREIGN KEY (reviewed_by) REFERENCES profiles(id) ON DELETE SET NULL", "name": "verification_events_reviewed_by_fkey", "type": "f", "deferrable": false}
- `verification_events :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`  {"key": "verification_events :: FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE", "name": "verification_events_user_id_fkey", "type": "f", "deferrable": false}
- `verification_events :: PRIMARY KEY (id)`  {"key": "verification_events :: PRIMARY KEY (id)", "name": "verification_events_pkey", "type": "p", "deferrable": false}


## indexes

**Only in the local rebuild:**

- `blocks.blocks_blocker_id_blocked_id_key`  {"key": "blocks.blocks_blocker_id_blocked_id_key", "definition": "CREATE UNIQUE INDEX blocks_blocker_id_blocked_id_key ON public.blocks USING btree (blocker_id, blocked_id)"}
- `blocks.blocks_pkey`  {"key": "blocks.blocks_pkey", "definition": "CREATE UNIQUE INDEX blocks_pkey ON public.blocks USING btree (id)"}
- `blocks.idx_blocks_blocked`  {"key": "blocks.idx_blocks_blocked", "definition": "CREATE INDEX idx_blocks_blocked ON public.blocks USING btree (blocked_id)"}
- `blocks.idx_blocks_blocker`  {"key": "blocks.idx_blocks_blocker", "definition": "CREATE INDEX idx_blocks_blocker ON public.blocks USING btree (blocker_id)"}
- `interests.interests_pkey`  {"key": "interests.interests_pkey", "definition": "CREATE UNIQUE INDEX interests_pkey ON public.interests USING btree (id)"}
- `interests.interests_slug_key`  {"key": "interests.interests_slug_key", "definition": "CREATE UNIQUE INDEX interests_slug_key ON public.interests USING btree (slug)"}
- `messages.idx_messages_recipient_status`  {"key": "messages.idx_messages_recipient_status", "definition": "CREATE INDEX idx_messages_recipient_status ON public.messages USING btree (recipient_id, status, created_at DESC) WHERE (is_deleted = false)"}
- `notification_events.idx_notification_events_user_type`  {"key": "notification_events.idx_notification_events_user_type", "definition": "CREATE INDEX idx_notification_events_user_type ON public.notification_events USING btree (user_id, event_type, created_at DESC)"}
- `notification_events.notification_events_pkey`  {"key": "notification_events.notification_events_pkey", "definition": "CREATE UNIQUE INDEX notification_events_pkey ON public.notification_events USING btree (id)"}
- `profile_photos.idx_profile_photos_moderation`  {"key": "profile_photos.idx_profile_photos_moderation", "definition": "CREATE INDEX idx_profile_photos_moderation ON public.profile_photos USING btree (moderation_status)"}
- `profile_photos.idx_profile_photos_user_position`  {"key": "profile_photos.idx_profile_photos_user_position", "definition": "CREATE INDEX idx_profile_photos_user_position ON public.profile_photos USING btree (user_id, \"position\")"}
- `profile_photos.profile_photos_pkey`  {"key": "profile_photos.profile_photos_pkey", "definition": "CREATE UNIQUE INDEX profile_photos_pkey ON public.profile_photos USING btree (id)"}
- `profile_photos.profile_photos_user_id_storage_path_key`  {"key": "profile_photos.profile_photos_user_id_storage_path_key", "definition": "CREATE UNIQUE INDEX profile_photos_user_id_storage_path_key ON public.profile_photos USING btree (user_id, storage_path)"}
- `profiles.idx_profiles_app_role`  {"key": "profiles.idx_profiles_app_role", "definition": "CREATE INDEX idx_profiles_app_role ON public.profiles USING btree (app_role)"}
- `profiles.idx_profiles_discoverable`  {"key": "profiles.idx_profiles_discoverable", "definition": "CREATE INDEX idx_profiles_discoverable ON public.profiles USING btree (user_type, gender, age, last_active_at DESC) WHERE ((is_active = true) AND (profile_visibility = 'discoverable'::text) AND (deleted_at IS NULL))"}
- `profiles.idx_profiles_membership_tier`  {"key": "profiles.idx_profiles_membership_tier", "definition": "CREATE INDEX idx_profiles_membership_tier ON public.profiles USING btree (membership_tier)"}
- `reports.idx_reports_reported`  {"key": "reports.idx_reports_reported", "definition": "CREATE INDEX idx_reports_reported ON public.reports USING btree (reported_id, created_at DESC)"}
- `reports.idx_reports_status`  {"key": "reports.idx_reports_status", "definition": "CREATE INDEX idx_reports_status ON public.reports USING btree (status, created_at DESC)"}
- `reports.reports_pkey`  {"key": "reports.reports_pkey", "definition": "CREATE UNIQUE INDEX reports_pkey ON public.reports USING btree (id)"}
- `subscriptions.idx_subscriptions_user_status`  {"key": "subscriptions.idx_subscriptions_user_status", "definition": "CREATE INDEX idx_subscriptions_user_status ON public.subscriptions USING btree (user_id, status)"}
- `subscriptions.subscriptions_pkey`  {"key": "subscriptions.subscriptions_pkey", "definition": "CREATE UNIQUE INDEX subscriptions_pkey ON public.subscriptions USING btree (id)"}
- `subscriptions.subscriptions_provider_provider_subscription_id_key`  {"key": "subscriptions.subscriptions_provider_provider_subscription_id_key", "definition": "CREATE UNIQUE INDEX subscriptions_provider_provider_subscription_id_key ON public.subscriptions USING btree (provider, provider_subscription_id)"}
- `user_interests.idx_user_interests_interest`  {"key": "user_interests.idx_user_interests_interest", "definition": "CREATE INDEX idx_user_interests_interest ON public.user_interests USING btree (interest_id)"}
- `user_interests.user_interests_pkey`  {"key": "user_interests.user_interests_pkey", "definition": "CREATE UNIQUE INDEX user_interests_pkey ON public.user_interests USING btree (user_id, interest_id)"}
- `verification_events.idx_verification_events_user_created`  {"key": "verification_events.idx_verification_events_user_created", "definition": "CREATE INDEX idx_verification_events_user_created ON public.verification_events USING btree (user_id, created_at DESC)"}
- `verification_events.verification_events_pkey`  {"key": "verification_events.verification_events_pkey", "definition": "CREATE UNIQUE INDEX verification_events_pkey ON public.verification_events USING btree (id)"}


## functions

**Only in the local rebuild:**

- `can_message_profile(p_sender_id uuid, p_recipient_id uuid)`  {"key": "can_message_profile(p_sender_id uuid, p_recipient_id uuid)", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "boolean", "language": "sql", "security": "DEFINER", "volatility": "s", "body_md5_raw": "e6976901103908b9dcbe232e06ce3b8c", "body_md5_norm": "dc46b2d2de8e9810d1e3bd5909a6ce60"}
- `can_view_profile(p_profile_id uuid)`  {"key": "can_view_profile(p_profile_id uuid)", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "boolean", "language": "sql", "security": "DEFINER", "volatility": "s", "body_md5_raw": "ed656bc206c5bd94a73423d333e13b2f", "body_md5_norm": "bea5d3dd1592a1cc742e50478a89cdeb"}
- `current_app_role()`  {"key": "current_app_role()", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "text", "language": "sql", "security": "DEFINER", "volatility": "s", "body_md5_raw": "5a0c66ca4d420689484f70a7d0864cf4", "body_md5_norm": "22b1a32143d02880388db9a609b4879b"}
- `has_block_between(p_user_a uuid, p_user_b uuid)`  {"key": "has_block_between(p_user_a uuid, p_user_b uuid)", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "boolean", "language": "sql", "security": "DEFINER", "volatility": "s", "body_md5_raw": "b60c68659673d000a5069198d28c4988", "body_md5_norm": "8ffc1ef96b64d77189fcce193573721f"}
- `is_admin()`  {"key": "is_admin()", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "boolean", "language": "sql", "security": "DEFINER", "volatility": "s", "body_md5_raw": "1366f544ee476f40ff8354f1c3aa4f8b", "body_md5_norm": "cd6dbeff8928f3e5df306f21aefe576e"}
- `is_conversation_participant(p_conversation_id uuid, p_user_id uuid)`  {"key": "is_conversation_participant(p_conversation_id uuid, p_user_id uuid)", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "boolean", "language": "sql", "security": "DEFINER", "volatility": "s", "body_md5_raw": "355ab98af130ca59dbb4f06cd1d8a564", "body_md5_norm": "cc45dcee54ece681c0be02ed7ac89e0d"}
- `normalize_message_columns()`  {"key": "normalize_message_columns()", "kind": "f", "owner": "postgres", "config": null, "returns": "trigger", "language": "plpgsql", "security": "INVOKER", "volatility": "v", "body_md5_raw": "98790e30bbc8e5d835f6c517360cfdd7", "body_md5_norm": "3cb821addca536b62357f5179db36bd7"}
- `ordered_match_user_1(p_user_a uuid, p_user_b uuid)`  {"key": "ordered_match_user_1(p_user_a uuid, p_user_b uuid)", "kind": "f", "owner": "postgres", "config": null, "returns": "uuid", "language": "sql", "security": "INVOKER", "volatility": "i", "body_md5_raw": "f6ae2a308997ebe1d00102aaf11646e7", "body_md5_norm": "bbfb208fa7fb854bd510f8983cc52eef"}
- `ordered_match_user_2(p_user_a uuid, p_user_b uuid)`  {"key": "ordered_match_user_2(p_user_a uuid, p_user_b uuid)", "kind": "f", "owner": "postgres", "config": null, "returns": "uuid", "language": "sql", "security": "INVOKER", "volatility": "i", "body_md5_raw": "1e78380c1049407e62e62df6e3eaa054", "body_md5_norm": "33bb85f6eaaa701637b0d9bfb41486b1"}
- `sync_profile_completion_flags()`  {"key": "sync_profile_completion_flags()", "kind": "f", "owner": "postgres", "config": null, "returns": "trigger", "language": "plpgsql", "security": "INVOKER", "volatility": "v", "body_md5_raw": "22a6115624386c15c4897c7f7b46a222", "body_md5_norm": "c49a7f021f74d1e9fa17873e161ed09d"}
- `sync_profile_membership_from_subscription()`  {"key": "sync_profile_membership_from_subscription()", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "trigger", "language": "plpgsql", "security": "DEFINER", "volatility": "v", "body_md5_raw": "66d10bfb3a8b0a9c177fd7446839b711", "body_md5_norm": "5d288f31366aae3880bedf46541a842a"}
- `sync_profile_verification_from_event()`  {"key": "sync_profile_verification_from_event()", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "trigger", "language": "plpgsql", "security": "DEFINER", "volatility": "v", "body_md5_raw": "8af1543305deebc6d7508e5deae0b579", "body_md5_norm": "db0cd875ddda490edfd4ac68665e6bda"}
- `upsert_match_from_like()`  {"key": "upsert_match_from_like()", "kind": "f", "owner": "postgres", "config": ["search_path=\"\""], "returns": "trigger", "language": "plpgsql", "security": "DEFINER", "volatility": "v", "body_md5_raw": "fe44d3337b2d512965fbf3973e4c9f1d", "body_md5_norm": "9f9f8faffe4f0d58cc5337157491dbb3"}

**Different:**

- `block_user(p_blocked_user_id uuid)`
  - body_md5_raw: prod="0cafb73985b83eaaf77b9ca451da42e8" local="a329bd46338cb45000174af8754177a9"
- `deactivate_moderation_reviewer(p_reviewer_id uuid, p_operator_id uuid, p_change_reason text)`
  - body_md5_raw: prod="1790b3f9b3bd29339ccba40225aee3cb" local="52fabbf05b1221682abe6655682a8b67"
- `request_account_deletion(p_reason text, p_source text)`
  - body_md5_raw: prod="af26c863794bc814ee335fd2619056f2" local="0d640b66d8426f291c670ed3e117a0b9"
- `reset_unread_count(p_conversation_id uuid, p_user_id uuid)`
  - body_md5_norm: prod="812512a54044cb2bb84ff27fbac50228" local="d369d024a933de5a945660bc735e5894"
  - body_md5_raw: prod="c9871c6ee9a9c31841382ebb01a83a66" local="904f9b63d7f2301ce7d3e20f6df774ae"
- `review_user_report(p_report_id uuid, p_status text, p_severity text, p_action_taken text, p_reviewer_note text, p_reviewer_id uuid)`
  - body_md5_raw: prod="c55892a850113d2a710f09151206f5a3" local="d399ddf6bd3d0492fe7e2bd69d1957e0"
- `submit_user_report(p_reported_user_id uuid, p_reason text, p_details text, p_conversation_id uuid, p_source text)`
  - body_md5_raw: prod="486fd6acf4553d833a459ff3cb593357" local="cf89302a5ee818d2cc8193dcbb3ce16f"
- `unmatch_user(p_other_user_id uuid)`
  - body_md5_raw: prod="fecdc0177aded2a0b6ad22f99191cc2f" local="d14a17ef654fb6a71034475d10ae5927"
- `update_conversation_on_message()`
  - body_md5_norm: prod="2fe3c3221afaaf2849dfdc5fa2c96197" local="e708132a4a0a3fb052d87326106d73d6"
  - body_md5_raw: prod="58a59a3e9a27220e40997b8a91bf5980" local="b90b6aec9b8c76fdb3152ef2f8cb1a55"
- `upsert_moderation_reviewer(p_reviewer_id uuid, p_display_name text, p_reviewer_role text, p_active boolean, p_operator_id uuid, p_change_reason text)`
  - body_md5_raw: prod="f51cc6d5e913e2c59a2652e8cb35e49a" local="eecee09b020ce956a30e00520d61bbd9"


## relation_grants

**Only in the local rebuild:**

- `blocks -> anon`  {"key": "blocks -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `blocks -> authenticated`  {"key": "blocks -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `blocks -> service_role`  {"key": "blocks -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `interests -> anon`  {"key": "interests -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `interests -> authenticated`  {"key": "interests -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `interests -> service_role`  {"key": "interests -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `notification_events -> anon`  {"key": "notification_events -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `notification_events -> authenticated`  {"key": "notification_events -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `notification_events -> service_role`  {"key": "notification_events -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `profile_photos -> anon`  {"key": "profile_photos -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `profile_photos -> authenticated`  {"key": "profile_photos -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `profile_photos -> service_role`  {"key": "profile_photos -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `reports -> anon`  {"key": "reports -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `reports -> authenticated`  {"key": "reports -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `reports -> service_role`  {"key": "reports -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `subscriptions -> anon`  {"key": "subscriptions -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `subscriptions -> authenticated`  {"key": "subscriptions -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `subscriptions -> service_role`  {"key": "subscriptions -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `user_interests -> anon`  {"key": "user_interests -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `user_interests -> authenticated`  {"key": "user_interests -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `user_interests -> service_role`  {"key": "user_interests -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `verification_events -> anon`  {"key": "verification_events -> anon", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `verification_events -> authenticated`  {"key": "verification_events -> authenticated", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}
- `verification_events -> service_role`  {"key": "verification_events -> service_role", "privileges": "DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE"}


## function_grants

**Only in the local rebuild:**

- `can_message_profile(p_sender_id uuid, p_recipient_id uuid) -> authenticated`  {"key": "can_message_profile(p_sender_id uuid, p_recipient_id uuid) -> authenticated", "privileges": "EXECUTE"}
- `can_message_profile(p_sender_id uuid, p_recipient_id uuid) -> service_role`  {"key": "can_message_profile(p_sender_id uuid, p_recipient_id uuid) -> service_role", "privileges": "EXECUTE"}
- `can_view_profile(p_profile_id uuid) -> authenticated`  {"key": "can_view_profile(p_profile_id uuid) -> authenticated", "privileges": "EXECUTE"}
- `can_view_profile(p_profile_id uuid) -> service_role`  {"key": "can_view_profile(p_profile_id uuid) -> service_role", "privileges": "EXECUTE"}
- `current_app_role() -> authenticated`  {"key": "current_app_role() -> authenticated", "privileges": "EXECUTE"}
- `current_app_role() -> service_role`  {"key": "current_app_role() -> service_role", "privileges": "EXECUTE"}
- `has_block_between(p_user_a uuid, p_user_b uuid) -> authenticated`  {"key": "has_block_between(p_user_a uuid, p_user_b uuid) -> authenticated", "privileges": "EXECUTE"}
- `has_block_between(p_user_a uuid, p_user_b uuid) -> service_role`  {"key": "has_block_between(p_user_a uuid, p_user_b uuid) -> service_role", "privileges": "EXECUTE"}
- `is_admin() -> authenticated`  {"key": "is_admin() -> authenticated", "privileges": "EXECUTE"}
- `is_admin() -> service_role`  {"key": "is_admin() -> service_role", "privileges": "EXECUTE"}
- `is_conversation_participant(p_conversation_id uuid, p_user_id uuid) -> authenticated`  {"key": "is_conversation_participant(p_conversation_id uuid, p_user_id uuid) -> authenticated", "privileges": "EXECUTE"}
- `is_conversation_participant(p_conversation_id uuid, p_user_id uuid) -> service_role`  {"key": "is_conversation_participant(p_conversation_id uuid, p_user_id uuid) -> service_role", "privileges": "EXECUTE"}
- `normalize_message_columns() -> authenticated`  {"key": "normalize_message_columns() -> authenticated", "privileges": "EXECUTE"}
- `normalize_message_columns() -> service_role`  {"key": "normalize_message_columns() -> service_role", "privileges": "EXECUTE"}
- `ordered_match_user_1(p_user_a uuid, p_user_b uuid) -> authenticated`  {"key": "ordered_match_user_1(p_user_a uuid, p_user_b uuid) -> authenticated", "privileges": "EXECUTE"}
- `ordered_match_user_1(p_user_a uuid, p_user_b uuid) -> service_role`  {"key": "ordered_match_user_1(p_user_a uuid, p_user_b uuid) -> service_role", "privileges": "EXECUTE"}
- `ordered_match_user_2(p_user_a uuid, p_user_b uuid) -> authenticated`  {"key": "ordered_match_user_2(p_user_a uuid, p_user_b uuid) -> authenticated", "privileges": "EXECUTE"}
- `ordered_match_user_2(p_user_a uuid, p_user_b uuid) -> service_role`  {"key": "ordered_match_user_2(p_user_a uuid, p_user_b uuid) -> service_role", "privileges": "EXECUTE"}
- `sync_profile_completion_flags() -> authenticated`  {"key": "sync_profile_completion_flags() -> authenticated", "privileges": "EXECUTE"}
- `sync_profile_completion_flags() -> service_role`  {"key": "sync_profile_completion_flags() -> service_role", "privileges": "EXECUTE"}
- `sync_profile_membership_from_subscription() -> authenticated`  {"key": "sync_profile_membership_from_subscription() -> authenticated", "privileges": "EXECUTE"}
- `sync_profile_membership_from_subscription() -> service_role`  {"key": "sync_profile_membership_from_subscription() -> service_role", "privileges": "EXECUTE"}
- `sync_profile_verification_from_event() -> authenticated`  {"key": "sync_profile_verification_from_event() -> authenticated", "privileges": "EXECUTE"}
- `sync_profile_verification_from_event() -> service_role`  {"key": "sync_profile_verification_from_event() -> service_role", "privileges": "EXECUTE"}
- `upsert_match_from_like() -> authenticated`  {"key": "upsert_match_from_like() -> authenticated", "privileges": "EXECUTE"}
- `upsert_match_from_like() -> service_role`  {"key": "upsert_match_from_like() -> service_role", "privileges": "EXECUTE"}


## policies

**Only in production:**

- `public.user_reports :: Users can create own reports`  {"cmd": "INSERT", "key": "public.user_reports :: Users can create own reports", "qual": null, "roles": ["authenticated"], "permissive": "PERMISSIVE", "with_check": "((reporter_id = ( SELECT auth.uid() AS uid)) AND (reporter_id <> reported_user_id))"}
- `storage.objects :: Users can delete own chat images`  {"cmd": "DELETE", "key": "storage.objects :: Users can delete own chat images", "qual": "((bucket_id = 'chat-images'::text) AND (owner = ( SELECT auth.uid() AS uid)))", "roles": ["authenticated"], "permissive": "PERMISSIVE", "with_check": null}

**Only in the local rebuild:**

- `public.blocks :: Users manage their blocks`  {"cmd": "ALL", "key": "public.blocks :: Users manage their blocks", "qual": "((auth.uid() = blocker_id) OR is_admin())", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "((auth.uid() = blocker_id) OR is_admin())"}
- `public.interests :: Everyone can view interests`  {"cmd": "SELECT", "key": "public.interests :: Everyone can view interests", "qual": "true", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `public.messages :: Users can update message status or soft delete`  {"cmd": "UPDATE", "key": "public.messages :: Users can update message status or soft delete", "qual": "((auth.uid() = sender_id) OR (auth.uid() = recipient_id))", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "((auth.uid() = sender_id) OR (auth.uid() = recipient_id))"}
- `public.notification_events :: Users view own notifications`  {"cmd": "SELECT", "key": "public.notification_events :: Users view own notifications", "qual": "((auth.uid() = user_id) OR is_admin())", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `public.profile_photos :: Users manage own profile photos`  {"cmd": "ALL", "key": "public.profile_photos :: Users manage own profile photos", "qual": "((auth.uid() = user_id) OR is_admin())", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "((auth.uid() = user_id) OR is_admin())"}
- `public.profile_photos :: Users view approved profile photos`  {"cmd": "SELECT", "key": "public.profile_photos :: Users view approved profile photos", "qual": "((user_id = auth.uid()) OR is_admin() OR ((moderation_status = 'approved'::text) AND can_view_profile(user_id)))", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `public.profiles :: Authenticated users can view safe profiles`  {"cmd": "SELECT", "key": "public.profiles :: Authenticated users can view safe profiles", "qual": "can_view_profile(id)", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `public.reports :: Admins resolve reports`  {"cmd": "UPDATE", "key": "public.reports :: Admins resolve reports", "qual": "is_admin()", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "is_admin()"}
- `public.reports :: Users can create reports`  {"cmd": "INSERT", "key": "public.reports :: Users can create reports", "qual": null, "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "(auth.uid() = reporter_id)"}
- `public.reports :: Users can view own reports and admins view all`  {"cmd": "SELECT", "key": "public.reports :: Users can view own reports and admins view all", "qual": "((auth.uid() = reporter_id) OR is_admin())", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `public.subscriptions :: Admins manage subscriptions`  {"cmd": "ALL", "key": "public.subscriptions :: Admins manage subscriptions", "qual": "is_admin()", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "is_admin()"}
- `public.subscriptions :: Users view own subscriptions`  {"cmd": "SELECT", "key": "public.subscriptions :: Users view own subscriptions", "qual": "((auth.uid() = user_id) OR is_admin())", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `public.user_interests :: Users manage own interests`  {"cmd": "ALL", "key": "public.user_interests :: Users manage own interests", "qual": "(auth.uid() = user_id)", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "(auth.uid() = user_id)"}
- `public.verification_events :: Admins review verification events`  {"cmd": "UPDATE", "key": "public.verification_events :: Admins review verification events", "qual": "is_admin()", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "is_admin()"}
- `public.verification_events :: Users submit verification events`  {"cmd": "INSERT", "key": "public.verification_events :: Users submit verification events", "qual": null, "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "(auth.uid() = user_id)"}
- `public.verification_events :: Users view own verification events`  {"cmd": "SELECT", "key": "public.verification_events :: Users view own verification events", "qual": "((auth.uid() = user_id) OR is_admin())", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `storage.objects :: Anyone can view profile photos`  {"cmd": "SELECT", "key": "storage.objects :: Anyone can view profile photos", "qual": "(bucket_id = 'profile-photos'::text)", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `storage.objects :: Conversation participants can delete chat images`  {"cmd": "DELETE", "key": "storage.objects :: Conversation participants can delete chat images", "qual": "((bucket_id = 'chat-images'::text) AND is_conversation_participant(((storage.foldername(name))[1])::uuid, auth.uid()))", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `storage.objects :: Conversation participants can upload chat images`  {"cmd": "INSERT", "key": "storage.objects :: Conversation participants can upload chat images", "qual": null, "roles": ["public"], "permissive": "PERMISSIVE", "with_check": "((bucket_id = 'chat-images'::text) AND (auth.role() = 'authenticated'::text) AND is_conversation_participant(((storage.foldername(name))[1])::uuid, auth.uid()))"}
- `storage.objects :: Conversation participants can view chat images`  {"cmd": "SELECT", "key": "storage.objects :: Conversation participants can view chat images", "qual": "((bucket_id = 'chat-images'::text) AND is_conversation_participant(((storage.foldername(name))[1])::uuid, auth.uid()))", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}
- `storage.objects :: Users can update own profile photos`  {"cmd": "UPDATE", "key": "storage.objects :: Users can update own profile photos", "qual": "((bucket_id = 'profile-photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text))", "roles": ["public"], "permissive": "PERMISSIVE", "with_check": null}


## triggers

**Only in the local rebuild:**

- `public.likes :: upsert_match_after_like`  {"key": "public.likes :: upsert_match_after_like", "enabled": "O", "definition": "CREATE TRIGGER upsert_match_after_like AFTER INSERT OR UPDATE OF is_match, matched_at ON public.likes FOR EACH ROW EXECUTE FUNCTION upsert_match_from_like()"}
- `public.messages :: normalize_message_before_write`  {"key": "public.messages :: normalize_message_before_write", "enabled": "O", "definition": "CREATE TRIGGER normalize_message_before_write BEFORE INSERT OR UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION normalize_message_columns()"}
- `public.profiles :: sync_profile_completion_before_write`  {"key": "public.profiles :: sync_profile_completion_before_write", "enabled": "O", "definition": "CREATE TRIGGER sync_profile_completion_before_write BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION sync_profile_completion_flags()"}
- `public.subscriptions :: sync_profile_membership_after_subscription`  {"key": "public.subscriptions :: sync_profile_membership_after_subscription", "enabled": "O", "definition": "CREATE TRIGGER sync_profile_membership_after_subscription AFTER INSERT OR UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION sync_profile_membership_from_subscription()"}
- `public.verification_events :: sync_profile_verification_after_event`  {"key": "public.verification_events :: sync_profile_verification_after_event", "enabled": "O", "definition": "CREATE TRIGGER sync_profile_verification_after_event AFTER INSERT OR UPDATE ON public.verification_events FOR EACH ROW EXECUTE FUNCTION sync_profile_verification_from_event()"}


## migration_history

**Only in the local rebuild:**

- `05`  {"key": "05", "name": "restore_archived_profile_message_columns"}
- `20261120090000`  {"key": "20261120090000", "name": "harden_legacy_security_definer_helpers"}

**Different:**

- `04`
  - name: prod="production_security_hardening" local="production_core_hardening"

