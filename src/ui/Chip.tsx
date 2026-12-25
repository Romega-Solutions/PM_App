import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import AppText from "./AppText";
import { color, radius, space } from "./tokens";

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void; // without onPress the chip is a plain label (interests on a profile)
};

export default function Chip({ label, selected = false, onPress }: ChipProps) {
  const body = (
    <AppText variant="small" tone={selected ? "primary" : "secondary"}>
      {label}
    </AppText>
  );

  if (!onPress) {
    return <View style={[styles.base, styles.static]}>{body}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        styles.touch,
        selected ? styles.selected : styles.idle,
        pressed && styles.pressed,
      ]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    alignSelf: "flex-start",
  },
  static: { backgroundColor: color.surfaceHigh },
  touch: { minHeight: 40, justifyContent: "center", borderWidth: 1 },
  idle: { borderColor: color.lineStrong, backgroundColor: color.surface },
  selected: { borderColor: color.accent, backgroundColor: color.surfaceHigh },
  pressed: { opacity: 0.85 },
});
