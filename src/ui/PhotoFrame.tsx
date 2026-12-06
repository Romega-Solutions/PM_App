import React, { useState } from "react";
import { Image, ImageSourcePropType, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import AppText from "./AppText";
import { color, radius } from "./tokens";

export type PhotoFrameProps = {
  source?: ImageSourcePropType | null;
  alt: string;
  aspectRatio?: number; // width / height; profile photos are 4:5
  children?: React.ReactNode; // overlay content, e.g. name and city on the first photo
  style?: StyleProp<ViewStyle>;
};

export default function PhotoFrame({ source, alt, aspectRatio = 4 / 5, children, style }: PhotoFrameProps) {
  const [failed, setFailed] = useState(false);

  return (
    <View style={[styles.frame, { aspectRatio }, style]}>
      {source && !failed ? (
        <Image
          source={source}
          style={styles.image}
          resizeMode="cover"
          accessible
          accessibilityLabel={alt}
          onError={() => setFailed(true)}
        />
      ) : (
        <View style={styles.empty}>
          <AppText variant="small" tone="muted">
            Photo unavailable
          </AppText>
        </View>
      )}
      {children ? <View style={styles.overlay}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", borderRadius: radius.lg, overflow: "hidden", backgroundColor: color.surfaceHigh },
  // An explicit size, or React Native Web sizes local images to their file size (e.g. 1024x1024)
  image: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Children sit on a plum scrim, so use tone="onInverse" for text laid over the photo
  overlay: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: color.scrim },
});
