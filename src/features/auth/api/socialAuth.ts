import { supabase } from "@/src/config/supabase";
import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import type { UserType } from "./authApi";

export type SocialProvider = "google" | "facebook" | "apple";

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

function isUserType(value: unknown): value is UserType {
  return value === "filipina" || value === "foreigner";
}

function getFirstName(session: Session, providedName?: string | null) {
  const metadata = session.user.user_metadata;
  const candidate =
    providedName || metadata?.first_name || metadata?.given_name || metadata?.name;

  if (typeof candidate !== "string") return "";
  return candidate.trim().split(/\s+/)[0] || "";
}

function getCode(url: string) {
  const query = url.split("?")[1]?.split("#")[0] || "";
  return new URLSearchParams(query).get("code");
}

function routeToProfileStep(profile: ProfileReadiness) {
  const params = {
    userType: profile.user_type,
    firstName: profile.first_name || "",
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

  // The database trigger defaults a missing user_type to foreigner. Metadata
  // proves the member explicitly chose a profile path instead of accepting it.
  if (!isUserType(metadataUserType)) {
    router.replace({
      pathname: "/(auth)/user-type-selection",
      params: { social: "1", firstName },
    });
    return;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(PROFILE_READINESS_SELECT)
    .eq("id", session.user.id)
    .maybeSingle();

  if (error) throw error;
  if (!profile) {
    router.replace({
      pathname: "/(auth)/account-setup/basic-info",
      params: { userType: metadataUserType, firstName },
    });
    return;
  }

  routeToProfileStep(profile as ProfileReadiness);
}

let activeCallback: Promise<void> | null = null;

async function finishSocialAuthCallback(url?: string | null) {
  const currentSession = await supabase.auth.getSession();
  let session = currentSession.data.session;

  if (!session && url) {
    const code = getCode(url);
    if (!code) throw new Error("Social sign-in did not return a valid code.");

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    session = data.session;
  }

  if (!session) throw new Error("Social sign-in could not be completed.");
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

  if (error) throw error;
  if (Platform.OS === "web") return;
  if (!data.url) throw new Error("The sign-in page could not be opened.");

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === "cancel" || result.type === "dismiss") return;
  if (result.type !== "success") {
    throw new Error("Social sign-in could not be completed.");
  }

  await completeSocialAuthCallback(result.url);
}

export async function signInWithAppleIdentityToken(input: {
  identityToken: string;
  nonce: string;
  firstName?: string | null;
}) {
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: input.identityToken,
    nonce: input.nonce,
  });

  if (error) throw error;
  if (!data.session) throw new Error("Apple sign-in could not be completed.");

  if (input.firstName) {
    const { error: updateError } = await supabase.auth.updateUser({
      data: { first_name: input.firstName },
    });
    if (updateError) throw updateError;
  }

  await routeAfterSocialSignIn(data.session, input.firstName);
}

export async function saveSocialUserType(
  userType: UserType,
  providedFirstName?: string | null,
) {
  const { data: sessionResult, error: sessionError } =
    await supabase.auth.getSession();
  const session = sessionResult.session;

  if (sessionError || !session) {
    throw sessionError || new Error("Please sign in again to continue.");
  }

  const firstName = getFirstName(session, providedFirstName);
  const gender = userType === "filipina" ? "female" : "male";
  const { error: metadataError } = await supabase.auth.updateUser({
    data: { user_type: userType, first_name: firstName },
  });
  if (metadataError) throw metadataError;

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: session.user.id,
    email: session.user.email,
    first_name: firstName,
    user_type: userType,
    gender,
    looking_for_gender: gender === "female" ? "male" : "female",
    age_preference_min: 18,
    age_preference_max: 70,
  });
  if (profileError) throw profileError;

  return { firstName, userType };
}

