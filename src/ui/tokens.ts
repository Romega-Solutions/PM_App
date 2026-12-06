// PinayMate design tokens for the Dec 2026 redesign (docs/design/app-redesign-plan.md).
// Colours come from the website's Banig palette (PM_Web src/styles/banig.css).
// Every text colour below passes WCAG AA (4.5:1) on bg, surface and surfaceHigh.

export const color = {
  bg: "#340839", // Banig plum
  surface: "#401745", // cards, sheets
  surfaceHigh: "#4C2651", // pressed rows, inputs
  line: "#48204C", // hairlines between rows
  lineStrong: "#59335C", // input borders, outline buttons

  text: "#FFF7FB", // Banig paper
  textSecondary: "#C6B4C5", // supporting text (8.7:1 on bg)
  textMuted: "#B29CB1", // captions, timestamps (6.7:1 on bg, 4.9:1 on surfaceHigh)

  accent: "#B31460", // Banig rosas: the one primary button per screen
  onAccent: "#FFFFFF", // 6.6:1 on accent
  accentText: "#F090C6", // links and selected states as text
  gold: "#ECD6AE", // Banig buri: verified mark, small highlights
  danger: "#FF8FA8", // error and destructive text

  overlay: "rgba(28, 4, 31, 0.72)", // behind sheets and on photos
} as const;

export const font = {
  display: "HelloParis-Bold", // screen titles and names only
  displayRegular: "HelloParis-Medium",
  body: "DMSans-Regular",
  bodyMedium: "DMSans-Medium",
  bodyStrong: "DMSans-SemiBold",
} as const;

export const type = {
  title: { fontFamily: font.display, fontSize: 28, lineHeight: 34 },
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
