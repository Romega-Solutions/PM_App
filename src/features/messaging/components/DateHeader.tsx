import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { color, font, space } from "@/src/ui";

interface DateHeaderProps {
  date: string;
}

function formatDateHeader(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const messageDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  if (messageDate.getTime() === today.getTime()) return "Today";
  if (messageDate.getTime() === yesterday.getTime()) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export const DateHeader: React.FC<DateHeaderProps> = ({ date }) => (
  <View style={styles.container}>
    <Text style={styles.text}>{formatDateHeader(date)}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginVertical: space.md,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: font.bodyMedium,
    color: color.textMuted,
  },
});
