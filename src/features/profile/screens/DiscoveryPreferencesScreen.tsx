// Discovery preferences (redesign, Dec 2026): goal, age range, distance, Save.
// One screen for both Profile > Discovery preferences and the Filters modal
// on Discover; they edit the same saved preferences.
import { accountApi } from "@/src/features/account/api/accountApi";
import {
  getDemoMatchPreferences,
  saveDemoMatchPreferences,
} from "@/src/features/profile/data/demoSettingsStore";
import { RELATIONSHIP_GOAL_OPTIONS, toRelationshipGoalValue } from "@/src/shared/utils/relationshipGoal";
import { useAuthStore } from "@/src/stores/authStore";
import { AppText, Button, Chip, Header, IconButton, Notice, Screen, Stepper, color, space } from "@/src/ui";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { X } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

const MIN_AGE = 18;
const MAX_AGE = 100;
const MIN_DISTANCE = 1;
const MAX_DISTANCE = 500;
const DISTANCE_STEP = 10;

const COMPLETE_BASIC_INFO_MESSAGE = "Complete basic info before saving preferences.";
const SAVE_PREFERENCES_ERROR = "Preferences weren't saved. Check your connection and try again.";
const LOAD_PREFERENCES_ERROR = "Your saved preferences didn't load.";

const toInt = (value: unknown, fallback: number) => {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

type Props = {
  // "settings": pushed from Profile with a back arrow. "filters": the Discover modal with a close button.
  variant?: "settings" | "filters";
};

export default function DiscoveryPreferencesScreen({ variant = "settings" }: Props) {
  const router = useRouter();
  const isDemoMode = useAuthStore((state) => state.isDemoMode);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [ageMin, setAgeMin] = useState(18);
  const [ageMax, setAgeMax] = useState(35);
  const [maxDistance, setMaxDistance] = useState(50);
  const [goal, setGoal] = useState<string | null>(null);

  const isFilters = variant === "filters";
  // Filters returns to Discover; settings pages open only from Profile, so Back returns there.
  const back = () =>
    isFilters ? (router.canGoBack() ? router.back() : router.replace("/")) : router.navigate("/profile");
  // After saving from Discover, replace back to it so the feed reloads with the new filters.
  const afterSave = () => (isFilters ? router.replace("/") : back());

  const fetchPreferences = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setSaveError(null);

    if (isDemoMode) {
      const demo = getDemoMatchPreferences();
      setAgeMin(toInt(demo.ageMin, 18));
      setAgeMax(toInt(demo.ageMax, 35));
      setMaxDistance(toInt(demo.maxDistance, 50));
      setGoal(toRelationshipGoalValue(demo.relationshipGoal));
      setLoading(false);
      return;
    }

    try {
      const preferences = await accountApi.getPreferences();
      if (preferences) {
        setAgeMin(toInt(preferences.ageMin, 18));
        setAgeMax(toInt(preferences.ageMax, 35));
        setMaxDistance(toInt(preferences.maxDistanceKm, 50));
        setGoal(toRelationshipGoalValue(preferences.relationshipGoal));
      }
    } catch {
      console.error("Error fetching preferences.");
      setLoadError(LOAD_PREFERENCES_ERROR);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode]);

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  const handleSave = async () => {
    Haptics.selectionAsync();
    setSaveError(null);

    if (ageMin < MIN_AGE || ageMax > MAX_AGE || ageMin > ageMax) {
      setSaveError("Pick an age range between 18 and 100.");
      return;
    }
    if (maxDistance < MIN_DISTANCE || maxDistance > MAX_DISTANCE) {
      setSaveError("Maximum distance must be between 1 and 500 km.");
      return;
    }
    if (!goal) {
      setSaveError("Pick what you're looking for.");
      return;
    }

    if (isDemoMode) {
      saveDemoMatchPreferences({
        ageMin: String(ageMin),
        ageMax: String(ageMax),
        maxDistance: String(maxDistance),
        relationshipGoal: goal,
      });
      afterSave();
      return;
    }

    setSaving(true);
    try {
      const basicInfo = await accountApi.getBasicInfo();
      if (!basicInfo?.userType) {
        setSaveError(COMPLETE_BASIC_INFO_MESSAGE);
        return;
      }

      await accountApi.savePreferences({
        ageMin,
        ageMax,
        maxDistanceKm: maxDistance,
        relationshipGoal: goal,
        userType: basicInfo.userType,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      afterSave();
    } catch {
      console.error("Error saving preferences.");
      setSaveError(SAVE_PREFERENCES_ERROR);
    } finally {
      setSaving(false);
    }
  };

  const header = isFilters ? (
    <Header
      title="Filters"
      large={false}
      right={<IconButton label="Close filters" icon={<X size={22} color={color.text} />} onPress={back} />}
    />
  ) : (
    <Header title="Discovery" onBack={back} />
  );

  if (loading) {
    return (
      <Screen header={header}>
        <View style={styles.center} accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Loading preferences" />
        </View>
      </Screen>
    );
  }

  const error = loadError ?? saveError;

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      header={header}
      footer={<Button label="Save" onPress={handleSave} loading={saving} disabled={saving} fullWidth />}
    >
      {error ? (
        <View style={styles.notice}>
          <Notice text={error} />
          {loadError ? <Button label="Try again" variant="ghost" onPress={fetchPreferences} /> : null}
        </View>
      ) : null}

      <View style={styles.group}>
        <AppText variant="smallStrong" tone="secondary">
          Looking for
        </AppText>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {RELATIONSHIP_GOAL_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={goal === option.value}
              onPress={() => setGoal(option.value)}
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="smallStrong" tone="secondary">
          Age range
        </AppText>
        <View style={styles.row}>
          <Stepper label="From" value={ageMin} min={MIN_AGE} max={ageMax} onChange={setAgeMin} />
          <Stepper label="To" value={ageMax} min={ageMin} max={MAX_AGE} onChange={setAgeMax} />
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="smallStrong" tone="secondary">
          Distance
        </AppText>
        <View style={styles.row}>
          <Stepper
            label="Up to"
            value={maxDistance}
            min={Math.min(DISTANCE_STEP, maxDistance)}
            max={MAX_DISTANCE}
            step={DISTANCE_STEP}
            unit="km"
            onChange={setMaxDistance}
          />
        </View>
      </View>

      <AppText variant="small" tone="muted" style={styles.note}>
        These shape who you see in Discover. Matches aren't guaranteed.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  notice: { gap: space.sm, marginBottom: space.lg },
  group: { gap: space.sm, marginTop: space.lg },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  row: { flexDirection: "row", gap: space.md },
  note: { marginTop: space.xl },
});
