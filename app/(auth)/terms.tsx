// Terms of Service (redesign, Dec 2026).
// Wording of Dec 7, 2026, approved by Sir Robbie on Dec 7, 2026. Built from the
// website's Terms (PM_Web LegalModal) plus 18+, the "not a marriage or
// introduction agency" line, and in-app account controls. Legal-sensitive:
// change it only with their approval.
import { useRouter } from "expo-router";
import { AlertTriangle } from "lucide-react-native";
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { AppText, Button, Header, Notice, Screen, color, radius, space } from "@/src/ui";

const SUPPORT_EMAIL = "support@pinaymate.com";
const LAST_UPDATED = "December 26, 2026";

const termsSections = [
  {
    title: "What PinayMate is",
    body: "PinayMate is a bridge between the Philippines and the world, where Filipinas and people from abroad get to know each other as equals. PinayMate is not a marriage or introduction agency. We do not arrange or broker marriages, and members may not use PinayMate to offer, sell, or arrange a marriage.",
  },
  {
    title: "Agreeing to these terms",
    body: "By creating an account or using PinayMate, you agree to these Terms and our Privacy Policy. If you do not agree, please do not use PinayMate.",
  },
  {
    title: "Who can join",
    body: "You must be at least 18 years old and legally able to agree to these terms. You may have one account, and it must be about you.",
  },
  {
    title: "Your account",
    body: "Keep your password private and your profile accurate and up to date. You are responsible for what happens in your account. Do not share your account or use someone else's.",
  },
  {
    title: "Respectful behavior",
    body: "Members must use honest profile information, respectful messages, and clear intent. Harassment, impersonation, explicit pressure, scams, and money requests are not allowed. Do not post false or offensive content, send spam or advertising, offer, request, or advertise paid companionship, escort or sexual services, or marriage or partner arrangements for money, or use PinayMate for anything illegal.",
  },
  {
    title: "Compliance with applicable laws",
    body: "PinayMate operates in accordance with applicable laws of the Republic of the Philippines and applicable United States laws where relevant, and follows required safety and privacy protocols. By using PinayMate, you agree to comply with all applicable local, national, and international laws in your jurisdiction and wherever you travel or connect with other members.",
  },
  {
    title: "Your content",
    body: "You own the photos and words you post. You let PinayMate show and use them to run the service, for example to show your profile to other members. We may remove content that breaks these terms.",
  },
  {
    title: "Safety actions",
    body: "Reports, blocks, and unmatches may be reviewed by support. We may restrict accounts that create safety, fraud, or platform-integrity risk.",
  },
  {
    title: "Early-access product",
    body: "PinayMate is built for intentional connection. Creating a profile does not guarantee live matches, account approval, or uninterrupted availability. Some features may be available only in some regions or access groups.",
  },
  {
    title: "Paid features",
    body: "PinayMate is free to use during beta testing. In the future, we may introduce modest optional fees to help cover operating costs. Any paid plan, with its price, billing, cancellation, and refund terms, will be shown clearly before you pay. Prices shown anywhere else are for information only.",
  },
  {
    title: "Ending your account",
    body: "You can request account deletion in Privacy settings or by emailing support. We may suspend or close accounts that break these terms or put members or PinayMate at risk.",
  },
  {
    title: "Limits of our responsibility",
    body: "PinayMate is provided as is. We are not responsible for other members' conduct, the accuracy of their profiles, or what happens in relationships or meetings that start on PinayMate, to the extent the law allows.",
  },
  {
    title: "Changes and questions",
    body: `We may update these terms. The date at the top shows the latest version, and we will tell you in the app about important changes. Questions? Email ${SUPPORT_EMAIL}.`,
  },
];

export default function TermsScreen() {
  const router = useRouter();
  const [emailError, setEmailError] = useState<string | null>(null);

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(auth)/welcome");
  };

  const openSupportEmail = async () => {
    setEmailError(null);
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=PinayMate%20terms%20question`);
    } catch {
      setEmailError(`Couldn't open your email app. Email us at ${SUPPORT_EMAIL}.`);
    }
  };

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      header={<Header title="Terms" onBack={back} />}
      footer={
        <>
          {emailError ? <Notice text={emailError} onDismiss={() => setEmailError(null)} /> : null}
          <Button label="Email support" onPress={openSupportEmail} fullWidth />
          <Button label="Read privacy" variant="ghost" onPress={() => router.push("/(auth)/privacy")} />
        </>
      }
    >
      <View style={styles.intro}>
        <AppText variant="title" accessibilityRole="header">
          Terms of Service
        </AppText>
        <AppText variant="small" tone="muted">
          Last updated {LAST_UPDATED}
        </AppText>
      </View>

      <View style={styles.callout}>
        <AlertTriangle size={20} color={color.accentText} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">Not a safety guarantee</AppText>
          <AppText variant="small" tone="secondary">
            Verification, reporting, and profile review reduce risk, but they cannot guarantee another member&apos;s
            identity, behavior, or intent. Never send money, passwords, codes, or private documents to someone you
            met here, and report anything suspicious.
          </AppText>
        </View>
      </View>

      <View style={styles.list}>
        {termsSections.map((section, index) => (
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
