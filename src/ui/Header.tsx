import { ChevronLeft } from "lucide-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";
import AppText from "./AppText";
import IconButton from "./IconButton";
import { color, radius, space } from "./tokens";

export type HeaderProps = {
  title?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  preview?: boolean; // demo mode: one small pill instead of banners
  large?: boolean; // tab screens use a large title; pushed screens a centred one
};

export default function Header({ title, onBack, right, preview = false, large = !onBack }: HeaderProps) {
  return (
    <View style={[styles.row, large ? styles.large : styles.compact]}>
      {onBack ? (
        <IconButton icon={<ChevronLeft size={26} color={color.text} />} label="Back" onPress={onBack} />
      ) : null}
      <View style={[styles.titleWrap, !large && styles.centred]}>
        {title ? (
          <AppText variant={large ? "title" : "bodyStrong"} accessibilityRole="header" numberOfLines={1}>
            {title}
          </AppText>
        ) : null}
        {preview ? (
          <View style={styles.pill} accessibilityLabel="Preview mode with sample profiles">
            <AppText variant="caption" tone="gold">
              Preview
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, gap: space.xs },
  large: { paddingTop: space.sm, paddingBottom: space.md, paddingLeft: space.xl },
  compact: { minHeight: 52 },
  titleWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.sm },
  centred: { justifyContent: "center" },
  right: { flexDirection: "row", alignItems: "center", minWidth: 44, justifyContent: "flex-end" },
  pill: {
    borderWidth: 1,
    borderColor: color.lineStrong,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
});
