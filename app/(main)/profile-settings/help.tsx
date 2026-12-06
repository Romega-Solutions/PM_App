// Help (redesign, Dec 2026): three rows and one short note.
// Support is by email: not an emergency service, and never for passwords,
// payment details, ID documents or private message screenshots.
import { useRouter } from "expo-router";
import { CircleHelp, Mail, ShieldAlert } from "lucide-react-native";
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { AppText, Header, ListRow, Notice, Screen, Section, color, space } from "@/src/ui";

const SUPPORT_EMAIL = "support@pinaymate.com";
const EMAIL_WARNING =
  "Do not send passwords, payment details, ID documents, or private message screenshots by email.";

export default function HelpScreen() {
  const router = useRouter();
  // Settings pages open only from Profile, so Back always returns there.
  const back = () => router.navigate("/profile");

  const [openError, setOpenError] = useState<string | null>(null);

  const openUrl = async (url: string, fallbackTitle: string) => {
    setOpenError(null);
    try {
      await Linking.openURL(url);
    } catch {
      // Shown inline: Alert.alert does nothing on web.
      setOpenError(`${fallbackTitle}. Email us at ${SUPPORT_EMAIL}.`);
    }
  };

  const openSupportEmail = (subject: string, body: string) => {
    const params = new URLSearchParams({ subject, body });
    void openUrl(`mailto:${SUPPORT_EMAIL}?${params.toString()}`, "Couldn't open your email app");
  };

  const iconColor = color.textSecondary;

  return (
    <Screen scroll header={<Header title="Help" onBack={back} />}>
      <Section>
        <ListRow
          label="Questions and answers"
          icon={<CircleHelp size={20} color={iconColor} />}
          onPress={() => openUrl("https://pinaymate.com/#faq", "Couldn't open the FAQ")}
        />
        <ListRow
          label="Email support"
          icon={<Mail size={20} color={iconColor} />}
          onPress={() =>
            openSupportEmail(
              "PinayMate support request",
              `Hi PinayMate team,\n\nI need help with:\n\nAccount email:\nDevice:\n\nDetails:\n\n${EMAIL_WARNING}\n`,
            )
          }
        />
        <ListRow
          label="Report a safety concern"
          icon={<ShieldAlert size={20} color={iconColor} />}
          onPress={() =>
            openSupportEmail(
              "PinayMate safety concern",
              `Hi PinayMate team,\n\nI need help with a safety concern.\n\nMy account email:\nOther member name or public profile details:\nWhat happened:\n\n${EMAIL_WARNING} If this is an emergency, I understand I should contact local emergency services first.\n`,
            )
          }
          last
        />
      </Section>

      {openError ? (
        <View style={styles.notice}>
          <Notice text={openError} onDismiss={() => setOpenError(null)} />
        </View>
      ) : null}

      <AppText variant="small" tone="muted" style={styles.note}>
        Support by email. PinayMate support is email-first and is not emergency service, live chat, or instant
        moderation. If anyone is in danger, contact local emergency services first. {EMAIL_WARNING}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  notice: { marginTop: space.lg },
  note: { marginTop: space.lg, marginHorizontal: space.xs },
});
