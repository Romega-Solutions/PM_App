// One sign-up step (redesign, Dec 2026): back, "Step x of 5", a title, an optional
// one-line intro, the fields, and one button pinned at the bottom.
import { ArrowLeft } from "lucide-react-native";
import React from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import AppText from "./AppText";
import Button from "./Button";
import IconButton from "./IconButton";
import Screen from "./Screen";
import { color, radius, space } from "./tokens";

export const SETUP_STEP_COUNT = 5;

export type SetupStepProps = {
  step: number; // 1-based
  title: string;
  intro?: string; // one short sentence at most
  onBack?: () => void;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
  actionLoading?: boolean;
  secondary?: React.ReactNode; // e.g. a ghost "Later" button under the main one
  children: React.ReactNode;
};

export default function SetupStep({
  step,
  title,
  intro,
  onBack,
  actionLabel,
  onAction,
  actionDisabled,
  actionLoading,
  secondary,
  children,
}: SetupStepProps) {
  const header = (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {onBack ? (
          <IconButton label="Back" icon={<ArrowLeft size={24} color={color.text} />} onPress={onBack} />
        ) : (
          <View style={styles.backSpacer} />
        )}
        <AppText variant="caption" tone="muted" accessibilityLabel={`Step ${step} of ${SETUP_STEP_COUNT}`}>
          {`Step ${step} of ${SETUP_STEP_COUNT}`}
        </AppText>
        <View style={styles.backSpacer} />
      </View>
      <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: SETUP_STEP_COUNT }, (_, index) => (
          <View key={index} style={[styles.segment, index < step && styles.segmentDone]} />
        ))}
      </View>
    </View>
  );

  const footer = (
    <>
      <Button
        label={actionLabel}
        onPress={onAction}
        disabled={actionDisabled}
        loading={actionLoading}
        fullWidth
      />
      {secondary}
    </>
  );

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen scroll header={header} footer={footer} edges={["top", "bottom"]}>
        <View style={styles.intro}>
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
          {intro ? <AppText tone="secondary">{intro}</AppText> : null}
        </View>
        <View style={styles.body}>{children}</View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  header: { paddingHorizontal: space.sm, paddingBottom: space.sm, gap: space.sm },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  backSpacer: { width: 44 },
  bar: { flexDirection: "row", gap: space.xs, paddingHorizontal: space.md },
  segment: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: color.line },
  segmentDone: { backgroundColor: color.accent },
  intro: { gap: space.sm, paddingTop: space.lg, paddingBottom: space.xxl },
  body: { gap: space.xl },
});
