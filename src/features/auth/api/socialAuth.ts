import { supabase } from "@/src/config/supabase";
import { ensureUserProfile } from "@/src/features/profile/api/ensureUserProfile";
import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import type { UserType } from "./authApi";

// Google-only for beta; Sign in with Apple is tracked as a pre-launch requirement
// under Apple App Store Guideline 4.8 before public iOS App Store submission.
export type SocialProvider = "google";

type ProfileReadiness = {
  user_type: UserType;
  first_name: string | null;
  basic_info_completed: boolean | null;
  photos_completed: boolean | null;
  location_completed: boolean | null;
  preferences_completed: boolean | null;
};

const PROFILE_READINESS_SELECT =
  "user_type, first_name, basic_info_completed, photos_completed, location_completed, preferences_completed";

export const SOCIAL_AUTH_REDIRECT_PATH = "/social-auth-callback";

const SOCIAL_SIGN_IN_ERROR = "Google sign-in could not be completed.";
const INVALID_ACCOUNT_TYPE_ERROR = "Please select a valid account type.";
const SIGN_IN_AGAIN_ERROR = "Please sign in again to continue.";
const TRIGGER_FALLBACK_FIRST_NAME = "User";

function isUserType(value: unknown): value is UserType {
  return value === "filipina" || value === "foreigner";
}

export function isPrivateRelayEmail(email?: string | null): boolean {
  if (typeof email !== "string") return false;
  return email.trim().toLowerCase().endsWith("@privaterelay.appleid.com");
}

function cleanFirstName(value?: string | null): string {
  if (typeof value !== "string") return "";
  const token = value.trim().split(/\s+/)[0] || "";
  if (!token || token === TRIGGER_FALLBACK_FIRST_NAME) return "";
  return token;
}

// Never derive a display name from session.user.email so missing names and
// private relay addresses stay clean across repeat sign-ins.
function getFirstName(session: Session, providedName?: string | null): string {
  const metadata = session.user.user_metadata;
  const candidate =
    providedName ||
    metadata?.first_name ||
    metadata?.given_name ||
    metadata?.full_name ||
    metadata?.name;

  return cleanFirstName(typeof candidate === "string" ? candidate : null);
}

function getCallbackParam(url: string, key: string): string | null {
  const hashMatch = url.match(/#(.+)/);
  if (hashMatch) {
    const value = new URLSearchParams(hashMatch[1]).get(key);
    if (value) return value;
  }

  const queryMatch = url.match(/\?(.+?)(?:#|$)/);
  if (queryMatch) {
    const value = new URLSearchParams(queryMatch[1]).get(key);
    if (value) return value;
  }

  return null;
}

function routeToProfileStep(profile: ProfileReadiness) {
  const params = {
    userType: profile.user_type,
    firstName: cleanFirstName(profile.first_name),
  };

  if (!profile.basic_info_completed) {
    router.replace({ pathname: "/(auth)/account-setup/basic-info", params });
  } else if (!profile.photos_completed) {
    router.replace({ pathname: "/(auth)/account-setup/profile-photos", params });
  } else if (!profile.location_completed) {
    router.replace({ pathname: "/(auth)/account-setup/location", params });
  } else if (!profile.preferences_completed) {
    router.replace({ pathname: "/(auth)/account-setup/preferences", params });
  } else {
    router.replace("/(main)");
  }
}

export function getSocialAuthRedirectUrl() {
  return Linking.createURL(SOCIAL_AUTH_REDIRECT_PATH);
}

export async function routeAfterSocialSignIn(
  session: Session,
  providedName?: string | null,
) {
  const metadataUserType = session.user.user_metadata?.user_type;
  const firstName = getFirstName(session, providedName);

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(PROFILE_READINESS_SELECT)
    .eq("id", session.user.id)
    .maybeSingle();

  if (error) throw error;

  const typedProfile = profile as ProfileReadiness | null;
  const hasCompletedBasicOrLater = Boolean(
    typedProfile &&
      (typedProfile.basic_info_completed ||
        typedProfile.photos_completed ||
        typedProfile.location_completed ||
        typedProfile.preferences_completed),
  );

  // Existing accounts that already completed basic info (or later steps) keep
  // their saved profile route even if user_metadata lacks user_type.
  if (
    typedProfile &&
    hasCompletedBasicOrLater &&
    isUserType(typedProfile.user_type)
  ) {
    routeToProfileStep(typedProfile);
    return;
  }

  // The database trigger defaults a missing user_type to foreigner. Metadata
  // proves the member explicitly chose a location path instead of accepting it.
  if (!isUserType(metadataUserType)) {
    router.replace({
      pathname: "/(auth)/user-type-selection",
      params: { social: "1", firstName },
    });
    return;
  }

  // Pass metadataUserType (not the trigger fallback in profiles.user_type) so
  // AccountBasicInfoScreen persists the member's explicit choice via save_basic_info.
  router.replace({
    pathname: "/(auth)/account-setup/basic-info",
    params: {
      userType: metadataUserType,
      firstName: cleanFirstName(typedProfile?.first_name) || firstName,
    },
  });
}

let activeCallback: Promise<void> | null = null;

async function finishSocialAuthCallback(url?: string | null) {
  if (url && getCallbackParam(url, "error")) {
    throw new Error(SOCIAL_SIGN_IN_ERROR);
  }

  const currentSession = await supabase.auth.getSession();
  let session = currentSession.data.session;

  if (!session && url) {
    const code = getCallbackParam(url, "code");
    if (!code) throw new Error(SOCIAL_SIGN_IN_ERROR);

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw new Error(SOCIAL_SIGN_IN_ERROR);
    session = data.session;
  }

  if (!session) throw new Error(SOCIAL_SIGN_IN_ERROR);
  await routeAfterSocialSignIn(session);
}

export function completeSocialAuthCallback(url?: string | null) {
  if (activeCallback) return activeCallback;

  activeCallback = finishSocialAuthCallback(url).finally(() => {
    activeCallback = null;
  });
  return activeCallback;
}

export async function startOAuthSignIn(provider: SocialProvider) {
  const redirectTo = getSocialAuthRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: Platform.OS !== "web",
    },
  });

  if (error) throw new Error(SOCIAL_SIGN_IN_ERROR);
  if (Platform.OS === "web") return;
  if (!data.url) throw new Error("The sign-in page could not be opened.");

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === "cancel" || result.type === "dismiss") return;
  if (result.type !== "success") {
    throw new Error(SOCIAL_SIGN_IN_ERROR);
  }

  await completeSocialAuthCallback(result.url);
}

export async function saveSocialUserType(
  userType: UserType,
  providedFirstName?: string | null,
) {
  if (!isUserType(userType)) {
    throw new Error(INVALID_ACCOUNT_TYPE_ERROR);
  }

  const { data: sessionResult, error: sessionError } =
    await supabase.auth.getSession();
  const session = sessionResult.session;

  if (sessionError || !session) {
    throw new Error(SIGN_IN_AGAIN_ERROR);
  }

  const firstName = getFirstName(session, providedFirstName);

  // Ensure a profile row exists without writing revoked user_type/gender columns
  // on existing rows. New rows created by ensureUserProfile use gender: null
  // and looking_for_gender: "both" (zero gender assumptions).
  const ensuredProfile = await ensureUserProfile({
    userId: session.user.id,
    email: session.user.email,
    userType,
    firstName,
  });

  if (ensuredProfile.basic_info_completed && isUserType(ensuredProfile.user_type)) {
    return {
      firstName: cleanFirstName(ensuredProfile.first_name) || firstName,
      userType: ensuredProfile.user_type,
    };
  }

  // Direct profiles updates to user_type/gender are revoked by column grants,
  // and save_basic_info requires a real name plus 18+ age and locks
  // basic_info_completed = true. Save the choice in auth metadata here so
  // AccountBasicInfoScreen persists user_type via accountApi.saveBasicInfo
  // (save_basic_info RPC) on the very next step with zero gender derivation.
  const metadataUpdate: { user_type: UserType; first_name?: string } = {
    user_type: userType,
    ...(firstName ? { first_name: firstName } : {}),
  };

  const { error: metadataError } = await supabase.auth.updateUser({
    data: metadataUpdate,
  });
  if (metadataError) throw metadataError;

  return { firstName, userType };
}
