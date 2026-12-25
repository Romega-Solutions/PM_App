// Shown when two members like each other (redesign, Dec 2026).
import React from "react";
import { Image, ImageSourcePropType, Modal, StyleSheet, View } from "react-native";
import { AppText, Avatar, Button, color, radius, space } from "@/src/ui";

type MatchDialogProps = {
  visible: boolean;
  name?: string;
  image?: ImageSourcePropType;
  photoUrl?: string;
  onMessage: () => void;
  onClose: () => void;
};

export function MatchDialog({ visible, name, image, photoUrl, onMessage, onClose }: MatchDialogProps) {
  const displayName = name || "this member";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          {image ? (
            <Image source={image} style={styles.photo} accessibilityLabel={`${displayName}'s photo`} />
          ) : (
            <Avatar name={displayName} uri={photoUrl} size={96} />
          )}
          <AppText variant="heading" align="center" accessibilityRole="header">
            {`You and ${displayName} liked each other`}
          </AppText>
          <AppText tone="secondary" align="center">
            Say hello when you're ready.
          </AppText>
          <View style={styles.actions}>
            <Button label="Send a message" onPress={onMessage} />
            <Button label="Keep browsing" variant="ghost" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: color.overlay, justifyContent: "center", padding: space.xl },
  card: {
    backgroundColor: color.bg,
    borderRadius: radius.lg,
    padding: space.xxl,
    alignItems: "center",
    gap: space.md,
    maxWidth: 420,
    width: "100%",
    alignSelf: "center",
  },
  photo: { width: 96, height: 96, borderRadius: 48 },
  actions: { alignSelf: "stretch", gap: space.sm, marginTop: space.sm },
});
