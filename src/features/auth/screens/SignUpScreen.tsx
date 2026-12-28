/**
 * Sign-up step 1 of 5: Create account (redesign, Dec 2026).
 * Who you are, first name, email and password on one screen, with the terms line.
 * The separate "who are you" screen now redirects here.
 * Email verification follows as a system step; useSignUp is unchanged.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import { supabase } from "@/src/config/supabase";
import { useSignupStore } from "@/src/stores/signupStore";
import { AppText, Button, Chip, Notice, SetupStep, TextField, space } from "@/src/ui";
import { authValidation } from "../api/authApi";
import { useSignUp } from "../hooks/useSignUp";
import SocialAuthButtons from "../components/SocialAuthButtons";

type UserType = "filipina" | "foreigner";

// Neutral location labels with no gender assumptions.
// Members outside the Philippines give their nationality on the next step.
const USER_TYPE_OPTIONS: { value: UserType; label: string }[] = [
  { value: "filipina", label: "In the Philippines" },
  { value: "foreigner", label: "Outside the Philippines" },
];

type FormState = { firstName: string; email: string; password: string };
type FormErrors = Partial<Record<keyof FormState | "userType", string>>;

function isUserType(value?: string): value is UserType {
  return value === "filipina" || value === "foreigner";
}

function SignUpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userType?: string }>();
  const { signUp, loading } = useSignUp();
  const saveSignupData = useSignupStore((state) => state.saveSignupData);

  const [userType, setUserType] = useState<UserType | null>(isUserType(params.userType) ? params.userType : null);
  const [form, setForm] = useState<FormState>({ firstName: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const setField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (!userType) next.userType = "Choose one to continue.";
    if (form.firstName.trim().length < 2) next.firstName = "Enter at least 2 letters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email.";
    const passwordCheck = authValidation.isValidPassword(form.password);
    if (!passwordCheck.valid) next.password = passwordCheck.error;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSignUp = async () => {
    if (!validate() || !userType) return;
    setSubmitError(null);

    try {
      // Sign out any existing session first to avoid conflicts
      await supabase.auth.signOut();

      const signupData = {
        email: form.email.toLowerCase().trim(),
        firstName: form.firstName.trim(),
        userType,
      };
      saveSignupData(signupData);

      const result = await signUp(form.email, form.password, {
        firstName: signupData.firstName,
        userType,
      });

      if (result?.needsVerification) {
        router.replace({ pathname: "/(auth)/verify-email", params: signupData });
        return;
      }

      router.replace({
        pathname: "/(auth)/account-setup/basic-info",
        params: { userType, firstName: signupData.firstName },
      });
    } catch (err) {
      console.error("Signup failed during account creation.");
      // Shown inline: Alert.alert does nothing on web.
      setSubmitError(
        err instanceof Error && err.message ? err.message : "Account not created. Check your connection and try again.",
      );
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(auth)/welcome");
  };

  return (
    <SetupStep
      step={1}
      title="Create your account"
      onBack={handleBack}
      actionLabel="Create account"
      onAction={handleSignUp}
      actionLoading={loading}
      secondary={
        <Button label="I already have an account" variant="ghost" onPress={() => router.push("/(auth)/signin")} />
      }
    >
      <View style={styles.group}>
        <AppText variant="smallStrong" tone="secondary">
          I am
        </AppText>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {USER_TYPE_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={userType === option.value}
              onPress={() => {
                setUserType(option.value);
                setErrors((current) => ({ ...current, userType: undefined }));
              }}
            />
          ))}
        </View>
        {errors.userType ? (
          <AppText variant="small" tone="danger">
            {errors.userType}
          </AppText>
        ) : null}
      </View>

      <TextField
        label="First name"
        value={form.firstName}
        onChangeText={(text) => setField("firstName", text)}
        autoCapitalize="words"
        autoComplete="given-name"
        error={errors.firstName}
      />
      <TextField
        label="Email"
        value={form.email}
        onChangeText={(text) => setField("email", text)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={errors.email}
      />
      <View style={styles.group}>
        <TextField
          label="Password"
          value={form.password}
          onChangeText={(text) => setField("password", text)}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="password-new"
          error={errors.password}
        />
        <Button
          label={showPassword ? "Hide password" : "Show password"}
          variant="ghost"
          onPress={() => setShowPassword((current) => !current)}
          style={styles.inlineAction}
        />
      </View>

      <AppText variant="small" tone="secondary">
        By creating an account you agree to the{" "}
        <AppText
          variant="small"
          tone="accent"
          accessibilityRole="link"
          onPress={() => router.push("/(auth)/terms")}
          style={styles.link}
        >
          Terms
        </AppText>{" "}
        and{" "}
        <AppText
          variant="small"
          tone="accent"
          accessibilityRole="link"
          onPress={() => router.push("/(auth)/privacy")}
          style={styles.link}
        >
          Privacy Policy
        </AppText>
        .
      </AppText>

      <SocialAuthButtons mode="signup" onError={setSubmitError} />

      {submitError ? <Notice text={submitError} /> : null}
    </SetupStep>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  inlineAction: { alignSelf: "flex-start", paddingHorizontal: 0, minHeight: 44 },
  link: { textDecorationLine: "underline" },
});

export default SignUpScreen;
