import { Apple } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = {
  mode: "signin" | "signup";
  disabled?: boolean;
  onPress: () => void;
};

export default function AppleSocialButton({ mode, disabled, onPress }: Props) {
  const label = mode === "signup" ? "Sign up with Apple" : "Sign in with Apple";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Apple size={21} color="#000000" fill="#000000" />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    flexDirection: "row",
    gap: 10,
    height: 50,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  label: { color: "#000000", fontSize: 16, fontWeight: "600" },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.55 },
});
