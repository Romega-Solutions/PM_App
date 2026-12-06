import { ChevronRight } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import AppText from "./AppText";
import { color, size, space } from "./tokens";

export type ListRowProps = {
  label: string;
  icon?: React.ReactNode;
  value?: string; // short current value, e.g. "18–35"
  onPress?: () => void;
  destructive?: boolean;
  last?: boolean; // hides the divider under the last row in a Section
  chevron?: boolean; // shown for rows that open another screen
  accessibilityHint?: string;
};

export default function ListRow({
  label,
  icon,
  value,
  onPress,
  destructive = false,
  last = false,
  chevron = true,
  accessibilityHint,
}: ListRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <AppText variant="body" tone={destructive ? "danger" : "primary"} style={styles.label}>
        {label}
      </AppText>
      {value ? (
        <AppText variant="small" tone="muted" numberOfLines={1}>
          {value}
        </AppText>
      ) : null}
      {onPress && chevron && !destructive ? <ChevronRight size={18} color={color.textMuted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: size.button,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.lineStrong },
  pressed: { backgroundColor: color.surfaceHigh },
  icon: { width: 22, alignItems: "center" },
  label: { flex: 1 },
});
