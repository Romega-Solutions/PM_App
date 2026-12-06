// PinayMate design tokens for the Dec 2026 redesign (docs/design/app-redesign-plan.md).
// Colours come from the website's Banig palette (PM_Web src/styles/banig.css).
// Light mode first, like the website: paper and petal surfaces, plum text.
// Every text colour below passes WCAG AA (4.5:1) on bg, surface and surfaceHigh.

export const color = {
  bg: "#FFF7FB", // Banig paper
  surface: "#FFFFFF", // cards, sheets, inputs
  surfaceHigh: "#FBEEF5", // Banig petal: pressed rows, notices, chips
  line: "#EAD7E4", // Banig line: hairlines between rows
  lineStrong: "#A9879E", // input borders, outline buttons (3:1 on paper)

  text: "#340839", // Banig plum (16:1 on paper)
  textSecondary: "#6B4A6E", // Banig mauve: supporting text (7:1 on paper)
  textMuted: "#7D6380", // captions, timestamps (5:1 on paper, 4.7:1 on petal)

  accent: "#B31460", // Banig rosas: the one primary button per screen
  onAccent: "#FFFFFF", // 6.6:1 on accent
  accentText: "#8E1050", // Banig rosas-deep: links and selected states as text
  highlight: "#ECD6AE", // Banig buri: a fill only (too light for text); plum text on it
  verified: "#1C4EBE", // Banig luna: verified mark
  danger: "#B42318", // error and destructive text

  // Dark Banig bands, as on the website's plum sections: text laid over photos
  inverse: "#340839",
  onInverse: "#FFF7FB",
  scrim: "rgba(28, 4, 31, 0.55)", // over photos, behind white text
  overlay: "rgba(52, 8, 57, 0.40)", // behind sheets
} as const;

export const font = {
  display: "HelloParis-Bold", // names only; all caps, so never for sentences
  displayRegular: "HelloParis-Medium",
  serif: "Lora-Bold", // screen titles, like the website's hero headline
  body: "DMSans-Regular",
  bodyMedium: "DMSans-Medium",
  bodyStrong: "DMSans-SemiBold",
} as const;

export const type = {
  title: { fontFamily: font.serif, fontSize: 28, lineHeight: 34 },
  heading: { fontFamily: font.bodyStrong, fontSize: 20, lineHeight: 26 }, // Hello Paris is all caps; keep it to titles and names
  name: { fontFamily: font.display, fontSize: 26, lineHeight: 32 },
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: font.bodyStrong, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: font.body, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: font.bodyStrong, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: font.bodyMedium, fontSize: 12, lineHeight: 16 },
} as const;

export type TypeVariant = keyof typeof type;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20, // screen side padding
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  sm: 12,
  md: 16, // buttons, inputs
  lg: 20, // cards, photos
  pill: 999,
} as const;

export const size = {
  touch: 44, // minimum tap target
  button: 52,
  tabBar: 64,
} as const;
