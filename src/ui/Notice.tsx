import { X } from "lucide-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";
import AppText from "./AppText";
import IconButton from "./IconButton";
import { color, radius, space } from "./tokens";

export type NoticeProps = {
  text: string; // one or two short sentences; screens show at most one Notice
  icon?: React.ReactNode;
  onDismiss?: () => void;
};

export default function Notice({ text, icon, onDismiss }: NoticeProps) {
  return (
    <View style={styles.box} accessibilityRole="summary">
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <AppText variant="small" tone="secondary" style={styles.text} numberOfLines={3}>
        {text}
      </AppText>
      {onDismiss ? (
        <IconButton icon={<X size={18} color={color.textMuted} />} label="Dismiss" onPress={onDismiss} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: color.surfaceHigh,
    borderRadius: radius.md,
    paddingLeft: space.lg,
    paddingRight: space.xs,
    paddingVertical: space.sm,
    minHeight: 52,
  },
  icon: { width: 20, alignItems: "center" },
  text: { flex: 1 },
});
