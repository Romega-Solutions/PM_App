// Loading screen (redesign, Dec 2026): the logo on Banig paper, then on to
// Welcome or the app. Same background as the native splash in app.json.
import { useAuthStore } from "@/src/stores/authStore";
import { color, space } from "@/src/ui";
import { Redirect } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, StatusBar, StyleSheet, View } from "react-native";

const SPLASH_MS = 1800;

export default function Index() {
  const [showSplash, setShowSplash] = useState(true);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isDemoMode = useAuthStore((state) => state.isDemoMode);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  if (showSplash) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={color.bg} translucent={false} />
        <Image
          source={require("../assets/images/brand/logo-no-bg.webp")}
          style={styles.logo}
          resizeMode="contain"
          accessible
          accessibilityLabel="PinayMate logo"
        />
        <ActivityIndicator color={color.accent} accessibilityLabel="Preparing PinayMate" />
      </View>
    );
  }

  return <Redirect href={isAuthenticated || isDemoMode ? "/(main)" : "/(auth)/welcome"} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xl,
    backgroundColor: color.bg,
  },
  logo: { width: 200, height: 112 },
});
