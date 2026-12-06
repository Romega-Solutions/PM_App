// Forgot password (redesign, Dec 2026): one field, one button.
// The reply never says whether an account exists for the email.
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { authApi, authValidation } from "@/src/features/auth/api/authApi";
import { AppText, Button, Header, Notice, Screen, TextField, space } from "@/src/ui";

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");

  const back = () => (router.canGoBack() ? router.back() : router.replace("/(auth)/signin"));

  const handleReset = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    setFormError("");

    if (!normalizedEmail) {
      setFormError("Enter the email address connected to your account.");
      return;
    }
    if (!authValidation.isValidEmail(normalizedEmail)) {
      setFormError("Use a valid email address, like name@example.com.");
      return;
    }

    try {
      setSubmitting(true);
      await authApi.requestPasswordReset(normalizedEmail);
      setSent(true);
    } catch {
      setFormError("Could not start password reset. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen
        scroll
        edges={["top", "bottom"]}
        header={<Header onBack={back} />}
        footer={
          sent ? (
            <Button label="Back to sign in" onPress={() => router.replace("/(auth)/signin")} fullWidth />
          ) : (
            <Button label="Send reset link" onPress={handleReset} loading={submitting} disabled={submitting} fullWidth />
          )
        }
      >
        <AppText variant="title" style={styles.title}>
          Reset password
        </AppText>

        {sent ? (
          <Notice text="If this email is registered, a reset link is on the way. Check your inbox and spam folder." />
        ) : (
          <View style={styles.fields}>
            <AppText tone="secondary">We'll email you a link.</AppText>
            <TextField
              label="Email"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setFormError("");
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={formError}
              onSubmitEditing={handleReset}
            />
          </View>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { marginTop: space.sm, marginBottom: space.lg },
  fields: { gap: space.lg },
});
