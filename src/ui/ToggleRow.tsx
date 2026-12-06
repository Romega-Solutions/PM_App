// An on/off row for settings (redesign, Dec 2026). Use inside a Section.
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from "react-native";
import AppText from "./AppText";
import { color, space } from "./tokens";

export type ToggleRowProps = {
  label: string;
  description?: string; // one short line at most
  value: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  busy?: boolean; // saving: shows a spinner instead of the switch
  icon?: React.ReactNode;
  last?: boolean;
  accessibilityHint?: string;
};

export default function ToggleRow({
  label,
  description,
  value,
  onChange,
  disabled = false,
  busy = false,
  icon,
  last = false,
  accessibilityHint,
}: ToggleRowProps) {
  const inactive = disabled || busy;

  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={inactive}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked: value, disabled: inactive, busy }}
      aria-checked={value} // web: React Native Web reads aria-* for switches
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed, disabled && styles.dim]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={styles.copy}>
        <AppText variant="body">{label}</AppText>
        {description ? (
          <AppText variant="small" tone="secondary">
            {description}
          </AppText>
        ) : null}
      </View>
      {busy ? (
        <ActivityIndicator color={color.accent} accessibilityLabel="Saving" />
      ) : (
        <View pointerEvents="none">
          <Switch
            value={value}
            accessible={false}
            importantForAccessibility="no"
            trackColor={{ false: color.line, true: color.accent }}
            thumbColor={color.surface}
            ios_backgroundColor={color.line}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 60,
  },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
  pressed: { backgroundColor: color.surfaceHigh },
  dim: { opacity: 0.5 },
  icon: { width: 24, alignItems: "center" },
  copy: { flex: 1, gap: 2 },
});
