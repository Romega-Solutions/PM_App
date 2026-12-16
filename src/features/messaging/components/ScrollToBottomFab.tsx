import { ChevronDown } from "lucide-react-native";
import React from "react";
import { Platform, StyleSheet, TouchableOpacity } from "react-native";

import { color, radius, size } from "@/src/ui";

interface ScrollToBottomFabProps {
  onPress: () => void;
  visible: boolean;
}

export const ScrollToBottomFab: React.FC<ScrollToBottomFabProps> = ({
  onPress,
  visible,
}) => {
  if (!visible) return null;

  return (
    <TouchableOpacity
      style={styles.fab}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityLabel="Jump to latest message"
      accessibilityRole="button"
    >
      <ChevronDown size={22} color={color.text} strokeWidth={2.5} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
    width: size.touch,
    height: size.touch,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.lineStrong,
    ...Platform.select({
      ios: {
        shadowColor: color.text,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
});
