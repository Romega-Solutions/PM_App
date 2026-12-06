// A small -/+ number picker (redesign, Dec 2026): ages, distance.
import { Minus, Plus } from "lucide-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";
import AppText from "./AppText";
import IconButton from "./IconButton";
import { color, radius, space } from "./tokens";

export type StepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string; // shown after the value, e.g. "km"
  onChange: (value: number) => void;
};

export default function Stepper({ label, value, min, max, step = 1, unit, onChange }: StepperProps) {
  const shown = unit ? `${value} ${unit}` : String(value);

  return (
    <View style={styles.box} accessible={false}>
      <AppText variant="smallStrong" tone="secondary">
        {label}
      </AppText>
      <View style={styles.row}>
        <IconButton
          label={`${label}: less`}
          icon={<Minus size={20} color={value <= min ? color.textMuted : color.text} />}
          onPress={() => onChange(Math.max(min, value - step))}
        />
        <AppText variant="heading" style={styles.value} accessibilityLabel={`${label} ${shown}`}>
          {shown}
        </AppText>
        <IconButton
          label={`${label}: more`}
          icon={<Plus size={20} color={value >= max ? color.textMuted : color.text} />}
          onPress={() => onChange(Math.min(max, value + step))}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    gap: space.xs,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
    backgroundColor: color.surface,
    alignItems: "center",
  },
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
  value: { minWidth: 32, textAlign: "center" },
});
