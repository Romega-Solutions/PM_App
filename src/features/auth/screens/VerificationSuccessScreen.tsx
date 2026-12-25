import { supabase } from "@/src/config/supabase";
import { ensureUserProfile, EnsuredProfile } from "@/src/features/profile/api/ensureUserProfile";
import { useSignupStore } from "@/src/stores/signupStore";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { CircleCheck } from "lucide-react-native";
import { AppText, Button, Screen, color, radius, space } from "@/src/ui";

// Email confirmed (redesign, Dec 2026): a short pause, then on to the next
// unfinished sign-up step. Profile creation and routing are unchanged.

type SetupRoute = {
  pathname: string;
  params?: Record<string, string>;
};

function getNextSetupRoute(
  profile: EnsuredProfile,
  userType?: string,
  firstName?: string,
): SetupRoute {
  const finalUserType = userType || profile.user_type || "foreigner";
  const finalFirstName = firstName || profile.first_name || "";

  if (!profile.basic_info_completed) {
    return {
      pathname: "/(auth)/account-setup/basic-info",
      params: { userType: finalUserType, firstName: finalFirstName },
    };
  }

  if (!profile.photos_completed) {
    return {
      pathname: "/(auth)/account-setup/profile-photos",
      params: { userType: finalUserType },
    };
  }

  if (!profile.location_completed) {
    return {
      pathname: "/(auth)/account-setup/location",
      params: { userType: finalUserType },
    };
  }

  if (!profile.preferences_completed) {
    return {
      pathname: "/(auth)/account-setup/preferences",
      params: { userType: finalUserType },
    };
  }

  return {
    pathname: "/(auth)/account-setup/welcome-complete",
    params: { userType: finalUserType },
  };
}

export default function VerificationSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    userType?: string;
    firstName?: string;
  }>();

  const getSignupData = useSignupStore((state) => state.getSignupData);

  const [, setUserType] = useState(params.userType);
  const [, setFirstName] = useState(params.firstName);
  const [isChecking, setIsChecking] = useState(true);
  const [nextRoute, setNextRoute] = useState<SetupRoute | null>(null);


  // 📦 Load from Zustand and ensure profile exists
  useEffect(() => {
    const loadDataAndEnsureProfile = async () => {
      // Try to get from params first
      let finalUserType = params.userType;
      let finalFirstName = params.firstName;

      // If missing, try Zustand
      if (!finalUserType || !finalFirstName) {
        const storedData = getSignupData();

        if (storedData) {
          finalUserType = storedData.userType;
          finalFirstName = storedData.firstName;
          setUserType(finalUserType);
          setFirstName(finalFirstName);
        }
      }

      // Get session and ensure profile exists
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setIsChecking(false);
        return;
      }

      const userId = session.user.id;
      const metadata = session.user.user_metadata;

      // Use metadata as fallback
      if (!finalUserType && metadata.user_type) {
        finalUserType = metadata.user_type;
        setUserType(finalUserType);
      }
      if (!finalFirstName && metadata.first_name) {
        finalFirstName = metadata.first_name;
        setFirstName(finalFirstName);
      }

      try {
        const ensuredProfile = await ensureUserProfile({
          userId,
          email: session.user.email,
          userType: finalUserType || metadata.user_type,
          firstName: finalFirstName || metadata.first_name,
        });

        setUserType(ensuredProfile.user_type);
        setFirstName(ensuredProfile.first_name);

        redirectToIncompleteStep(ensuredProfile, finalUserType, finalFirstName);
      } catch {
        console.error("Profile setup check failed.");

        // On any exception, redirect to basic-info
        setTimeout(() => {
          router.replace({
            pathname: "/(auth)/account-setup/basic-info",
            params: {
              userType: finalUserType || metadata.user_type || "foreigner",
              firstName: finalFirstName || metadata.first_name || "",
            },
          });
        }, 2000);
        setIsChecking(false);
      }
    };

    const redirectToIncompleteStep = (
      profile: EnsuredProfile,
      userType?: string,
      firstName?: string,
    ) => {
      const route = getNextSetupRoute(profile, userType, firstName);

      setNextRoute(route);
      setTimeout(() => {
        router.replace(route as never);
      }, 2000);

      setIsChecking(false);
    };

    loadDataAndEnsureProfile();
  }, [getSignupData, params.firstName, params.userType, router]);

  const goNext = useCallback(() => {
    if (nextRoute) {
      router.replace(nextRoute as never);
      return;
    }

    router.replace("/(main)");
  }, [nextRoute, router]);

  // Remove the old auto-advance useEffect since redirectToIncompleteStep handles it now

  return (
    <Screen
      edges={["top", "bottom"]}
      footer={
        <>
          <Button label="Continue" onPress={goNext} loading={isChecking} fullWidth />
          <Button label="Back to sign in" variant="ghost" onPress={() => router.replace("/(auth)/signin")} />
        </>
      }
    >
      <View style={styles.body}>
        <View style={styles.icon}>
          <CircleCheck size={32} color={color.accentText} />
        </View>
        <AppText variant="title" align="center" accessibilityRole="header">
          Email confirmed
        </AppText>
        <AppText tone="secondary" align="center">
          Next, a few details about you.
        </AppText>
        {isChecking ? <ActivityIndicator color={color.accent} accessibilityLabel="Getting your profile ready" /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md },
  icon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.sm,
  },
});
