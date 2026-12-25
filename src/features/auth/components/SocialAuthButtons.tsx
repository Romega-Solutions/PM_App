import { Facebook } from "lucide-react-native";
import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { startOAuthSignIn, type SocialProvider } from "../api/socialAuth";
import AppleSocialButton from "./AppleSocialButton";

type Props = { mode: "signin" | "signup" };

const providerLabels: Record<SocialProvider, string> = {
  google: "Google",
  facebook: "Facebook",
  apple: "Apple",
};

export default function SocialAuthButtons({ mode }: Props) {
  const [activeProvider, setActiveProvider] = useState<SocialProvider | null>(null);

  const handleOAuth = async (provider: SocialProvider) => {
    try {
      setActiveProvider(provider);
      await startOAuthSignIn(provider);
    } catch {
      Alert.alert(
        `${providerLabels[provider]} sign-in unavailable`,
        "This provider is not ready yet or the sign-in was interrupted. Please try again later.",
      );
    } finally {
      setActiveProvider(null);
    }
  };

  const prefix = mode === "signup" ? "Sign up" : "Continue";
  const disabled = activeProvider !== null;

  return (
    <View style={styles.container}>
      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>or use a social account</Text>
        <View style={styles.divider} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${prefix} with Google`}
        disabled={disabled}
        onPress={() => handleOAuth("google")}
        style={({ pressed }) => [
          styles.providerButton,
          pressed && styles.pressed,
          disabled && styles.disabled,
        ]}
      >
        <Text style={styles.googleMark}>G</Text>
        <Text style={styles.providerLabel}>{prefix} with Google</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${prefix} with Facebook`}
        disabled={disabled}
        onPress={() => handleOAuth("facebook")}
        style={({ pressed }) => [
          styles.providerButton,
          pressed && styles.pressed,
          disabled && styles.disabled,
        ]}
      >
        <Facebook size={21} color="#1877F2" fill="#1877F2" />
        <Text style={styles.providerLabel}>{prefix} with Facebook</Text>
      </Pressable>

      <AppleSocialButton
        mode={mode}
        disabled={disabled}
        onPress={() => handleOAuth("apple")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, marginTop: 20 },
  dividerRow: { alignItems: "center", flexDirection: "row", gap: 12 },
  divider: { backgroundColor: "rgba(255,255,255,0.22)", flex: 1, height: 1 },
  dividerText: { color: "rgba(255,255,255,0.68)", fontSize: 12 },
  providerButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    flexDirection: "row",
    gap: 10,
    height: 50,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  providerLabel: { color: "#171717", fontSize: 16, fontWeight: "600" },
  googleMark: { color: "#4285F4", fontSize: 21, fontWeight: "700" },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.55 },
});
