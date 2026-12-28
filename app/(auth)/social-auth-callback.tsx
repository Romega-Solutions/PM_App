import { completeSocialAuthCallback } from "@/src/features/auth/api/socialAuth";
import { AppText, color, space } from "@/src/ui";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function SocialAuthCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    Linking.getInitialURL()
      .then((url) => completeSocialAuthCallback(url))
      .catch(() => {
        if (active) router.replace("/(auth)/signin");
      });

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={color.accent} size="large" />
      <AppText tone="secondary">Completing secure sign-in...</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: color.bg,
    flex: 1,
    gap: space.lg,
    justifyContent: "center",
    paddingHorizontal: space.xl,
  },
});
