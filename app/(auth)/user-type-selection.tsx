// "Who are you" is part of the sign-up screen for email sign-up (redesign, Dec 2026).
// Social sign-in routes new members here (?social=1) to pick their location path
// before continuing to About you.
import { saveSocialUserType } from "@/src/features/auth/api/socialAuth";
import type { UserType } from "@/src/features/auth/api/authApi";
import { AppText, Chip, Notice, SetupStep, space } from "@/src/ui";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

// Neutral location labels with no gender assumptions.
// Members outside the Philippines give their nationality on the next step.
const USER_TYPE_OPTIONS: { value: UserType; label: string }[] = [
  { value: "filipina", label: "In the Philippines" },
  { value: "foreigner", label: "Outside the Philippines" },
];

export default function UserTypeSelectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ social?: string; firstName?: string }>();
  const [selectedType, setSelectedType] = useState<UserType | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (params.social !== "1") {
    return <Redirect href="/(auth)/signup" />;
  }

  const handleContinue = async () => {
    if (!selectedType) return;
    setSaveError(null);

    try {
      setSaving(true);
      const socialProfile = await saveSocialUserType(
        selectedType,
        params.firstName,
      );
      router.replace({
        pathname: "/(auth)/account-setup/basic-info",
        params: socialProfile,
      });
    } catch {
      setSaveError("Could not save your choice. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SetupStep
      step={1}
      title="Where are you based?"
      intro="This helps us set up your profile."
      onBack={() => router.replace("/(auth)/signin")}
      actionLabel="Continue"
      onAction={handleContinue}
      actionDisabled={!selectedType || saving}
      actionLoading={saving}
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
              selected={selectedType === option.value}
              onPress={() => {
                setSelectedType(option.value);
                setSaveError(null);
              }}
            />
          ))}
        </View>
      </View>

      <AppText variant="small" tone="secondary">
        By continuing you agree to the{" "}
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

      {saveError ? <Notice text={saveError} /> : null}
    </SetupStep>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  link: { textDecorationLine: "underline" },
});
