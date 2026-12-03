# Ticket #46: server-side photo checks (evidence)

Date: 2026-11-21 (updated 2026-12-04 after Sir Duane's review)
Owner: Kirk Gamo. Reviewer: Duane Vargas.
Scope: closed beta. Nothing here was run against production (`prxykmkexfovbiatylue`).
All proof ran on a local Supabase stack (CLI 3.2.0, Postgres 17, storage-api v1.96.0, edge-runtime v1.79.1),
built from `main` + PR #28 (rebuild fixes, needed for a clean local rebuild) + this branch.
Re-run on 2026-12-04 after merging `main` (#24-#34) and adding PR #30's local migration (commits 10c2d01, 1b477f6).

## 1. Shared photo rules

| Rule | Value | Where it is enforced on the server |
|---|---|---|
| Max size | 10 MB = 10485760 bytes per photo | Edge Function (Content-Length + streamed byte count), bucket `file_size_limit` |
| Types | JPEG, PNG, WebP, HEIC (`image/jpeg`, `image/png`, `image/webp`, `image/heic`) | Edge Function (magic bytes, not the declared type), bucket `allowed_mime_types` |
| EXIF / GPS | removed on ingest | Edge Function (`supabase/functions/_shared/photoMetadata.ts`) |
| Links | private bucket, signed URL, 1 hour (same as chat images) | bucket `public = false`, Storage SELECT policy, client `profilePhotoUrls.ts` |

Declared types the function accepts as input: the four above plus `image/jpg`, `image/heif` and
`application/octet-stream`. The stored type always comes from the file bytes. HEIF/HEIC is stored as
`image/heic` with a `.heic` extension.

Client caps are Belle's mobile task (they are still 6 MB at `fc903cc`). The server does not depend on them.

## 2. What changed

- `supabase/migrations/20261121120000_private_profile_photos.sql`
  - `profile-photos`: `public = false`, `file_size_limit = 10485760`, `allowed_mime_types` = the four types.
  - Drops every PERMISSIVE storage policy that names `profile-photos` (known names plus any drift, for example
    `Anyone can view profile photos` / `Users can update own profile photos` from `04_production_core_hardening.sql`,
    which a local rebuild creates). RESTRICTIVE policies (PR #30's upload rate limit) are kept.
  - Members can no longer INSERT or UPDATE objects in `profile-photos`. The Edge Function is the only writer.
  - `Users can delete own profile photos` (own folder) is recreated.
  - `Members can view visible profile photos` (SELECT, authenticated) uses `public.can_view_profile_photo(name)`:
    own photos; or a photo that is listed in the owner's `profiles.photos` when the owner is discoverable
    (active + verified + `profile_visible`, same as `discoverable_profiles`) or a mutual match (same as
    `get_user_conversations`); never across a block either way.
  - `public.profile_photo_storage_path(text)`: path / public URL / signed URL to a storage path, or NULL.
  - `public.claim_profile_photo_ingest(uuid)` (service role only): upload limit per member, 20 per hour and
    40 per day (both `storage_upload:profile-photos` rows in PR #30's `rate_limit_rules`). See "Upload limit" below.
  - Trigger `enforce_profile_photo_paths` on `profiles.photos` (client writes only): every entry must be in the
    member's own folder, at most 6, a newly added path must exist as an object, and entries are stored as paths.
    Service role / SQL editor writes are not checked.
  - New functions: 4 (`profile_photo_storage_path`, `can_view_profile_photo`, `claim_profile_photo_ingest`,
    `enforce_profile_photo_paths`), all `search_path = ''`, anon has no EXECUTE.
- `supabase/functions/profile-photo-ingest/index.ts` (+ `config.toml`: `verify_jwt = true`)
  - POST raw image bytes. Checks sign-in, size, real type, strips metadata (fails closed), rate limit, then stores
    `<user id>/<ms timestamp>-<uuid>.<jpg|png|webp|heic>` with the service role and returns `{ path }`.
  - Errors: 401 not signed in, 413 too large, 415 type not allowed, 422 cannot be processed safely, 429 rate limited.
- `supabase/functions/_shared/photoMetadata.ts`: dependency-free sniff + strip (no re-encode, see section 3).
- App: `src/features/profile/api/profilePhotoUrls.ts` is the one read path. Discover, Likes, Matches, match
  modal, Messages, the profile screen, Edit Profile and account setup all go through it.
  `uploadProfilePhoto` calls the Edge Function. Writes store paths.
- `supabase/manual-repair-scripts/20261121_rewrite_profile_photo_urls_to_paths.sql`: one-time URL to path rewrite.
- `scripts/backfill-profile-photo-metadata.mjs`: one-time EXIF strip for photos uploaded before this PR.
- `supabase/functions/ocr/index.ts`: document cap is now **1 MB** (OCR.space free plan limit per file; Sir Duane
  to confirm the plan). Over 1 MB → 413 `{"error": "The ID photo is too large to read. Use a photo under 1 MB.",
  "code": "document_too_large", "max_bytes": 1048576}`; empty file → 400. `src/services/ocrService.ts` uses the
  same 1 MB pre-check and shows that message on 413 (it used to say "Try a clearer photo").
  **The phone must shrink ID photos below 1 MB before OCR** (Kirk to agree with Belle; today a full-size phone
  photo is usually 2-5 MB and will get this message).

### Upload limit (with PR #30)

One counting method: **the claim function records one event per upload.**

- `profile-photo-ingest` calls `claim_profile_photo_ingest(user)` once per upload, after the size, type and
  metadata checks and right before the file is stored.
- With PR #30 applied, the claim takes PR #30's per-member lock, runs `assert_rate_limit_available` (which loops over
  every enabled `storage_upload:profile-photos` rule: 3600 s / 20 and 86400 s / 40), and on success inserts one
  `storage_upload:profile-photos` row in `public.rate_limit_events`. Over a limit it returns
  `{"allowed": false, "action", "limit", "window_seconds", "retry_after_seconds"}` and the function answers 429 with
  `Retry-After`.
- No double count: the function stores the file with the service role, so the `storage.objects` row has no
  `owner_id`. PR #30's AFTER INSERT trigger `rate_limit_storage_upload` skips rows without an owner, and PR #30's
  RESTRICTIVE INSERT policy only applies to the `authenticated` role. Members have no INSERT policy on this bucket.
- Deleting a photo does not free quota (events stay). If the storage write fails after the claim, that try still
  counts (fails closed).
- `consume_rate_limit` is not used because it reads `auth.uid()`, which is empty when the function calls with the
  service role.
- If this PR were applied without PR #30, the claim falls back to counting the member's files with the same
  20/hour and 40/day. Once PR #30's tables exist the claim switches to events on its own (no redeploy).

## 3. How EXIF / GPS is removed (and why not re-encode)

Supabase Free Edge Functions have a 2 s CPU limit, and we do not use paid image transforms. Decoding and re-encoding
a 12 MP phone photo (HEIC in particular) does not fit reliably. So the function removes the metadata containers
without touching the image data:

| Format | Removed | Kept |
|---|---|---|
| JPEG | APP1 (EXIF, XMP), APP2 MPF, APP3-APP13, APP15, COM, everything after the first EOI (extra preview/depth/gain-map images with their own EXIF) | APP0 JFIF, APP2 ICC profile, APP14 Adobe, image data. If Orientation was not 1, a new 34-byte EXIF block with only Orientation is written back so the photo does not turn sideways. |
| PNG | `eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, data after `IEND` | everything else |
| WebP | `EXIF`, `XMP ` chunks; VP8X EXIF/XMP flags cleared; RIFF size fixed; trailing data | image, alpha, ICC, animation chunks |
| HEIC | every Exif item is overwritten in place with an empty EXIF block (0 tags) + zero bytes; every XMP item (`mime` `application/rdf+xml`) with zero bytes. File size and byte offsets do not change. | image items; orientation (it lives in `irot`/`imir`, not EXIF). Output stays HEIC. HEIC sequences (`msf1`/`hevc`) and AVIF are rejected. |

After stripping, the function re-scans the output and refuses the upload (422) if any metadata block is left.
HEIC note for Belle: the server keeps HEIC as HEIC (`image/heic`, `.heic`). Browsers other than Safari cannot show
HEIC, so the app should keep converting to JPEG on the phone before upload where it can.

## 4. Local proof

Results: [proof-local.out](proof-local.out) (22/22), [rate-limit-local.out](rate-limit-local.out) (13/13),
[heic-real-iphone-local.out](heic-real-iphone-local.out), [ocr-local.out](ocr-local.out), [db-tests-local.out](db-tests-local.out),
[backfill-local.out](backfill-local.out), [url-rewrite-local.out](url-rewrite-local.out).
Test photos: 640x480, fake Manila GPS 14.5994 N, 120.9775 E, made with `sharp` ([make-fixtures.cjs](make-fixtures.cjs)).
GPS was read back with `exifr` 7.1.3 (independent of our stripper).

| Check | Result |
|---|---|
| Bucket | `public=false`, `file_size_limit=10485760`, MIME = 4 types |
| 11 MB JPEG | 413 `too_large` |
| `image/gif` | 415 `unsupported_type`; GIF bytes sent as `image/jpeg` also 415 (magic bytes) |
| No sign-in | 401 |
| Direct member upload to `profile-photos` (around the function) | `new row violates row-level security policy` |
| GPS JPEG / PNG / WebP | GPS before 14.5994,120.9775, after none; still decodes 640x480; JPEG orientation 6 kept |
| Old public URL after the flip | 400 `Bucket not found` |
| `profiles.photos` | old public URL saved as a path; other member's path, missing object and external URL rejected (`Invalid profile photo`) |
| Signing | discoverable owner: viewer gets a link that loads (200 image/jpeg); photo not on the profile, blocked member, hidden profile without match: `Object not found`; hidden profile with mutual match: allowed; owner: allowed |
| Expiry | 3-second signed URL: 200, then after 6 s 400 `InvalidJWT` (`"exp" claim timestamp check failed`) |
| Delete own photo | works |
| Upload limit with PR #30 | 20 uploads → 200, 21st → 429 (`Retry-After` ~3600, 1-hour rule); 30 events from 2 h ago + 10 uploads → 200, next → 429 (`Retry-After` 79200, 1-day rule, only 10 in the hour); exactly 1 event per upload (20 events / 20 files, 40 / 30+10), stored files have `owner_id` null so PR #30's trigger adds nothing; deleting a photo does not free quota; members cannot call the claim |
| Real iPhone HEIC (3024x4032, 1.35 MB) | 200 in 229 ms, stored as `image/heic` `.heic`; GPS and 58 tags before, 0 tags after; only the Exif/XMP item bytes changed. The photo is not committed (it shows people) |
| OCR cap | 1 MB + 1 byte → 413 `The ID photo is too large to read. Use a photo under 1 MB.`; empty → 400 |
| 04 safety smoke test / 05 preflight | PASS / PASS on the rebuilt DB |
| Backfill (legacy GPS JPEG put in storage by service role) | dry run lists it, `--apply` strips it (GPS gone, orientation 6 kept), re-run reports all clean |
| URL rewrite SQL | 1 profile with URLs; external demo URL listed for review; 1 row updated; 0 URLs left; 0 missing objects; backup table holds the old array |

Not proven here:
- Viewing the stripped real HEIC. This machine's sharp has no HEVC decoder (same for the original), so the pixels were
  not rendered here. Only metadata bytes changed, but one look on an iPhone/Safari is still worth doing.
- The app UI against the local stack (Discover/Likes/Messages rendering signed links). Covered by unit tests on
  the shared hydration path plus the HTTP signing checks above.
- Production. Nothing was applied there.

### Re-run it

```
supabase start              # local stack with edge runtime
npm i --no-save exifr@7.1.3
node docs/evidence/2026-11-photo-server-checks/make-fixtures.cjs
# API_URL, ANON_KEY, SERVICE_ROLE_KEY from `supabase status -o env` (local demo keys only)
node docs/evidence/2026-11-photo-server-checks/proof-local.mjs
```

The proof script refuses any URL that is not `http://127.0.0.1` or `http://localhost`.

## 5. How to test signed URLs (staging or local)

1. Sign in as member A, upload a photo in Edit Profile. In the network tab the upload is
   `POST /functions/v1/profile-photo-ingest` and the response is `{ "path": "<A id>/<ts>-<uuid>.jpg", ... }`.
2. `select photos from profiles where id = '<A id>'` shows the path, not a URL.
3. Images load from `.../storage/v1/object/sign/profile-photos/<path>?token=...`.
4. Open `.../storage/v1/object/public/profile-photos/<path>`: 400 `Bucket not found`.
5. As member B (A is verified + active), Discover shows A's photo. Block A as B: B's next load cannot sign A's photo.
6. Expiry: `supabase.storage.from('profile-photos').createSignedUrl(path, 5)` as B, open the link (200), wait 10 s, open it again: 400 `InvalidJWT`.

## 6. Rollout: one window, date to be confirmed

**Window date: to be confirmed.** Kirk will agree it with Belle and Sir Duane (the Nov 30 - Dec 3 window has passed).
Nothing runs on production before then.

### Before the window (merge gates)

1. **Do not merge until Sir Duane confirms the Supabase "Deploy to production" setting** (GitHub integration).
   If it is on, merging to `main` applies the migration right away, which would make step 1 and step 3 below
   happen together, before the function exists. Then the window must start with the function deploy, or the
   setting is switched off for this merge.
2. **Merge order: PR #30 (rate limits) first, then this PR.** PR #30's migration `20261121100000` sorts before this
   one (`20261121120000`); applying them the other way round needs `db push --include-all`. If this PR lands first
   anyway, the upload limit falls back to counting files (still 20/hour, 40/day) until PR #30 is applied.
3. If PR #32 (geo-lock, ticket #48) merges first, `supabase/config.toml` conflicts: keep both
   `[functions.*]` blocks (`profile-photo-ingest` and #32's function).
4. Belle has the mobile update (#45 / PR #36 on top of this PR's upload and read path) built and ready to ship
   in the same hour.

### In the window (all within one hour)

| Step | What | Who | Notes |
|---|---|---|---|
| 1 | Merge this PR. The web app goes live; it reads both old public URLs and new paths and uploads through the function. | Kirk (after Sir Duane approves) | Web uploads fail until step 2 (function not deployed yet). Keep 1 → 3 to minutes. |
| 2 | `supabase functions deploy profile-photo-ingest` | Kirk | Uploads still fail until step 3: the function needs `claim_profile_photo_ingest`, which only exists after the migration (503 "unavailable"). |
| 3 | Apply migration `20261121120000_private_profile_photos.sql` (bucket goes private). | Kirk | From here web uploads work. |
| 4 | Belle ships the mobile update (store/TestFlight build or OTA). | Belle | Within the same hour. |
| 5 | Backfill + URL rewrite (runbook below), right after step 3. | Kirk, with Sir Duane's OK on the day | Record the counts. |
| 6 | Production check (section 5 steps 1-6 on production) and post it on Task #46. | Kirk | |

### What testers on the old app see until they update

From step 3 until they install Belle's update:
- **Photos do not show.** The old app loads public URLs, and the bucket is private now, so every profile photo
  (Discover, Likes, Matches, Messages, their own profile) comes back as a broken / empty image.
- **Uploading a photo fails** with the existing "Profile photo did not save" message (direct uploads are closed).
- Nothing else changes: sign-in, chat text, likes and matching keep working.
- The web app is not affected (it is already updated at step 1).

Suggested note to testers before the window: "Profile photos will be blank in the app for a short time today.
Please update the app when the new build is out."

### Production runbook: backfill + URL rewrite (right after step 3)

Run from Kirk's machine with the production service role key in the shell only (never committed or pasted).
Record every count in the table below **and** in the Task #46 production-check comment.

1. Backfill dry run: `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/backfill-profile-photo-metadata.mjs`.
   Record the last JSON line (`scanned`, `clean`, `wouldStrip`, `review`). Any `review` lines: stop and look at
   them with Sir Duane before going on.
2. Backfill apply: same command with `--apply`. Record `stripped` and `review`. Re-run the dry run: expect
   `wouldStrip: 0`.
3. URL rewrite, SQL editor, **section 1 (preview, read-only)**: record `profiles_with_photos`,
   `profiles_with_url_entries`, `entries_that_are_not_profile_photo_paths`, and look at the "will be dropped" list.
   Stop if anything there is a real photo.
4. **Section 2 (backup + rewrite, one transaction)**: record the backup row count, rows updated, and
   `remaining_url_entries` (expect 0). `ROLLBACK;` instead of `COMMIT;` if a number looks wrong.
5. **Section 3 (missing objects)**: record the row count (expect 0).
6. Keep `profile_photos_url_backup_20261121` until the app is stable; section 4 is the rollback.

| Run | Date/time | Counts | By |
|---|---|---|---|
| Backfill dry run | | scanned= clean= wouldStrip= review= | |
| Backfill --apply | | stripped= review= ; re-run wouldStrip= | |
| Rewrite section 1 | | profiles_with_photos= profiles_with_url_entries= not_paths= | |
| Rewrite section 2 | | backup_rows= updated= remaining_url_entries= | |
| Rewrite section 3 | | missing_objects= | |

### Signed link expiry

Stays at 1 hour (same as chat images), as agreed in review.

## 7. Rollback

- App/function problem only: redeploy the previous web build / app; the bucket can stay private.
- Full rollback (makes photos public again, only if needed):

```sql
BEGIN;
UPDATE storage.buckets SET public = TRUE, file_size_limit = NULL, allowed_mime_types = NULL WHERE id = 'profile-photos';
DROP POLICY IF EXISTS "Members can view visible profile photos" ON storage.objects;
CREATE POLICY "Authenticated users can view profile photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'profile-photos');
CREATE POLICY "Users can upload own profile photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'profile-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));
CREATE POLICY "Users can replace own profile photos" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'profile-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text))
  WITH CHECK (bucket_id = 'profile-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));
DROP TRIGGER IF EXISTS enforce_profile_photo_paths ON public.profiles;
COMMIT;
```

  Paths in `profiles.photos` keep working with the app in this PR after a rollback (it signs them). If the URL
  rewrite already ran, section 4 of the rewrite script restores the old URL arrays from
  `profile_photos_url_backup_20261121`. Stripped EXIF cannot be restored (by design).

## 8. Open questions for Sir Duane

1. Supabase "Deploy to production" setting: on or off? (Merge waits for this.)
2. Which OCR.space plan do we have? The OCR cap is now 1 MB (free plan). If we are on a paid plan the cap can go up.
3. Window date (Kirk to agree with Belle and Sir Duane).
