/**
 * Sign in (redesign, Dec 2026): email, password, Sign in. Nothing else on screen
 * except Forgot password and Create account. useSignIn is unchanged and routes
 * the member on success.
 */
import { isBetaDemoModeEnabled } from "@/src/features/auth/demoMode";
import { useAuthStore } from "@/src/stores/authStore";
import { AppText, Button, Header, Notice, Screen, TextField, space } from "@/src/ui";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { useSignIn } from "../hooks/useSignIn";
import SocialAuthButtons from "../components/SocialAuthButtons";

const SIGN_IN_FALLBACK_ERROR = "Sign in failed. Check your connection and try again.";

export default function SignInScreen() {
  const router = useRouter();
  const { signIn, loading } = useSignIn();
  const startDemoSession = useAuthStore((state) => state.startDemoSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const back = () => (router.canGoBack() ? router.back() : router.replace("/(auth)/welcome"));

  const validateForm = (): boolean => {
    let isValid = true;

    if (!email.trim()) {
      setEmailError("Enter your email.");
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError("Enter a valid email.");
      isValid = false;
    } else {
      setEmailError("");
    }

    if (!password) {
      setPasswordError("Enter your password.");
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      isValid = false;
    } else {
      setPasswordError("");
    }

    return isValid;
  };

  const handleSignIn = async () => {
    setFormError(null);
    if (!validateForm()) return;

    try {
      await signIn(email, password);
      // Navigation handled by useSignIn
    } catch (error) {
      setFormError(error instanceof Error ? error.message : SIGN_IN_FALLBACK_ERROR);
    }
  };

  const openPreview = () => {
    startDemoSession();
    router.replace("/(main)");
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen
        scroll
        edges={["top", "bottom"]}
        header={<Header onBack={back} />}
        footer={
          <View style={styles.footer}>
            <Button label="Sign in" onPress={handleSignIn} loading={loading} disabled={loading} fullWidth />
            <Button
              label="Create account"
              variant="ghost"
              onPress={() => router.push("/(auth)/signup")}
            />
          </View>
        }
      >
        <AppText variant="title" style={styles.title}>
          Welcome back
        </AppText>

        {formError ? (
          <View style={styles.notice}>
            <Notice text={formError} />
          </View>
        ) : null}

        <View style={styles.fields}>
          <TextField
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setEmailError("");
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={emailError}
          />
          <View>
            <TextField
              label="Password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setPasswordError("");
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="current-password"
              error={passwordError}
              onSubmitEditing={handleSignIn}
            />
            <View style={styles.inlineRow}>
              <Button
                label={showPassword ? "Hide password" : "Show password"}
                variant="ghost"
                onPress={() => setShowPassword((current) => !current)}
                fullWidth={false}
              />
              <Button
                label="Forgot password?"
                variant="ghost"
                onPress={() => router.push("/(auth)/forgot-password")}
                fullWidth={false}
                accessibilityHint="Opens account recovery for your PinayMate email"
              />
            </View>
          </View>
        </View>

        <SocialAuthButtons mode="signin" onError={setFormError} />

        {isBetaDemoModeEnabled() ? (
          <Button
            label="Look around without an account"
            variant="ghost"
            onPress={openPreview}
            accessibilityHint="Opens the app with sample profiles, without signing in"
            style={styles.preview}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { marginTop: space.sm, marginBottom: space.xl },
  notice: { marginBottom: space.lg },
  fields: { gap: space.lg },
  inlineRow: { flexDirection: "row", justifyContent: "space-between", marginTop: space.xs },
  preview: { marginTop: space.xl },
  footer: { gap: space.xs },
});
