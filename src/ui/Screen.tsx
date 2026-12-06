import React from "react";
import { ScrollView, StatusBar, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import { color, space } from "./tokens";

export type ScreenProps = {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode; // pinned below the content, e.g. the screen's one button
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
};

export default function Screen({
  children,
  scroll = false,
  padded = true,
  header,
  footer,
  edges = ["top"],
  contentStyle,
}: ScreenProps) {
  const inner = [padded && styles.padded, contentStyle];

  return (
    <SafeAreaView style={styles.root} edges={edges}>
      <StatusBar barStyle="light-content" backgroundColor={color.bg} />
      {header}
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, ...inner]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, ...inner]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  fill: { flex: 1 },
  padded: { paddingHorizontal: space.xl },
  scrollContent: { flexGrow: 1, paddingBottom: space.xxxl },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, gap: space.sm },
});
