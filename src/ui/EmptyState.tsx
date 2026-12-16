import React from "react";
import { StyleSheet, View } from "react-native";
import AppText from "./AppText";
import Button from "./Button";
import { space } from "./tokens";

export type EmptyStateProps = {
  title: string;
  body?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({ title, body, icon, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      {icon}
      <AppText variant="heading" align="center" accessibilityRole="header">
        {title}
      </AppText>
      {body ? (
        <AppText variant="body" tone="secondary" align="center">
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" fullWidth={false} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md, padding: space.xxxl },
  action: { marginTop: space.sm },
});
