import React from "react";
import { Text, TextProps } from "react-native";
import { color as palette, type, TypeVariant } from "./tokens";

type Tone = "primary" | "secondary" | "muted" | "accent" | "verified" | "danger" | "onAccent" | "onInverse";

const toneColor: Record<Tone, string> = {
  primary: palette.text,
  secondary: palette.textSecondary,
  muted: palette.textMuted,
  accent: palette.accentText,
  verified: palette.verified,
  danger: palette.danger,
  onAccent: palette.onAccent,
  onInverse: palette.onInverse,
};

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  tone?: Tone;
  align?: "left" | "center" | "right";
};

export default function AppText({
  variant = "body",
  tone = "primary",
  align,
  style,
  maxFontSizeMultiplier = 1.3,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[type[variant], { color: toneColor[tone] }, align && { textAlign: align }, style]}
    />
  );
}
