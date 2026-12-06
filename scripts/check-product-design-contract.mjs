import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));

const requiredFiles = [
  {
    path: "app/_layout.tsx",
    markers: [
      "setupDeepLinking",
      "useAuthPersistence",
      "color.bg",
      "Restoring session...",
      "Loading...",
      "StatusBar",
      "animation: \"slide_from_right\"",
      "Stack.Screen name=\"(auth)\"",
      "Stack.Screen name=\"(main)\"",
      "Stack.Screen name=\"(modals)\"",
    ],
  },
  {
    path: "app/index.tsx",
    markers: [
      // Light loading screen (Dec 6): logo on Banig paper, same as the native splash.
      "PinayMate logo",
      "Preparing PinayMate",
      "color.bg",
      "Redirect",
      "\"/(auth)/welcome\"",
    ],
  },
  {
    path: "src/components/ui/LaunchStateNotice.tsx",
    markers: [
      "LaunchStateNotice",
      "what may come later",
      "accessibilityLabel",
      "accessibilityHint",
      "accessibilityRole",
      "accessibilityElementsHidden",
      "importantForAccessibility",
      "testID",
      "collapsable",
      "StyleProp",
      "noticeCard",
      "noticeIcon",
    ],
  },
  {
    path: "app/(auth)/verify-phone.tsx",
    markers: [
      "Continue with email verification",
      "No SMS code is needed for this step",
      "does not send an SMS code",
      "protected account flow",
    ],
  },
  {
    path: "src/features/matching/components/EmptyMatchesState.tsx",
    markers: [
      "Mutual matches only",
      "You control the pace",
      "Chats open after both people choose each other",
      "report anything that feels off",
      "LaunchStateNotice",
      "empty-matches-launch-state-notice",
    ],
    forbiddenMarkers: ["guidancePill", "guidancePillQuiet"],
  },
  {
    path: "src/features/matching/screens/LikesScreen.tsx",
    markers: [
      "Before you message",
      "matchSafetyRule",
      "matchSafetyHeading",
      "Refresh matches",
      "rgba(255,255,255,0.72)",
    ],
    forbiddenMarkers: [
      "padding: 22",
      "borderColor: \"rgba(239, 62, 120, 0.28)\"",
      "backgroundColor: \"rgba(239, 62, 120, 0.12)\"",
    ],
  },
  {
    path: "src/features/matching/components/LikesFilter.tsx",
    markers: [
      "accessibilityRole=\"tablist\"",
      "borderBottomColor: ACCENT_PINK",
      "color: \"rgba(255,255,255,0.68)\"",
      "Show mutual matches only",
    ],
    forbiddenMarkers: [
      "SURFACE_BORDER",
      "countTextActive",
      "shadowColor: ACCENT_PINK",
      "backgroundColor: SURFACE",
    ],
  },
  {
    path: "src/features/matching/components/ProfileCard.tsx",
    markers: [
      "Review details before deciding",
      "Never share codes",
      "Preference fit",
      "View details first",
    ],
  },
  {
    path: "src/features/matching/components/MatchCard.tsx",
    markers: [
      "Verification reviewed",
      "Report concerns anytime",
      "matchStateText",
      "inlineActionBtn",
      "matchSeparator",
      "Unmatch",
      "Report",
      "Message",
      "minHeight: 48",
    ],
    forbiddenMarkers: [
      "statusPill",
      "statusPillMutual",
      "secondaryActionBtn",
      "unmatchBtn",
      "reportBtn",
      "aria-hidden",
    ],
  },

  {
    path: "src/features/messaging/components/MessageBubble.tsx",
    markers: [
      "Private chat photo",
    ],
  },
  {
    path: "src/features/messaging/screens/VoiceCallScreen.tsx",
    markers: [
      "Keep this chat in messages",
      "no microphone permission was requested",
      "Safety first",
      "Report or block",
    ],
  },
  {
    path: "src/features/messaging/screens/VideoCallScreen.tsx",
    markers: [
      "Keep this chat in messages",
      "no camera or microphone permission was",
      "Safety first",
      "Report or block",
    ],
  },
  {
    path: "docs/testing/PRODUCT_DESIGN_QA_STANDARD.md",
    markers: [
      "PinayMate Product Design QA Standard",
      "docs/release/PINAYMATE_LAUNCH_STATE_MATRIX.md",
      "PM_App design gates",
      "PM_Web design gates",
      "Launch-state accuracy",
      "Surface and card discipline",
      "Cards are allowed only when they group one clear topic or one clear object",
      "Do not use nested cards as the default way to create hierarchy",
      "PM_Web should feel more editorial and conversion-led",
      "PM_App should feel native and flow-led",
      "card spam",
      "nested-card hierarchy",
      "surface discipline is reviewed",
      "Each design QA pass must include a launch-state note",
      "the UI must not make that feature look live",
      "Launch decision rule",
    ],
  },
  {
    path: "docs/release/PINAYMATE_LAUNCH_STATE_MATRIX.md",
    markers: [
      "Single launch-state source of truth",
      "PM_App is a launch-stage app experience",
      "No profile is created from PM_Web",
      "Matching is not promised today",
      "Payments are planned interest only",
      "Voice and video calls are off for launch",
      "Reports are not emergency service",
      "Feature availability and proof map",
      "User-facing state today",
      "Proof required before launch-ready",
      "Production-ready requires current local checks plus target-environment proof",
    ],
  },
];

const forbiddenPatterns = [
  {
    label: "verification or safety guarantee",
    pattern:
      /(?<!not\s)\b(?:guaranteed|guarantee)\s+(?:safe|safety|identity|real identities|verified profiles|verified users|matches|love)\b/i,
  },
  {
    label: "live voice or video call claim before provider proof",
    pattern: /\b(?:start|join|place)\s+(?:a\s+)?(?:voice|video)\s+call\s+now\b/i,
  },
  {
    label: "live matching claim before launch proof",
    pattern: /\b(?:start|begin|open)\s+matching\s+(?:now|today|instantly)\b/i,
  },
  {
    label: "live payment or checkout claim before proof",
    pattern: /\b(?:pay now|subscribe now|checkout now|upgrade now|buy now)\b/i,
  },
  {
    label: "instant account deletion claim",
    pattern:
      /\b(?:instantly|immediately)\s+(?:delete|erase)\s+(?:your\s+)?account\b/i,
    allowIfPattern:
      /\b(?:does\s+not|do\s+not|not)\s+(?:instantly|immediately)\s+(?:delete|erase)\s+(?:your\s+)?account\b/i,
  },
  {
    label: "unqualified verification approval",
    pattern: /\b(?:auto-approved|automatically verified|verified instantly)\b/i,
  },
];

// Redesign rules (docs/design/app-redesign-plan.md, Dec 2026).
// Rebuilt screens are checked for behaviour, not for exact sentences. When a screen is
// rebuilt on the src/ui kit, add it here and remove its sentence markers from requiredFiles.
const redesignKitFiles = [
  "src/ui/tokens.ts",
  "src/ui/copy.ts",
  "src/ui/index.ts",
  "src/ui/Screen.tsx",
  "src/ui/Header.tsx",
  "src/ui/Button.tsx",
  "src/ui/ActionSheet.tsx",
  "src/ui/Notice.tsx",
  "src/ui/SetupStep.tsx",
  "src/ui/ToggleRow.tsx",
  "src/ui/Stepper.tsx",
];

// path -> behaviour markers that must stay in the rebuilt screen
const redesignedScreens = [
  {
    // Rebuilt Dec 7: one profile at a time, Report and Block in the ... menu,
    // demo mode as a Preview pill, an empty state that points to filters.
    path: "src/features/matching/screens/DiscoverScreen.tsx",
    markers: ["REPORT_LABEL", "BLOCK_LABEL", "ActionSheet", "preview={usingSeedProfiles}", "Adjust filters", "ProfileView"],
  },
  {
    path: "src/features/matching/components/ProfileView.tsx",
    markers: ['from "@/src/ui"', "onMore", "More options for"],
  },
  {
    // Rebuilt Dec 8: the Chats tab merges Liked You and Messages. New matches
    // sit in a row of photos; conversations are a plain list.
    path: "src/features/messaging/screens/ChatsScreen.tsx",
    markers: ["New matches", "preview={usingSeed}", "Go to Discover", "isSeedConversationId", "SEARCH_THRESHOLD"],
  },
  {
    // Rebuilt Dec 8: Report, Block and Unmatch in the ... menu, the safety tip once
    // in an empty chat, no call buttons (calls are off for the beta).
    path: "src/features/messaging/screens/ChatScreen.tsx",
    markers: [
      "REPORT_LABEL",
      "BLOCK_LABEL",
      "UNMATCH_LABEL",
      "ActionSheet",
      "SAFETY_TIP",
      "/(modals)/report-user",
      "setInputText(messageText)",
    ],
    forbiddenMarkers: ["/voice-call", "/video-call"],
  },
  // Sign-up in 5 steps (Dec 6). Each step uses SetupStep; guidance paragraphs are gone.
  {
    path: "src/features/auth/screens/SignUpScreen.tsx",
    markers: ["step={1}", "USER_TYPE_OPTIONS", "/(auth)/terms", "/(auth)/privacy", "authValidation.isValidPassword"],
  },
  {
    path: "src/features/auth/screens/VerifyEmailScreen.tsx",
    markers: ["Check your email", "handleManualCheck", "handleResend", "isBetaDemoModeEnabled()"],
  },
  {
    path: "src/features/auth/screens/VerificationSuccessScreen.tsx",
    markers: ["ensureUserProfile", "getNextSetupRoute", "Email confirmed"],
  },
  {
    path: "src/features/account/screens/AccountBasicInfoScreen.tsx",
    markers: ["step={2}", "accountApi.saveBasicInfo", 'locationType: "manual"', "adults 18 and older"],
  },
  {
    path: "src/features/account/screens/AccountProfilePhotosScreen.tsx",
    markers: ["step={3}", "MIN_PHOTOS = 3", "useProfilePhotos", "/(auth)/account-setup/preferences"],
  },
  {
    path: "src/features/account/screens/PreferencesScreen.tsx",
    markers: ["step={4}", "GOAL_OPTIONS", "usePreferences", '"dating"'],
  },
  {
    path: "src/features/account/screens/WelcomeCompleteScreen.tsx",
    markers: ["step={5}", "GET_VERIFIED_TITLE", "You're hidden from others until you're verified.", "verification-upload"],
  },
  {
    // Rebuilt Dec 6: one Get verified card until verified, settings as one list.
    path: "src/features/profile/screens/ProfileScreen.tsx",
    markers: ["GET_VERIFIED_TITLE", "GET_VERIFIED_BODY", "isVerified", "ProfileView", "handleLogout", "/(main)/profile-settings/privacy"],
  },
  {
    // Get verified: private review, approval not automatic, a badge is not a safety promise.
    path: "src/features/account/screens/VerificationUploadScreen.tsx",
    markers: ["useVerificationUpload", "Only our review team sees these", "once it's approved", "not their intentions"],
  },
  {
    // Settings rebuilt Dec 6: controls kept, intro paragraphs gone.
    path: "app/(main)/profile-settings/privacy.tsx",
    markers: ["ToggleRow", "Your profile is hidden", "Account deletion is reviewed", "may contact you before closing the request", "Request Account Deletion", "does not instantly delete"],
  },
  {
    path: "app/(main)/profile-settings/notifications.tsx",
    markers: ["ToggleRow", "Push notifications", "Email updates"],
  },
  {
    path: "app/(main)/profile-settings/help.tsx",
    markers: ["Support by email", "PinayMate support is email-first", "not emergency service, live chat, or instant", "Do not send passwords", "contact local emergency services first"],
  },
  {
    // Positioning sentence is legal-sensitive (Sir Robbie, Sir Duane).
    path: "app/(main)/profile-settings/about.tsx",
    markers: ["Filipinas and people from abroad get to", "know each other as equals", "not a marriage or introduction agency", "/(auth)/terms", "/(auth)/privacy"],
  },
  {
    // Shared by Profile > Discovery preferences and the Discover filters modal.
    path: "src/features/profile/screens/DiscoveryPreferencesScreen.tsx",
    markers: ["Stepper", "Close filters", "RELATIONSHIP_GOAL_OPTIONS", "accountApi.savePreferences", "saveDemoMatchPreferences", "Matches aren't guaranteed."],
  },
  {
    path: "src/features/profile/screens/EditProfileScreen.tsx",
    markers: ["useUpdateProfile", "pickAndUploadPhoto", "deletePhoto", "MIN_PHOTOS = 3", "saveDemoProfileUpdates"],
  },
  {
    // Terms and privacy rebuilt Dec 7 on the light kit; draft wording pending Sir Robbie and Sir Duane.
    path: "app/(auth)/terms.tsx",
    markers: ["Not a safety guarantee", "not a marriage or introduction agency", "at least 18 years old", "support@pinaymate.com", "/(auth)/privacy"],
  },
  {
    path: "app/(auth)/privacy.tsx",
    markers: ["Keep sensitive details off chat", "Safety reports", "Data Privacy Act of 2012", "support@pinaymate.com", "/(auth)/terms"],
  },
  {
    // Welcome and sign-in rebuilt Dec 6: one photo, one line, two buttons; demo stays gated.
    path: "app/(auth)/welcome.tsx",
    markers: ["/(auth)/signup", "/(auth)/signin", "isBetaDemoModeEnabled()", "/(auth)/terms", "/(auth)/privacy"],
  },
  {
    path: "src/features/auth/screens/SignInScreen.tsx",
    markers: ["Welcome back", "useSignIn", "Show password", "/(auth)/forgot-password", "/(auth)/signup"],
  },
  {
    // The reply never says whether an account exists for the email.
    path: "app/(auth)/forgot-password.tsx",
    markers: ["authApi.requestPasswordReset", "If this email is registered", "authValidation.isValidEmail"],
  },
  {
    path: "app/(auth)/reset-password.tsx",
    markers: ["authApi.updatePassword", "authApi.signOut", "authValidation.isValidPassword", "reset links can expire"],
  },
  {
    // Report and filters rebuilt Dec 6. Report keeps block-after-report, retry block
    // without a duplicate report, preview-only receipts, and the honest limits.
    path: "app/(modals)/report-user.tsx",
    markers: ["reportSafetyConcern", "blockAfterReport", "Retry block", "isSeedReport", "not an emergency channel", "does not promise an instant moderation action", "No passwords, payment details or ID numbers."],
  },
];

const redesignCopyMarkers = [
  "SAFETY_TIP",
  "Never send money or share codes",
  "REPORT_LABEL",
  "BLOCK_LABEL",
  "GET_VERIFIED_TITLE",
];

const internalWordPattern = />[^<{}]*(?:Supabase|seeded|live data|match checks)[^<{}]*</i;
const gradientPattern = /from\s+["']expo-linear-gradient["']/;

function readRepoFile(relativePath) {
  const absolutePath = join(rootDir, relativePath);

  if (!existsSync(absolutePath)) {
    return null;
  }

  return readFileSync(absolutePath, "utf8");
}

const failures = [];

for (const requiredFile of requiredFiles) {
  const content = readRepoFile(requiredFile.path);

  if (content === null) {
    failures.push(`${requiredFile.path} is missing`);
    continue;
  }

  for (const marker of requiredFile.markers) {
    if (!content.includes(marker)) {
      failures.push(`${requiredFile.path} missing design marker: ${marker}`);
    }
  }

  for (const forbiddenMarker of requiredFile.forbiddenMarkers ?? []) {
    if (content.includes(forbiddenMarker)) {
      failures.push(
        `${requiredFile.path} contains forbidden design marker: ${forbiddenMarker}`,
      );
    }
  }

  for (const forbiddenPattern of forbiddenPatterns) {
    if (
      forbiddenPattern.pattern.test(content) &&
      !forbiddenPattern.allowIfPattern?.test(content)
    ) {
      failures.push(
        `${requiredFile.path} contains forbidden design claim: ${forbiddenPattern.label}`,
      );
    }
  }
}

for (const kitFile of redesignKitFiles) {
  const content = readRepoFile(kitFile);
  if (content === null) {
    failures.push(`${kitFile} is missing (redesign UI kit)`);
    continue;
  }
  if (gradientPattern.test(content)) {
    failures.push(`${kitFile} uses a gradient; the redesign uses flat Banig surfaces`);
  }
}

const copyContent = readRepoFile("src/ui/copy.ts") ?? "";
for (const marker of redesignCopyMarkers) {
  if (!copyContent.includes(marker)) {
    failures.push(`src/ui/copy.ts missing safety copy marker: ${marker}`);
  }
}

for (const screen of redesignedScreens) {
  const content = readRepoFile(screen.path);
  if (content === null) {
    failures.push(`${screen.path} is missing (redesigned screen)`);
    continue;
  }
  if (!content.includes('from "@/src/ui"')) {
    failures.push(`${screen.path} must be built from the src/ui kit`);
  }
  for (const marker of screen.markers) {
    if (!content.includes(marker)) {
      failures.push(`${screen.path} missing behaviour marker: ${marker}`);
    }
  }
  for (const marker of screen.forbiddenMarkers ?? []) {
    if (content.includes(marker)) {
      failures.push(`${screen.path} contains removed behaviour: ${marker}`);
    }
  }
  const noticeCount = (content.match(/<Notice/g) ?? []).length;
  if (noticeCount > 1) {
    failures.push(`${screen.path} shows ${noticeCount} notices; a screen may show at most one`);
  }
  if (internalWordPattern.test(content)) {
    failures.push(`${screen.path} shows internal words (Supabase, seeded, live data, match checks) to members`);
  }
  if (gradientPattern.test(content)) {
    failures.push(`${screen.path} uses a gradient; the redesign uses flat Banig surfaces`);
  }
  for (const forbiddenPattern of forbiddenPatterns) {
    if (forbiddenPattern.pattern.test(content) && !forbiddenPattern.allowIfPattern?.test(content)) {
      failures.push(`${screen.path} contains forbidden design claim: ${forbiddenPattern.label}`);
    }
  }
}

if (failures.length > 0) {
  console.error("FAIL PM_App product design contract");
  for (const failure of failures) {
    console.error(`  - ${failure}`);
  }
  process.exit(1);
}

console.log("PASS PM_App product design contract");
console.log(
  "Checked auth, verification, discovery, match cards, messaging, report, privacy, launch-state accuracy, and anti-card-spam design standard markers, plus the redesign kit rules.",
);
