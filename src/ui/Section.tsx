import React from "react";
import { StyleSheet, View } from "react-native";
import AppText from "./AppText";
import { color, radius, space } from "./tokens";

export type SectionProps = {
  title?: string;
  children: React.ReactNode;
  grouped?: boolean; // wraps rows in one rounded surface
};

export default function Section({ title, children, grouped = true }: SectionProps) {
  return (
    <View style={styles.wrap}>
      {title ? (
        <AppText variant="smallStrong" tone="secondary" style={styles.title} accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      <View style={grouped ? styles.group : undefined}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.xxl },
  title: { marginBottom: space.sm, marginLeft: space.xs },
  group: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
    overflow: "hidden",
  },
});
