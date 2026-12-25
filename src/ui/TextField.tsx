import React, { useState } from "react";
import { StyleSheet, TextInput, TextInputProps, View } from "react-native";
import AppText from "./AppText";
import { color, font, radius, size, space } from "./tokens";

export type TextFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
};

export default function TextField({ label, error, hint, style, onFocus, onBlur, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const message = error || hint;

  return (
    <View style={styles.wrap}>
      <AppText variant="smallStrong" tone="secondary">
        {label}
      </AppText>
      <TextInput
        {...rest}
        accessibilityLabel={label}
        accessibilityHint={error || hint}
        placeholderTextColor={color.textMuted}
        selectionColor={color.accent}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, focused && styles.focused, !!error && styles.invalid, style]}
      />
      {message ? (
        <AppText variant="small" tone={error ? "danger" : "muted"} accessibilityLiveRegion={error ? "polite" : "none"}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  input: {
    minHeight: size.button,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    backgroundColor: color.surface,
    paddingHorizontal: space.lg,
    color: color.text,
    fontFamily: font.body,
    fontSize: 16,
  },
  focused: { borderColor: color.accent, borderWidth: 2 },
  invalid: { borderColor: color.danger },
});
