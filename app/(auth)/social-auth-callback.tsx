import { completeSocialAuthCallback } from "@/src/features/auth/api/socialAuth";
import { useAppTheme } from "@/src/theme";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

export default function SocialAuthCallbackScreen() {
  const theme = useAppTheme();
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
    <View style={[styles.container, { backgroundColor: theme.semanticColors.background }]}>
      <ActivityIndicator color={theme.semanticColors.primary} size="large" />
      <Text style={[styles.text, { color: theme.colors.neutral.white }]}>
        Completing secure sign-in…
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", flex: 1, gap: 16, justifyContent: "center" },
  text: { fontSize: 16 },
});
