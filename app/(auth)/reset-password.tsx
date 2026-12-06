// New password (redesign, Dec 2026), opened from the reset email link.
// After saving, the member is signed out and signs in again.
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { authApi, authValidation } from "@/src/features/auth/api/authApi";
import { AppText, Button, Header, Notice, Screen, TextField, space } from "@/src/ui";

const PASSWORD_RULE = "At least 8 characters, with uppercase, lowercase, a number and a symbol.";

function validatePassword(password: string, confirmPassword: string) {
  if (!password) {
    return "Password is required.";
  }

  const passwordCheck = authValidation.isValidPassword(password);
  if (!passwordCheck.valid) {
    return passwordCheck.error || "Password does not meet the requirements.";
  }

  if (password !== confirmPassword) {
    return "Passwords do not match.";
  }

  return "";
}

export default function ResetPassword() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const toSignIn = () => router.replace("/(auth)/signin");

  const handleUpdatePassword = async () => {
    const validationError = validatePassword(password, confirmPassword);
    setFormError("");

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      await authApi.updatePassword(password);

      try {
        await authApi.signOut();
      } catch {
        console.warn("Password updated but sign-out failed.");
      }

      Alert.alert("Password updated", "Sign in with your new password.");
      toSignIn();
    } catch {
      setFormError(
        "Could not update password. Open the latest reset email and try again because reset links can expire.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen
        scroll
        edges={["top", "bottom"]}
        header={<Header onBack={toSignIn} />}
        footer={
          <Button
            label="Save new password"
            onPress={handleUpdatePassword}
            loading={submitting}
            disabled={submitting}
            fullWidth
          />
        }
      >
        <AppText variant="title" style={styles.title}>
          New password
        </AppText>

        {formError ? (
          <View style={styles.notice}>
            <Notice text={formError} />
          </View>
        ) : null}

        <View style={styles.fields}>
          <TextField
            label="New password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="password-new"
            hint={PASSWORD_RULE}
          />
          <TextField
            label="Confirm new password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="password-new"
            onSubmitEditing={handleUpdatePassword}
          />
          <Button
            label={showPassword ? "Hide passwords" : "Show passwords"}
            variant="ghost"
            onPress={() => setShowPassword((current) => !current)}
            fullWidth={false}
            style={styles.toggle}
          />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { marginTop: space.sm, marginBottom: space.lg },
  notice: { marginBottom: space.lg },
  fields: { gap: space.lg },
  toggle: { alignSelf: "flex-start" },
});
