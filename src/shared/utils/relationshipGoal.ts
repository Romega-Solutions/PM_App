// Display labels for the stored relationship_goal values.
// The database keeps 'dating' (see 00_complete_database_setup.sql); people see
// "A genuine connection" so the app matches the website's connection-first wording.
const RELATIONSHIP_GOAL_LABELS: Record<string, string> = {
  dating: "A genuine connection",
  "long-term": "Long-term relationship",
  // "Marriage" is no longer offered (legal caution: PinayMate is not a marriage
  // or introduction service). Older stored values read as long-term.
  marriage: "Long-term relationship",
  friendship: "Friendship first",
};

export function formatRelationshipGoal(value?: string | null): string | null {
  const key = value?.trim().toLowerCase().replace(/_/g, "-");
  if (!key) return null;
  return RELATIONSHIP_GOAL_LABELS[key] ?? value!.trim();
}

export const RELATIONSHIP_GOAL_OPTIONS = ["long-term", "dating", "friendship"].map((value) => ({
  value,
  label: RELATIONSHIP_GOAL_LABELS[value],
}));

// Maps a stored value or an older display label ("serious relationship",
// "genuine connection", "still deciding") to one of the offered values.
export function toRelationshipGoalValue(value?: string | null): string | null {
  const text = value?.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  if (!text) return null;
  if (text.includes("marriage")) return "long-term";
  if (text.includes("friend")) return "friendship";
  if (text.includes("long") || text.includes("serious")) return "long-term";
  if (/dating|casual|genuine|connection|not sure|still deciding/.test(text)) return "dating";
  return null;
}
