import { color } from "../tokens";
import { formatRelationshipGoal } from "@/src/shared/utils/relationshipGoal";

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("design tokens", () => {
  const backgrounds = { bg: color.bg, surface: color.surface, surfaceHigh: color.surfaceHigh };
  const textColours = {
    text: color.text,
    textSecondary: color.textSecondary,
    textMuted: color.textMuted,
    accentText: color.accentText,
    accent: color.accent,
    verified: color.verified,
    danger: color.danger,
  };

  for (const [textName, text] of Object.entries(textColours)) {
    for (const [bgName, bg] of Object.entries(backgrounds)) {
      it(`${textName} meets WCAG AA (4.5:1) on ${bgName}`, () => {
        expect(contrast(text, bg)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("primary button text meets WCAG AA on the accent fill", () => {
    expect(contrast(color.onAccent, color.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("plum text meets WCAG AA on the buri highlight fill", () => {
    expect(contrast(color.text, color.highlight)).toBeGreaterThanOrEqual(4.5);
  });

  it("text on the plum band meets WCAG AA", () => {
    expect(contrast(color.onInverse, color.inverse)).toBeGreaterThanOrEqual(4.5);
  });

  it("input and outline borders meet the 3:1 non-text contrast rule", () => {
    expect(contrast(color.lineStrong, color.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(color.lineStrong, color.surface)).toBeGreaterThanOrEqual(3);
  });
});

describe("formatRelationshipGoal", () => {
  it.each([
    ["dating", "A genuine connection"],
    ["long-term", "Long-term relationship"],
    ["long_term", "Long-term relationship"],
    ["marriage", "Long-term relationship"],
    ["friendship", "Friendship first"],
  ])("shows %s as %s", (stored, label) => {
    expect(formatRelationshipGoal(stored)).toBe(label);
  });

  it("returns null for an empty goal", () => {
    expect(formatRelationshipGoal("  ")).toBeNull();
    expect(formatRelationshipGoal(undefined)).toBeNull();
  });
});
