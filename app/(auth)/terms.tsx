// Terms overview (redesign, Dec 2026): the light kit, same wording as before.
// The wording is legal-sensitive; change it only with Sir Robbie and Sir Duane.
import { useRouter } from "expo-router";
import { AlertTriangle } from "lucide-react-native";
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { AppText, Button, Header, Notice, Screen, color, radius, space } from "@/src/ui";

const SUPPORT_EMAIL = "support@pinaymate.com";

const termsSections = [
  {
    title: "Early-access product",
    body: "PinayMate is built for intentional matching. Creating a profile does not guarantee live matches, account approval, or uninterrupted availability.",
  },
  {
    title: "Respectful behavior",
    body: "Members must use honest profile information, respectful messages, and clear intent. Harassment, impersonation, explicit pressure, scams, and money requests are not allowed.",
  },
  {
    title: "Safety actions",
    body: "Reports, blocks, and unmatches may be reviewed by support. We may restrict accounts that create safety, fraud, or platform-integrity risk.",
  },
  {
    title: "Account control",
    body: "You can update profile details, manage privacy settings, and request account deletion review from the app when the relevant account tools are available.",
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
          Use PinayMate with clear intent and respect
        </AppText>
        <AppText tone="secondary">
          This overview explains expected product behavior and member conduct. It is written plainly so people know
          what they are agreeing to before creating a profile.
        </AppText>
      </View>

      <View style={styles.callout}>
        <AlertTriangle size={20} color={color.accentText} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">Not a safety guarantee</AppText>
          <AppText variant="small" tone="secondary">
            Verification, reporting, and profile review reduce risk, but they cannot guarantee another member&apos;s
            identity, behavior, or intent. Stay cautious and report anything suspicious.
          </AppText>
        </View>
      </View>

      <View style={styles.list}>
        {termsSections.map((section, index) => (
          <View key={section.title} style={[styles.row, index > 0 && styles.rowLine]}>
            <AppText variant="bodyStrong">{section.title}</AppText>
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
  intro: { gap: space.sm, paddingTop: space.sm, paddingBottom: space.xl },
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
