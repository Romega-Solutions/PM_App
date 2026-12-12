// About PinayMate (redesign, Dec 2026): who we are in one paragraph, then links.
// The positioning sentence is legal-sensitive; change it only with Sir Robbie and Sir Duane.
import { useRouter } from "expo-router";
import { FileText, Globe, Lock } from "lucide-react-native";
import React from "react";
import { Image, Linking, StyleSheet, View } from "react-native";
import { AppText, Header, ListRow, Screen, Section, color, space } from "@/src/ui";

export default function AboutScreen() {
  const router = useRouter();
  // Settings pages open only from Profile, so Back always returns there.
  const back = () => router.navigate("/profile");

  return (
    <Screen scroll header={<Header title="About" onBack={back} />}>
      <View style={styles.brand}>
        <Image
          source={require("@/assets/images/brand/logo-no-bg.webp")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="PinayMate logo"
        />
        <AppText variant="caption" tone="muted">
          Version 1.0.0
        </AppText>
      </View>

      <AppText tone="secondary">
        PinayMate is a bridge between the Philippines and the world, where Filipinas and people from abroad get to
        know each other as equals, with clearer profiles, trust checks, privacy controls, and respectful
        conversations. PinayMate is not a marriage or introduction agency.
      </AppText>

      <Section>
        <ListRow
          label="Visit pinaymate.com"
          icon={<Globe size={20} color={color.textSecondary} />}
          onPress={() => Linking.openURL("https://pinaymate.com")}
        />
        <ListRow
          label="Terms of Service"
          icon={<FileText size={20} color={color.textSecondary} />}
          onPress={() => router.push("/(auth)/terms")}
        />
        <ListRow
          label="Privacy Policy"
          icon={<Lock size={20} color={color.textSecondary} />}
          onPress={() => router.push("/(auth)/privacy")}
          last
        />
      </Section>

      <AppText variant="caption" tone="muted" align="center" style={styles.footer}>
        © 2025 PinayMate · Made in the Philippines
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: "center", gap: space.xs, paddingVertical: space.xl },
  logo: { width: 160, height: 90 },
  footer: { marginTop: space.xxl },
});
