/**
 * Sign-up step 5 of 5: You're in (redesign, Dec 2026).
 * Says plainly whether others can see you yet, and offers Get verified or Later.
 * Discovery only shows verified members, so an unverified profile stays hidden.
 */
import { AppText, Avatar, Button, GET_VERIFIED_TITLE, SetupStep, color, space } from "@/src/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useWelcomeData } from "../hooks/useWelcomeData";

type VisibilityState = "hidden" | "in-review" | "visible";

const VISIBILITY_COPY: Record<VisibilityState, string> = {
  hidden: "You're hidden from others until you're verified.",
  "in-review": "We're reviewing your verification. You'll be visible once it's approved.",
  visible: "Your profile is live.",
};

export default function WelcomeCompleteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userType?: string }>();
  const { data, loading } = useWelcomeData();

  const verification = data?.verification ?? null;
  const visibility: VisibilityState = verification?.isVerified ? "visible" : verification ? "in-review" : "hidden";
  const firstName = data?.basicInfo?.firstName;
  const mainPhoto = data?.photos?.[0];
  const userType = data?.userType ?? params.userType;

  const enterApp = () => router.replace("/(main)");
  const getVerified = () =>
    router.push({
      pathname: "/(auth)/account-setup/verification-upload",
      params: userType ? { userType } : {},
    });

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Finishing your profile" />
      </View>
    );
  }

  const needsVerification = visibility === "hidden";

  return (
    <SetupStep
      step={5}
      title="You're in"
      actionLabel={needsVerification ? GET_VERIFIED_TITLE : "Start browsing"}
      onAction={needsVerification ? getVerified : enterApp}
      secondary={needsVerification ? <Button label="Later" variant="ghost" onPress={enterApp} /> : undefined}
    >
      <View style={styles.summary}>
        <Avatar name={firstName || "You"} uri={mainPhoto} size={112} ring={visibility === "visible"} />
        {firstName ? (
          <AppText variant="name" align="center">
            {firstName}
          </AppText>
        ) : null}
        <AppText tone="secondary" align="center">
          {VISIBILITY_COPY[visibility]}
        </AppText>
      </View>
    </SetupStep>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: color.bg },
  summary: { alignItems: "center", gap: space.md, paddingTop: space.xl },
});
