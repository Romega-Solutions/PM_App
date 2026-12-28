// Privacy Policy (redesign, Dec 2026).
// Wording of Dec 7, 2026, approved by Sir Robbie on Dec 7, 2026. Built from the
// website's Privacy Policy (PM_Web LegalModal) plus what the app stores, that
// reports from a chat include the conversation, and Philippine Data Privacy Act
// rights. Kirk's answers (Dec 7): no DPO, so support is the contact; standard
// retention periods; Supabase named. Legal-sensitive: change it only with their approval.
import { useRouter } from "expo-router";
import { AlertTriangle } from "lucide-react-native";
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { AppText, Button, Header, Notice, Screen, color, radius, space } from "@/src/ui";

const SUPPORT_EMAIL = "support@pinaymate.com";
const LAST_UPDATED = "December 26, 2026";

const privacySections = [
  {
    title: "What we collect",
    body: "Your email and password (stored securely; we can't read your password), your name, age, whether you are in the Philippines or outside the Philippines, and your city. Your photos and the profile details you add, such as work, education, and what you're looking for. Your discovery preferences, likes, passes, matches, and messages. Reports and blocks you make, and the selfie and photo ID you send for verification.",
  },
  {
    title: "How we use it",
    body: "To run your account, show you to other members, suggest people to meet, deliver messages, keep members safe, prevent fraud, and answer support requests. We do not sell your personal information.",
  },
  {
    title: "What other members see",
    body: "Your first name, age, city, photos, and the profile details you add. Your email, last name, verification uploads, and reports are never shown to other members. In Privacy settings you can hide yourself from Discover, hide your distance, hide when you're active, and turn off read receipts.",
  },
  {
    title: "Verification details",
    body: "Identity and verification uploads are treated as private review material, not public profile content. We use them only to review your verification and to prevent fraud.",
  },
  {
    title: "Safety reports",
    body: "Reports are sent for support review. The reported member is not told who made the report. When you report someone from a chat, the report includes that conversation, so support can read its messages to review what happened.",
  },
  {
    title: "Who we share it with",
    body: "Supabase, which stores our database and photos and sends our sign-in emails for us, and only for that work. We may also share information when the law requires it, to protect someone's safety, or with your permission.",
  },
  {
    title: "Keeping it safe",
    body: "We use access controls, data-permission rules, and encrypted connections to protect your information, and we keep improving these safeguards.",
  },
  {
    title: "Keeping and deleting it",
    body: "We keep your information while your account is open. You can request account deletion in Privacy settings or by emailing support. Within 30 days of your request, we delete or anonymize your profile, photos, and messages. We delete your verification selfie and photo ID within 30 days after the review is finished, unless we need them to investigate fraud. We may keep safety records, such as reports and blocks, for up to 3 years to protect members, and longer only if the law requires it.",
  },
  {
    title: "Your rights",
    body: `Under the Philippine Data Privacy Act of 2012, you can ask what information we hold about you, get a copy, correct it, object to how we use it, or ask us to delete it. Email ${SUPPORT_EMAIL}. You can also complain to the National Privacy Commission.`,
  },
  {
    title: "Changes",
    body: "We may update this policy. The date at the top shows the latest version, and we will tell you in the app about important changes.",
  },
];

export default function PrivacyScreen() {
  const router = useRouter();
  const [emailError, setEmailError] = useState<string | null>(null);

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(auth)/welcome");
  };

  const openSupportEmail = async () => {
    setEmailError(null);
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=PinayMate%20privacy%20question`);
    } catch {
      setEmailError(`Couldn't open your email app. Email us at ${SUPPORT_EMAIL}.`);
    }
  };

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      header={<Header title="Privacy" onBack={back} />}
      footer={
        <>
          {emailError ? <Notice text={emailError} onDismiss={() => setEmailError(null)} /> : null}
          <Button label="Email support" onPress={openSupportEmail} fullWidth />
          <Button label="Read terms" variant="ghost" onPress={() => router.push("/(auth)/terms")} />
        </>
      }
    >
      <View style={styles.intro}>
        <AppText variant="title" accessibilityRole="header">
          Privacy Policy
        </AppText>
        <AppText variant="small" tone="muted">
          Last updated {LAST_UPDATED}
        </AppText>
      </View>

      <View style={styles.callout}>
        <AlertTriangle size={20} color={color.accentText} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">Keep sensitive details off chat</AppText>
          <AppText variant="small" tone="secondary">
            Do not share passwords, banking details, one-time codes, passport photos, or money requests. Use report
            and block tools if something feels unsafe.
          </AppText>
        </View>
      </View>

      <View style={styles.list}>
        {privacySections.map((section, index) => (
          <View key={section.title} style={[styles.row, index > 0 && styles.rowLine]}>
            <AppText variant="bodyStrong" accessibilityRole="header">
              {section.title}
            </AppText>
            <AppText variant="small" tone="secondary">
              {section.body}
            </AppText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.xs, paddingTop: space.sm, paddingBottom: space.xl },
  callout: {
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.surfaceHigh,
  },
  list: {
    marginVertical: space.xl,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  row: { gap: space.xs, padding: space.lg },
  rowLine: { borderTopWidth: 1, borderTopColor: color.line },
  flex: { flex: 1, gap: space.xs },
});
