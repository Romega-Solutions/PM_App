import { AppText, color, radius, size, space } from "@/src/ui";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { startOAuthSignIn } from "../api/socialAuth";

type Props = {
  mode: "signin" | "signup";
  onError?: (message: string) => void;
};

const GOOGLE_SIGN_IN_ERROR =
  "Google sign-in could not be completed. Check your connection and try again.";

export default function SocialAuthButtons({ mode, onError }: Props) {
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    try {
      setLoading(true);
      await startOAuthSignIn("google");
    } catch {
      if (onError) {
        onError(GOOGLE_SIGN_IN_ERROR);
      } else {
        setLocalError(GOOGLE_SIGN_IN_ERROR);
      }
    } finally {
      setLoading(false);
    }
  };

  const label = `${mode === "signup" ? "Sign up" : "Continue"} with Google`;

  return (
    <View style={styles.container}>
      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <AppText variant="caption" tone="muted">
          or
        </AppText>
        <View style={styles.divider} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: loading, busy: loading }}
        disabled={loading}
        onPress={handleGoogleSignIn}
        style={({ pressed }) => [
          styles.providerButton,
          pressed && styles.pressed,
          loading && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={color.text} />
        ) : (
          <>
            <AppText variant="heading" style={styles.googleMark}>
              G
            </AppText>
            <AppText variant="bodyStrong">{label}</AppText>
          </>
        )}
      </Pressable>

      {localError ? (
        <AppText variant="small" tone="danger">
          {localError}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.md, marginTop: space.md },
  dividerRow: { alignItems: "center", flexDirection: "row", gap: space.md },
  divider: { backgroundColor: color.line, flex: 1, height: 1 },
  providerButton: {
    alignItems: "center",
    backgroundColor: color.surface,
    borderColor: color.lineStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: space.sm,
    justifyContent: "center",
    minHeight: size.button,
    paddingHorizontal: space.xl,
  },
  googleMark: { color: "#4285F4" },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
});
