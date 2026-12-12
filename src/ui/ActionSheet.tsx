import React from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "./AppText";
import ListRow from "./ListRow";
import { color, radius, space } from "./tokens";

export type SheetAction = {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  destructive?: boolean;
};

export type ActionSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  actions: SheetAction[];
};

// The ⋯ menu: Report, Block and Unmatch live here instead of on every card.
export default function ActionSheet({ visible, onClose, title, actions }: ActionSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close menu" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]} accessibilityViewIsModal>
        <View style={styles.handle} />
        {title ? (
          <AppText variant="smallStrong" tone="secondary" align="center" style={styles.title}>
            {title}
          </AppText>
        ) : null}
        <View style={styles.group}>
          {actions.map((action, index) => (
            <ListRow
              key={action.label}
              label={action.label}
              icon={action.icon}
              destructive={action.destructive}
              chevron={false}
              last={index === actions.length - 1}
              onPress={() => {
                onClose();
                action.onPress();
              }}
            />
          ))}
        </View>
        <View style={[styles.group, styles.cancel]}>
          <ListRow label="Cancel" onPress={onClose} chevron={false} last />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: color.overlay },
  sheet: {
    backgroundColor: color.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
  },
  handle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: color.lineStrong,
    marginBottom: space.md,
  },
  title: { marginBottom: space.md },
  group: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
    overflow: "hidden",
  },
  cancel: { marginTop: space.sm },
});
