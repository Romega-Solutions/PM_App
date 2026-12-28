# Social authentication provider plan

This document tracks the client-side social sign-in integration without
registering final provider applications or placing secrets in the repository.

## Beta scope (Google-only)

- **Google:** Supabase `signInWithOAuth` using PKCE and `expo-web-browser` on
  native platforms, and `/social-auth-callback` on web. This works across
  Android, iOS, and web without shipping a Google client secret in the app.
- **Disabled for beta:** Facebook and Sign in with Apple are removed/disabled
  for the beta release while Apple Developer enrollment is on hold.

## Pre-launch requirement (Apple App Store Guideline 4.8)

Before any public iOS App Store submission while Google sign-in remains active,
**Sign in with Apple must be enabled** under Apple App Store Guideline 4.8.
Implementation and device testing must cover:

- Apple native identity token exchange (`signInWithIdToken` with SHA-256 nonce)
  and `usesAppleSignIn` / `expo-apple-authentication`.
- Hide My Email addresses (`*@privaterelay.appleid.com`) without deriving
  display names from email strings.
- Repeat Apple sign-ins where `fullName` is `null`.

## Configuration owned by the tech team

- **Bundle ID / Android package:** `com.pinaymate.app` (updated in `app.json`
  and checked by ownership/redirect contract scripts).
- **Dashboard credentials:** Configure Google OAuth credentials and allowed
  callback URLs in Google Cloud and Supabase Auth dashboards. Client secrets
  belong only in those dashboards, never in git or `EXPO_PUBLIC_*` variables.
  If a future native SDK requires a public client ID, use the placeholders in
  `.env.example`.

Required app redirect:

```text
pinaymate://social-auth-callback
```

## Onboarding and security invariants

- **Existing accounts:** `routeAfterSocialSignIn` reads `public.profiles`
  before routing. Accounts that have already completed basic info (or later
  onboarding steps) route to the app or their next incomplete step even when
  `user_metadata.user_type` is absent.
- **New social accounts:** Members explicitly choose neutral location labels
  (`"In the Philippines"` or `"Outside the Philippines"`) with zero gender
  assumptions. The database trigger's fallback `foreigner` value is never
  treated as explicit user choice.
- **Column-grant safety:** Direct client updates to `profiles.user_type` and
  `profiles.gender` are revoked. `saveSocialUserType` ensures the profile row
  exists and stores the choice in auth metadata; `AccountBasicInfoScreen` then
  persists `user_type` through the `save_basic_info` RPC along with the real
  name and 18+ age check.
