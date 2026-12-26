// Welcome (redesign, Dec 2026): one photo, one line, two buttons.
// Light Banig look like the website. The demo preview stays behind
// isBetaDemoModeEnabled() for beta testers.
import { useRouter } from "expo-router";
import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { AppText, Button, Screen, color, radius, space } from "@/src/ui";
import { type DemoPreviewUserType, isBetaDemoModeEnabled } from "@/src/features/auth/demoMode";
import { useAuthStore } from "@/src/stores/authStore";
import { useDemoMatchingStore } from "@/src/stores/demoMatchingStore";

export default function Welcome() {
  const router = useRouter();
  const startDemoSession = useAuthStore((state) => state.startDemoSession);

  const openPreview = (userType: DemoPreviewUserType) => {
    // Each preview starts with the full sample feed; otherwise passes saved from
    // an earlier preview can leave Discover empty for good.
    useDemoMatchingStore.getState().resetDemoMatching();
    startDemoSession(userType);
    router.replace("/(main)");
  };

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <View style={styles.actions}>
          <Button label="Create account" onPress={() => router.push("/(auth)/signup")} fullWidth />
          <Button label="Sign in" variant="secondary" onPress={() => router.push("/(auth)/signin")} fullWidth />
          {isBetaDemoModeEnabled() ? (
            <View style={styles.preview}>
              <AppText variant="caption" tone="muted">
                Look around first, no account needed:
              </AppText>
              <View style={styles.previewRow}>
                <Button
                  label="Outside the Philippines"
                  variant="ghost"
                  onPress={() => openPreview("foreigner")}
                  fullWidth={false}
                  accessibilityHint="Opens the app with sample profiles in the Philippines, without signing in"
                />
                <Button
                  label="In the Philippines"
                  variant="ghost"
                  onPress={() => openPreview("filipina")}
                  fullWidth={false}
                  accessibilityHint="Opens the app with sample profiles outside the Philippines, without signing in"
                />
              </View>
            </View>
          ) : null}
        </View>
      }
    >
      <View style={styles.hero}>
        <View style={styles.photoFrame}>
          <Image
            source={require("@/assets/images/onboarding/welcome-friends.webp")}
            style={styles.photo}
            resizeMode="cover"
            accessibilityLabel="Friends talking and laughing outdoors at golden hour"
          />
        </View>
        <Image
          source={require("@/assets/images/brand/logo-no-bg.webp")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="PinayMate logo"
        />
        <AppText variant="title" align="center">
          Real people.{"\n"}Shared values.
        </AppText>
        <AppText tone="secondary" align="center">
          A bridge between the Philippines{"\n"}and the world.
        </AppText>
      </View>

      <AppText variant="caption" tone="muted" align="center" style={styles.legal}>
        By continuing, you agree to our{" "}
        <AppText
          variant="caption"
          tone="accent"
          accessibilityRole="link"
          onPress={() => router.push("/(auth)/terms")}
          style={styles.link}
        >
          Terms
        </AppText>{" "}
        and{" "}
        <AppText
          variant="caption"
          tone="accent"
          accessibilityRole="link"
          onPress={() => router.push("/(auth)/privacy")}
          style={styles.link}
        >
          Privacy Policy
        </AppText>
        .
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: space.sm, paddingTop: space.lg },
  photoFrame: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: color.surfaceHigh,
    marginBottom: space.md,
  },
  photo: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
  logo: { width: 120, height: 64 },
  legal: { marginTop: space.xl },
  link: { textDecorationLine: "underline" },
  actions: { gap: space.sm },
  preview: { alignItems: "center", marginTop: space.xs },
  previewRow: { flexDirection: "row", justifyContent: "center", flexWrap: "wrap" },
});
