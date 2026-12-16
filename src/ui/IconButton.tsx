import React from "react";
import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { color, radius, size } from "./tokens";

export type IconButtonProps = {
  icon: React.ReactNode;
  label: string; // read by screen readers; icon buttons have no visible text
  onPress: () => void;
  filled?: boolean; // a dark round backing, for icons laid over photos
  style?: StyleProp<ViewStyle>;
};

export default function IconButton({ icon, label, onPress, filled = false, style }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        filled && styles.filled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: size.touch,
    height: size.touch,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  filled: { backgroundColor: color.scrim },
  pressed: { backgroundColor: color.surfaceHigh },
});
