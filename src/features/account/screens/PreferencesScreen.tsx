/**
 * Sign-up step 4 of 5: Looking for (redesign, Dec 2026).
 * Your goal and an age range. Distance keeps its default and can be changed in
 * Discovery preferences later. Saving still goes through usePreferences.
 */
import type { UserType } from "@/src/features/auth/api/authApi";
import { AppText, Chip, IconButton, SetupStep, color, radius, space } from "@/src/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Minus, Plus } from "lucide-react-native";
import React, { useEffect } from "react";
import { Alert, StyleSheet, View } from "react-native";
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

type AgeStepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

function AgeStepper({ label, value, min, max, onChange }: AgeStepperProps) {
  return (
    <View style={styles.stepper} accessible={false}>
      <AppText variant="smallStrong" tone="secondary">
        {label}
      </AppText>
      <View style={styles.stepperRow}>
        <IconButton
          label={`${label}: one year younger`}
          icon={<Minus size={20} color={value <= min ? color.textMuted : color.text} />}
          onPress={() => onChange(Math.max(min, value - 1))}
        />
        <AppText variant="heading" style={styles.stepperValue} accessibilityLabel={`${label} ${value}`}>
          {String(value)}
        </AppText>
        <IconButton
          label={`${label}: one year older`}
          icon={<Plus size={20} color={value >= max ? color.textMuted : color.text} />}
          onPress={() => onChange(Math.min(max, value + 1))}
        />
      </View>
    </View>
  );
}

export default function PreferencesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userType?: string }>();
  const userType = params.userType as UserType;
  const { form, setField, isValid, loading, savePreferences } = usePreferences();

  useEffect(() => {
    if (userType !== "filipina" && userType !== "foreigner") {
      router.replace("/(auth)/signin");
    }
  }, [userType, router]);

  const handleNext = async () => {
    if (!isValid) return;
    try {
      const result = await savePreferences();
      if (result?.ok) {
        router.push({ pathname: "/(auth)/account-setup/welcome-complete", params: { userType } });
      }
    } catch {
      console.error("Saving preferences failed.");
      Alert.alert("Not saved", "Check your connection and try again.");
    }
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
          <AgeStepper
            label="From"
            value={form.ageMin}
            min={MIN_AGE}
            max={form.ageMax}
            onChange={(value) => setField("ageMin", value)}
          />
          <AgeStepper
            label="To"
            value={form.ageMax}
            min={form.ageMin}
            max={MAX_AGE}
            onChange={(value) => setField("ageMax", value)}
          />
        </View>
      </View>
    </SetupStep>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  range: { flexDirection: "row", gap: space.md },
  stepper: {
    flex: 1,
    gap: space.xs,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
    backgroundColor: color.surface,
    alignItems: "center",
  },
  stepperRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  stepperValue: { minWidth: 32, textAlign: "center" },
});
