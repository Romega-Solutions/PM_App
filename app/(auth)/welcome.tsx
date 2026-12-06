// Welcome (redesign, Dec 2026): one photo, one line, two buttons.
// Light Banig look like the website. The demo preview stays behind
// isBetaDemoModeEnabled() for beta testers.
import { useRouter } from "expo-router";
import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { AppText, Button, Screen, color, radius, space } from "@/src/ui";
import { type DemoPreviewUserType, isBetaDemoModeEnabled } from "@/src/features/auth/demoMode";
import { useAuthStore } from "@/src/stores/authStore";

export default function Welcome() {
  const router = useRouter();
  const startDemoSession = useAuthStore((state) => state.startDemoSession);

  const openPreview = (userType: DemoPreviewUserType) => {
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
                  label="As a member abroad"
                  variant="ghost"
                  onPress={() => openPreview("foreigner")}
                  fullWidth={false}
                  accessibilityHint="Opens the app with sample profiles from the Philippines, without signing in"
                />
                <Button
                  label="As a Filipina"
                  variant="ghost"
                  onPress={() => openPreview("filipina")}
                  fullWidth={false}
                  accessibilityHint="Opens the app with sample profiles from abroad, without signing in"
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
          Real people. Shared values.
        </AppText>
        <AppText tone="secondary" align="center">
          A bridge between the Philippines and the world.
        </AppText>
      </View>

      <View style={styles.legal}>
        <AppText variant="caption" tone="muted" align="center">
          By continuing, you agree to our
        </AppText>
        <View style={styles.legalRow}>
          <Button label="Terms" variant="ghost" onPress={() => router.push("/(auth)/terms")} fullWidth={false} />
          <AppText variant="caption" tone="muted">
            and
          </AppText>
          <Button
            label="Privacy Policy"
            variant="ghost"
            onPress={() => router.push("/(auth)/privacy")}
            fullWidth={false}
          />
        </View>
      </View>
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
  photo: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  logo: { width: 120, height: 64 },
  legal: { alignItems: "center", marginTop: space.lg },
  legalRow: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  actions: { gap: space.sm },
  preview: { alignItems: "center", marginTop: space.xs },
  previewRow: { flexDirection: "row", justifyContent: "center", flexWrap: "wrap" },
});
