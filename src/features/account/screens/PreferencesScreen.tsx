import AccountProgress from "@/src/components/account/AccountProgress";
import AgeRangeSlider from "@/src/components/preferences/AgeRangeSlider";
import DistanceSlider from "@/src/components/preferences/DistanceSlider";
import PreferenceSection from "@/src/components/preferences/PreferenceSection";
import RelationshipOption from "@/src/components/preferences/RelationshipOption";
import { LaunchStateNotice } from "@/src/components/ui/LaunchStateNotice";
import PrimaryButton from "@/src/components/ui/PrimaryButton";
import type { UserType } from "@/src/features/auth/api/authApi";
import { useAppTheme, makeStyles } from "@/src/theme";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Calendar, Heart, MapPin } from "lucide-react-native";
import React, { useEffect } from "react";
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePreferences } from "../hooks/usePreferences";

export default function PreferencesScreen() {
  const theme = useAppTheme();
  const styles = useStyles();

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ userType?: string }>();

  // Get userType from params (passed through the flow)
  const userType = params.userType as UserType;

  const { form, setField, isValid, loading, savePreferences } =
    usePreferences();

  // Redirect if no userType
  useEffect(() => {
    if (!userType || (userType !== "filipina" && userType !== "foreigner")) {
      console.warn(
        "⚠️ No valid userType in preferences, redirecting to signin"
      );
      router.replace("/(auth)/signin");
    }
  }, [userType, router]);

  const relationshipOptions = [
    { label: "Long-term relationship", value: "long-term" },
    { label: "Marriage", value: "marriage" },
    { label: "A genuine connection", value: "dating" },
    { label: "Friendship first", value: "friendship" },
  ];

  // Auto-derived display text
  const interestedInText = userType === "filipina" ? "Men" : "Women";

  const handleNext = async () => {
    if (!isValid) return;
    const res = await savePreferences();
    if (res?.ok) {
      router.push({
        pathname: "/(auth)/account-setup/welcome-complete",
        params: { userType },
      });
    }
  };

  // Don't render if userType is invalid
  if (!userType || (userType !== "filipina" && userType !== "foreigner")) {
    return null;
  }

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={theme.semanticColors.background}
      />
      {Platform.OS !== "web" && (
        <View
          style={{
            height: insets.top,
            backgroundColor: theme.semanticColors.background,
          }}
        />
      )}

      <LinearGradient
        colors={[theme.semanticColors.background, theme.colors.dalisay[900]]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 24, 40) },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <AccountProgress steps={4} activeIndex={3} />
          <Text style={styles.title}>Your preferences</Text>
          <Text style={styles.subtitle}>
            Set comfortable discovery boundaries for the profiles you want to
            see. You can adjust them later.
          </Text>
        </View>

        <View style={styles.form}>
          <LaunchStateNotice
            testID="account-preferences-launch-state-notice"
            title="Preference-based discovery"
            message="Preferences guide discovery when available. These choices help shape who you may see, but they do not guarantee visibility, chat, or a match and they do not override privacy settings, profile review, safety controls, or account availability."
            accessibilityLabel="Preference guidance. Preference-based discovery guides who you may see when available but preferences do not guarantee a match or override privacy settings, profile review, safety controls, or account availability."
          />

          {/* Auto-assigned: No need for selection */}
          <View style={styles.autoAssignedBadge}>
            <Heart size={18} color={theme.colors.dalisay[400]} />
            <Text style={styles.autoAssignedText}>
              Discovery direction:{" "}
              <Text style={styles.autoAssignedValue}>{interestedInText}</Text>
            </Text>
          </View>

          <PreferenceSection
            Icon={Calendar}
            title={`Age range: ${form.ageMin} - ${form.ageMax}`}
          >
            <AgeRangeSlider
              minAge={form.ageMin}
              maxAge={form.ageMax}
              onChange={(vals) => {
                setField("ageMin", vals[0]);
                setField("ageMax", vals[1]);
              }}
            />
          </PreferenceSection>

          <PreferenceSection Icon={MapPin} title="Maximum distance from you">
            <DistanceSlider
              value={form.maxDistanceKm}
              onChange={(val) => setField("maxDistanceKm", val)}
            />
          </PreferenceSection>

          <PreferenceSection Icon={Heart} title="Relationship intention">
            <View style={{ gap: 12 }}>
              {relationshipOptions.map((opt) => (
                <RelationshipOption
                  key={opt.value}
                  option={opt.label}
                  selected={form.relationshipGoal === opt.value}
                  onSelect={() => setField("relationshipGoal", opt.value)}
                />
              ))}
            </View>
          </PreferenceSection>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom + 16, 32) },
        ]}
      >
        <PrimaryButton
          title="Continue"
          onPress={handleNext}
          disabled={!isValid || loading}
          loading={loading}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.semanticColors.background },
  content: {
    paddingHorizontal: theme.spacing.lg ?? 24,
    paddingTop:
      Platform.OS === "ios"
        ? (theme.spacing.xl ?? 32)
        : (theme.spacing.lg ?? 24),
  },
  header: { alignItems: "center", marginBottom: 24 },
  title: {
    fontSize: 28,
    color: theme.colors.neutral.white,
    textAlign: "center",
    marginTop: 12,
    marginBottom: 8,
    fontFamily: theme.fontFamilies.header.semiBold,
  },
  subtitle: {
    fontSize: 15,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  form: { gap: 24 },
  autoAssignedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(141,105,246,0.15)",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "rgba(141,105,246,0.3)",
  },
  autoAssignedText: {
    fontSize: 15,
    color: "rgba(255,255,255,0.85)",
    fontFamily: theme.fontFamilies.body.regular,
  },
  autoAssignedValue: {
    fontFamily: theme.fontFamilies.body.semiBold,
    color: theme.colors.dalisay[400],
  },
  footer: {
    paddingHorizontal: theme.spacing.lg ?? 24,
    paddingTop: theme.spacing.md ?? 16,
    backgroundColor: "rgba(52, 8, 57,0.95)",
  },
}));
