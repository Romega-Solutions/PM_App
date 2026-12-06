/**
 * Sign-up step 4 of 5: Looking for (redesign, Dec 2026).
 * Your goal and an age range. Distance keeps its default and can be changed in
 * Discovery preferences later. Saving still goes through usePreferences.
 */
import type { UserType } from "@/src/features/auth/api/authApi";
import { AppText, Chip, Notice, SetupStep, Stepper, space } from "@/src/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { usePreferences } from "../hooks/usePreferences";

const MIN_AGE = 18;
const MAX_AGE = 70;

// Values match the database CHECK on relationship_goal.
const GOAL_OPTIONS = [
  { label: "Long-term relationship", value: "long-term" },
  { label: "Marriage", value: "marriage" },
  { label: "A genuine connection", value: "dating" },
  { label: "Friendship first", value: "friendship" },
];

export default function PreferencesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userType?: string }>();
  const userType = params.userType as UserType;
  const { form, setField, isValid, loading, savePreferences } = usePreferences();
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (userType !== "filipina" && userType !== "foreigner") {
      router.replace("/(auth)/signin");
    }
  }, [userType, router]);

  const handleNext = async () => {
    if (!isValid) return;
    setSaveError(null);
    try {
      const result = await savePreferences();
      if (result?.ok) {
        router.push({ pathname: "/(auth)/account-setup/welcome-complete", params: { userType } });
        return;
      }
    } catch {
      console.error("Saving preferences failed.");
    }
    // Shown inline: Alert.alert does nothing on web.
    setSaveError("Not saved. Check your connection and try again.");
  };

  if (userType !== "filipina" && userType !== "foreigner") return null;

  return (
    <SetupStep
      step={4}
      title="Looking for"
      intro="You can change this anytime."
      onBack={() => router.back()}
      actionLabel="Continue"
      onAction={handleNext}
      actionDisabled={!isValid || loading}
      actionLoading={loading}
    >
      <View style={styles.group}>
        <AppText variant="smallStrong" tone="secondary">
          Your goal
        </AppText>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {GOAL_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={form.relationshipGoal === option.value}
              onPress={() => setField("relationshipGoal", option.value)}
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="smallStrong" tone="secondary">
          Age range
        </AppText>
        <View style={styles.range}>
          <Stepper
            label="From"
            value={form.ageMin}
            min={MIN_AGE}
            max={form.ageMax}
            onChange={(value) => setField("ageMin", value)}
          />
          <Stepper
            label="To"
            value={form.ageMax}
            min={form.ageMin}
            max={MAX_AGE}
            onChange={(value) => setField("ageMax", value)}
          />
        </View>
      </View>

      {saveError ? <Notice text={saveError} /> : null}
    </SetupStep>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  range: { flexDirection: "row", gap: space.md },
});
