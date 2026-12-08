# Social authentication provider plan

Task #49 adds the client-side Google, Facebook, and Apple sign-in flows without
registering final provider applications or placing secrets in the repository.

## Provider choices

- **Google:** Supabase `signInWithOAuth` using PKCE and `expo-web-browser` on
  native platforms. This works on Android, iOS, and web without shipping a
  Google client secret in the app.
- **Facebook:** Supabase `signInWithOAuth` using the same PKCE browser flow.
  Facebook's app secret remains in the Supabase provider configuration.
- **Apple on iOS:** Expo's official `expo-apple-authentication` package obtains
  the native identity token, which is passed to Supabase
  `signInWithIdToken` with a per-request SHA-256 nonce. The first available
  Apple given name is saved before onboarding.
- **Apple on Android and web:** Supabase Apple OAuth. Apple is shown everywhere
  Google and Facebook are shown, while iOS uses Apple's native button and sheet.

## Configuration still owned by the tech team

Do not register final provider applications until the approved bundle ID is
confirmed. The current app config remains `com.romegasolutions.Pinaymate`; the
planned store ID is `com.pinaymate.app`.

The tech team must configure provider credentials and allowed callback URLs in
Supabase, Google, Meta, and Apple. Client secrets belong in those dashboards,
never in `EXPO_PUBLIC_*` variables. If a future native provider SDK requires a
public client ID, use the placeholders in `.env.example`.

Required app redirect:

```text
pinaymate://social-auth-callback
```

New social accounts must explicitly choose a profile type and then complete
the basic-information screen, including the 18+ age check. The database
trigger's fallback `foreigner` value is not treated as user consent.
