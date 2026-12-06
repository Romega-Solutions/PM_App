// Privacy overview (redesign, Dec 2026): the light kit, same wording as before.
// The wording is legal-sensitive; change it only with Sir Robbie and Sir Duane.
import { useRouter } from "expo-router";
import { AlertTriangle, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react-native";
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { AppText, Button, Header, Notice, Screen, color, radius, space } from "@/src/ui";

const SUPPORT_EMAIL = "support@pinaymate.com";

const privacyHighlights = [
  {
    title: "Profile visibility",
    body: "Your profile is used for matching and can be limited through privacy settings after sign in.",
    Icon: EyeOff,
  },
  {
    title: "Verification details",
    body: "Identity and verification uploads are treated as private review material, not public profile content.",
    Icon: LockKeyhole,
  },
  {
    title: "Safety reports",
    body: "Reports are sent for support review. The reported member is not told who made the report.",
    Icon: ShieldCheck,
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
          How PinayMate handles your information
        </AppText>
        <AppText tone="secondary">
          This is a plain-language overview for launch. It explains the product behavior users can expect, without
          replacing formal legal terms.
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
        {privacyHighlights.map(({ title, body, Icon }, index) => (
          <View key={title} style={[styles.row, index > 0 && styles.rowLine]}>
            <Icon size={20} color={color.textSecondary} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{title}</AppText>
              <AppText variant="small" tone="secondary">
                {body}
              </AppText>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.block}>
        <AppText variant="bodyStrong">What you can control</AppText>
        <AppText variant="small" tone="secondary">
          After creating an account, you can update profile details, manage privacy settings, request account deletion
          review, and contact support about privacy or safety questions.
        </AppText>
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
    marginTop: space.xl,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  row: { flexDirection: "row", gap: space.md, padding: space.lg },
  rowLine: { borderTopWidth: 1, borderTopColor: color.line },
  flex: { flex: 1, gap: space.xs },
  block: { gap: space.xs, marginTop: space.xl, paddingBottom: space.lg },
});
