# Schema comparison: does the repo match production?

Date: 2026-12-03. Scope: PM_App Supabase project `prxykmkexfovbiatylue` (production)
compared with a local database rebuilt from PR #28 (`kirk/migration-rebuild-fixes`
at `d9ef28c` plus the `clear_verification_submission` fix in this commit; it
includes main up to #34, so PR #29's two migrations are in it; PR #30, #31 and #32
are not).

## Short answer

- **The rebuild does not match production yet.** The two databases agree on every
  object production has, except for 2 function bodies, 1 column default + check, and
  2 policies. But the rebuild also creates a large set of objects production does not
  have (8 tables, 13 functions, 21 policies, 5 triggers, 11 profile columns), and some
  of them make a rebuilt database **more permissive** than production.
- **Root cause of almost all of it:** production's migration `04` is
  `production_security_hardening` (the file now in `supabase/archived_migrations/`),
  but the repo's `04` is `04_production_core_hardening.sql`. A rebuild runs a
  different file from the one production ran.
- **PR #29 is applied in production.** Both of its migrations are recorded in
  production's migration history and their effects are live (see section 3). I did
  not apply them by hand, so unless someone else with production access did, merging
  to `main` applied them automatically.
- **If PR #28 is merged and auto-applied, production does not change.** Its two new
  migrations are no-ops on production (checked object by object, section 4).
- **New finding, now fixed in PR #28:** `clear_verification_submission()` failed
  in a rebuilt database (stray `DECLARE` lines copied from `submit_user_report`).
  After removing them the rebuilt body is byte-for-byte the production body.

## 1. Method

1. `catalog_queries.sql`: one read-only `SELECT` over the system catalogs (no app
   rows, no auth rows, function bodies only as md5). 18 sections: tables, columns,
   constraints, indexes, views, functions (security, `search_path`, owner, body md5),
   table/column/function grants for PUBLIC, anon, authenticated, service_role,
   default privileges, RLS flags, policies (public + `storage.objects`), triggers
   (public, plus auth/storage triggers that call public functions), enums,
   extensions, storage buckets, Realtime publication, migration history.
2. Production: run in the Supabase SQL Editor, saved as `production_catalog.csv`.
   Nothing was written to production; no passwords or service keys were used.
3. Local: `supabase start` (CLI 3.4.0, Postgres 17.12) on a copy of `supabase/` from
   `d9ef28c` plus the H1 fix. All 41 migrations applied without errors;
   `04_safety_smoke_test.sql` and `05_release_preflight_audit.sql` PASS. Saved as
   `local_catalog.csv`.
4. `diff_catalogs.py production_catalog.csv local_catalog.csv > diff.md` (full
   item-by-item list). Both CSVs were scanned for email addresses: none found.
5. Differing function bodies were traced by hashing the candidate source text
   locally inside a rolled-back transaction and comparing it with production's hash.

## 2. Summary of the diff

| Section | Prod | Rebuild | Same | Prod only | Rebuild only | Differ |
|---|---:|---:|---:|---:|---:|---:|
| relations (tables/views) | 18 | 26 | 18 | 0 | 8 | 0 |
| columns | 208 | 285 | 207 | 0 | 77 | 1 |
| constraints | 81 | 120 | 80 | 1 | 40 | 0 |
| indexes | 59 | 85 | 59 | 0 | 26 | 0 |
| views | 1 | 1 | 1 | 0 | 0 | 0 |
| functions | 38 | 51 | 29 | 0 | 13 | 9 (7 whitespace only) |
| relation grants | 30 | 54 | 30 | 0 | 24 | 0 |
| column grants | 38 | 38 | 38 | 0 | 0 | 0 |
| function grants | 63 | 89 | 63 | 0 | 26 | 0 |
| default privileges | 17 | 17 | 17 | 0 | 0 | 0 |
| policies | 31 | 50 | 29 | 2 | 21 | 0 |
| triggers | 6 | 11 | 6 | 0 | 5 | 0 |
| storage buckets | 3 | 3 | 3 | 0 | 0 | 0 |
| enums / Realtime tables | 0 | 0 | - | - | - | - |
| extensions | 5 | 5 | 4 | 0 | 0 | 1 (version) |
| migration history | 39 | 41 | 38 | 0 | 2 | 1 (name of `04`) |

Matches fully: every production table's RLS flags, all 38 column grants, all
production function grants and `search_path` settings (all production SECURITY
DEFINER functions use `search_path=""`), the `discoverable_profiles` view
(definition, `security_invoker=false`, grants), storage buckets, default privileges.

## 3. Does merging to `main` apply migrations to production?

Evidence from production's `supabase_migrations.schema_migrations` and catalog:

| PR #29 migration | In prod history | Effect live in prod |
|---|---|---|
| `20261121090000_revoke_view_write_privileges` | yes | yes: `authenticated` has only `SELECT` on `discoverable_profiles` (before #29 it had all 7 privileges) |
| `20261121091000_revoke_reset_unread_count_execute` | yes | yes: no `authenticated`/`anon`/PUBLIC EXECUTE on `reset_unread_count` |

So PR #29 reached production. The repo's GitHub Actions never push migrations
(`pm-app-ci.yml` only runs `db push --dry-run`, and only on manual dispatch), so
it was either the **Supabase GitHub integration** or **someone applying it by hand**.
I (Kirk) did not apply them by hand, which leaves the integration as the likely path unless someone else with production access did.

To confirm it (either is enough):
- Dashboard > Project Settings > Integrations > GitHub: check whether "Deploy to
  production" is on for `main`.
- Or run the optional query in section 7 (shows who recorded each PR #29 version,
  emails masked).

Also note: production's last recorded version is `999`, and `05` /
`20261120090000` sort before it. The CLI normally refuses to push migrations older
than the latest remote one unless `--include-all` is used, yet `20261121090000`
(also older than `999`) did get applied. Whatever applies migrations to production
therefore accepts out-of-order versions.

## 4. What PR #28 would do to production if it is auto-applied

| PR #28 change | Effect on production |
|---|---|
| New `05_restore_archived_profile_message_columns.sql` (18 `ADD COLUMN IF NOT EXISTS`) | **No-op.** All 18 columns already exist in production with the same types/defaults. |
| New `20261120090000_harden_legacy_security_definer_helpers.sql` (`ALTER FUNCTION ... SET search_path = ''` for 11 functions, skipped if missing; revoke on `update_conversation_on_message`) | **No-op.** Only 2 of the 11 exist in production (`reset_unread_count`, `update_conversation_on_message`); both already have `search_path=""`, and the trigger function already has no EXECUTE for PUBLIC/anon/authenticated. The other 9 are skipped. |
| Edits to already-applied `20260611144000_final_release_security_hardening.sql` (`submit_user_report` DECLARE vars added; stray vars removed from `clear_verification_submission`) | **Not re-run** (version already recorded). Production's `submit_user_report` and `clear_verification_submission` already match the fixed bodies (md5 equal). |

## 5. Every difference, ranked

Legend: **Fixed by #28** = PR #28 closes it. **Repo-only fix** = fixable in the repo
without changing production. **Changes prod** = the fix would alter production.
**Needs Duane** = live-only or a decision; nothing was deleted.

### High

**H1. `clear_verification_submission()` was broken in a rebuild. Fixed in PR #28.**
Repo: `20260611144000` declares `v_reason`, `v_details`, `v_source`, `v_report_id`
from `p_reason`, `p_details`, `p_source`, which this function does not have (copied
from `submit_user_report`; on main since #2, not from #28). Calling it in the
rebuild fails: `column "p_reason" does not exist`. Production's body equals the repo
body **without those 4 lines** (md5 verified). Impact after a restore: users cannot
clear a verification submission.
Status: **fixed by #28** (repo-only fix): the 4 lines are removed from
`20260611144000`, the same approach #28 already uses for `submit_user_report`.
After the fix, calling the function in the rebuild works, and its body md5 (raw and
normalized) equals production's.

**H2. A rebuild runs the wrong `04` and ends up more open than production.**
Production history: `04 = production_security_hardening` (archived file). Repo:
`04_production_core_hardening.sql`. Everything below exists only in the rebuild, and
all of it traces to that file:
- 8 tables: `blocks`, `interests`, `notification_events`, `profile_photos`,
  `reports`, `subscriptions`, `user_interests`, `verification_events` (66 columns,
  35 constraints, 22 indexes). RLS is on, but `anon` and `authenticated` get full
  `SELECT/INSERT/UPDATE/DELETE/TRUNCATE/...` table grants (24 grant rows).
- 11 `profiles` columns: `anonymous_mode`, `app_role`, `deleted_at`,
  `membership_tier`, `nationality`, `profile_visibility`, `revenuecat_app_user_id`,
  `show_distance`, `show_read_receipts`, `stripe_customer_id`,
  `subscription_status`, plus 4 CHECK constraints and 4 indexes
  (`idx_profiles_app_role`, `idx_profiles_discoverable`,
  `idx_profiles_membership_tier`, `idx_messages_recipient_status`).
- 13 functions (`can_message_profile`, `can_view_profile`, `current_app_role`,
  `has_block_between`, `is_admin`, `is_conversation_participant`,
  `normalize_message_columns`, `ordered_match_user_1/2`,
  `sync_profile_completion_flags`, `sync_profile_membership_from_subscription`,
  `sync_profile_verification_from_event`, `upsert_match_from_like`), each with
  `authenticated` EXECUTE (26 grant rows; DEFINER ones get `search_path=""` from #28).
- 5 triggers: `likes.upsert_match_after_like`,
  `messages.normalize_message_before_write`,
  `profiles.sync_profile_completion_before_write`, and two on the extra tables.
  The `likes`, `messages` and `profiles` triggers change behaviour on core tables.
- 21 policies, including ones that widen access compared with production:
  `storage.objects "Anyone can view profile photos"` (role `public`),
  `profiles "Authenticated users can view safe profiles"`,
  `messages "Users can update message status or soft delete"`, and participant-based
  chat-image policies that replace production's owner-based ones.
Impact: a restore from the repo is a different, more permissive app database.
Status: not fixed by #28 (#28 only hardens the functions' `search_path`). Production
is not affected (version `04` is recorded, so it never re-runs). **Repo-only fix,
needs Duane**: decide whether the repo's `04` should become what production actually
ran (the archived file) or be neutralised, then re-run this comparison.

### Medium

**M1. `reset_unread_count` and `update_conversation_on_message` bodies differ.**
Production bodies = the archived `04_production_security_hardening.sql` versions
(md5 verified). The rebuild has the older `03_add_conversations_table.sql` versions:
- `reset_unread_count`: production checks `auth.uid()` and only resets the caller's
  own count in conversations they belong to; the rebuild has no caller check. (Since
  #29 only `service_role` can execute it, so exposure is small.)
- `update_conversation_on_message`: production sets
  `last_message_text = COALESCE(NEW.text, NEW.content, '')`; the rebuild uses
  `NEW.text`, so inbox previews go blank for messages that only set `content`.
Status: not fixed by #28. **Repo-only fix**: a migration that `CREATE OR REPLACE`s
both with the production bodies (identical text, so a no-op on production apart from
being recorded). Recommended: add to PR #28 or a follow-up.

**M2. `user_reports.status`: default `'open'` in production, `'pending'` in the rebuild.**
Production's table was created by the archived `04` (`DEFAULT 'open'`, CHECK without
`'pending'`); in the rebuild `20260610090000` creates it with `DEFAULT 'pending'`.
`submit_user_report` inserts without a status, and its "existing open report" check
and the partial index `idx_user_reports_open_report_dedupe` only look at
`status IN ('pending','reviewing')`. In production new reports are `'open'`, so
**the duplicate-report check never matches in production**. This is a production
behaviour gap, not only a rebuild gap.
Status: unrelated to #28. **Changes prod, needs Duane**: either align production
(new migration: default `'pending'`, CHECK including `'pending'`, maybe treat
`'open'` as pending) or align the code to `'open'`.

### Low

**L1. Policy only in production: `user_reports "Users can create own reports"` (INSERT).**
`20260611144000` drops it, yet it is live while that version is recorded, so it was
re-added or the applied text differed. Inert today: `authenticated` has no INSERT
grant on `user_reports` in production (reports go through `submit_user_report`).
**Live-only, needs Duane** (drop in a migration or document). Not deleted.

**L2. Policy only in production: `storage.objects "Users can delete own chat images"`
(owner-based DELETE on `chat-images`).** The repo's `04_production_core_hardening`
drops it and adds participant-based policies instead, so a rebuild lacks it.
**Live-only, needs Duane.** Not deleted.

**L3. Migration history name for `04` differs** (`production_security_hardening` vs
`production_core_hardening`). The CLI matches on version only, so it causes no error;
it is the marker for H2/M1. PR #28 adds `05` and `20261120090000`, which production
does not have yet (no-ops, see section 4).

### None (informational)

- 7 functions differ only in whitespace / line endings (normalized md5 equal):
  `block_user`, `deactivate_moderation_reviewer`, `request_account_deletion`,
  `review_user_report`, `submit_user_report`, `unmatch_user`,
  `upsert_moderation_reviewer`.
- Postgres 17.11 (prod) vs 17.12 (local); `supabase_vault` 0.3.1 vs 0.3.2. Platform
  versions, not managed by migrations.

## 6. Recommended next steps

1. Duane: confirm the GitHub integration setting (section 3) before merging #28.
2. Kirk: H1 is done in PR #28. M1 can follow as a small migration with the
   production bodies, then re-run this comparison.
3. Duane: decide H2 (what the repo's `04` should be) and M2 (report status), and
   whether to drop the live-only policies L1/L2. Each of those changes production or
   restore behaviour, so they belong in their own reviewed PRs.

## 7. Optional follow-up query (read-only)

Shows who or what recorded the PR #29 versions, with any email masked:

```sql
SELECT m.version,
       regexp_replace(coalesce(to_jsonb(m) ->> 'created_by', '(no created_by column)'),
                      '[^@\s]+@[^@\s]+', '<email>', 'g') AS created_by
FROM supabase_migrations.schema_migrations m
WHERE m.version IN ('20261121090000', '20261121091000');
```

## Files

- `catalog_queries.sql`: the snapshot query (read-only).
- `production_catalog.csv`, `local_catalog.csv`: the two snapshots (schema only).
- `diff_catalogs.py`, `diff.md`: the comparison script and its full output.
