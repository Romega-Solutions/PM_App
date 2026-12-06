import React, { useState } from "react";
import { Image, ImageSourcePropType, StyleSheet, View } from "react-native";
import AppText from "./AppText";
import { color } from "./tokens";

export type AvatarProps = {
  name: string;
  uri?: string | null;
  source?: ImageSourcePropType | null; // a bundled image (demo profiles); wins over uri
  size?: number;
  ring?: boolean; // new match or unread
};

export default function Avatar({ name, uri, source, size = 48, ring = false }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const box = { width: size, height: size, borderRadius: size / 2 };
  const image = source ?? (uri ? { uri } : null);

  return (
    <View
      style={[box, styles.base, ring && styles.ring]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${name}'s photo`}
    >
      {image && !failed ? (
        <Image source={image} style={box} onError={() => setFailed(true)} />
      ) : (
        <AppText variant="bodyStrong" tone="secondary" style={{ fontSize: size * 0.4, lineHeight: size * 0.5 }}>
          {initial}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: color.surfaceHigh, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  ring: { borderWidth: 2, borderColor: color.accent },
});
