// A woven banig border strip, the same tile as PM_Web public/patterns/banig-edge.svg.
import React from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";
import { colors } from "@/src/theme/colors";

type BanigEdgeProps = {
  height?: number;
  style?: StyleProp<ViewStyle>;
};

export default function BanigEdge({ height = 18, style }: BanigEdgeProps) {
  const { banig } = colors;
  const scale = height / 18;
  const tile = 28 * scale;

  return (
    <View
      style={[{ height, width: "100%", overflow: "hidden" }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Svg width="100%" height={height}>
        <Defs>
          <Pattern
            id="banigEdge"
            patternUnits="userSpaceOnUse"
            width={tile}
            height={height}
          >
            <Rect width={tile} height={height} fill={banig.rosas} />
            <Path
              transform={`scale(${scale})`}
              d="M0 0h28l-14 4z M0 18h28l-14-4z"
              fill={banig.weaveViolet}
            />
            <Path
              transform={`scale(${scale})`}
              d="M14 3.5l6.5 5.5-6.5 5.5-6.5-5.5z"
              fill={banig.buri}
            />
            <Path
              transform={`scale(${scale})`}
              d="M14 6.6l2.8 2.4-2.8 2.4-2.8-2.4z"
              fill={banig.brand}
            />
            <Path
              transform={`scale(${scale})`}
              d="M0 6.2l2.6 2.8L0 11.8zM28 6.2l-2.6 2.8 2.6 2.8z"
              fill={banig.blush}
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height={height} fill="url(#banigEdge)" />
      </Svg>
    </View>
  );
}
