// Display labels for the stored relationship_goal values.
// The database keeps 'dating' (see 00_complete_database_setup.sql); people see
// "A genuine connection" so the app matches the website's connection-first wording.
const RELATIONSHIP_GOAL_LABELS: Record<string, string> = {
  dating: "A genuine connection",
  "long-term": "Long-term relationship",
  marriage: "Marriage",
  friendship: "Friendship first",
};

export function formatRelationshipGoal(value?: string | null): string | null {
  const key = value?.trim().toLowerCase().replace(/_/g, "-");
  if (!key) return null;
  return RELATIONSHIP_GOAL_LABELS[key] ?? value!.trim();
}
