// Report a member (redesign, Dec 2026): a reason, optional details, block too, Send.
// Private to moderation. Support reviews reports; this is not an emergency channel
// and does not promise an instant moderation action. Report and block logic is unchanged.
import { useLocalSearchParams, useRouter } from "expo-router";
import { X } from "lucide-react-native";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { isSeedProfileId } from "@/src/features/matching/data/seedProfiles";
import { isSeedConversationId } from "@/src/features/messaging/data/seedConversations";
import { reportSafetyConcern } from "@/src/features/safety/workflows/reportSafetyConcern";
import { blockUser, type SubmitUserReportInput } from "@/src/features/safety/api/safetyApi";
import { useAuthStore } from "@/src/stores/authStore";
import { useDemoMatchingStore } from "@/src/stores/demoMatchingStore";
import { useMessageStore } from "@/src/stores/messageStore";
import {
  AppText,
  Button,
  Chip,
  Header,
  IconButton,
  Notice,
  Screen,
  Section,
  TextField,
  ToggleRow,
  color,
  space,
} from "@/src/ui";

type ReportSource = NonNullable<SubmitUserReportInput["source"]>;

const REPORT_SOURCES = new Set<ReportSource>(["chat", "profile", "likes", "discovery", "app"]);
const MAX_DETAILS = 800;

// `value` is what moderation receives (unchanged); `label` is what the member taps.
const REASONS = [
  { label: "Fake profile", value: "Fake profile or impersonation" },
  { label: "Harassment", value: "Harassment or abusive messages" },
  { label: "Scam or money request", value: "Scam, money request, or suspicious behavior" },
  { label: "Inappropriate photos", value: "Inappropriate photos or content" },
  { label: "Something else", value: "Other safety concern" },
];

type Outcome = { text: string; done: boolean };

function getSafeReportSource(source?: string): ReportSource {
  if (source && REPORT_SOURCES.has(source as ReportSource)) {
    return source as ReportSource;
  }
  return "app";
}

export default function ReportUserModal() {
  const router = useRouter();
  const isDemoMode = useAuthStore((state) => state.isDemoMode);
  const hideDemoProfile = useDemoMatchingStore((state) => state.hideProfile);
  const hideDemoConversation = useMessageStore((state) => state.hideDemoConversation);
  const { userId, userName, conversationId, source, isDemo } = useLocalSearchParams<{
    userId?: string;
    userName?: string;
    conversationId?: string;
    source?: string;
    isDemo?: string;
  }>();

  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [shouldBlock, setShouldBlock] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [blockRetrying, setBlockRetrying] = useState(false);
  const [reportSentWithoutBlock, setReportSentWithoutBlock] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const reportedName = userName || "this member";
  const reportSource = getSafeReportSource(source);
  const isSeedReport =
    isDemoMode ||
    isDemo === "true" ||
    (userId ? isSeedProfileId(userId) : false) ||
    (conversationId ? isSeedConversationId(conversationId) : false);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const hideSeedMember = (alsoHideChat: boolean) => {
    if (userId && isSeedProfileId(userId)) hideDemoProfile(userId);
    if (alsoHideChat && conversationId && isSeedConversationId(conversationId)) {
      hideDemoConversation(conversationId);
    }
  };

  const handleSubmit = async () => {
    setFormError(null);
    setReportSentWithoutBlock(false);
    setOutcome(null);

    if (!userId) {
      setFormError("This member could not be identified. Go back and try again.");
      return;
    }
    if (!reason) {
      setFormError("Choose a reason.");
      return;
    }

    setSubmitting(true);

    if (isSeedReport) {
      hideSeedMember(shouldBlock);
      setSubmitting(false);
      setOutcome({
        done: true,
        text: shouldBlock
          ? "Preview only: no real report or block was sent."
          : "Preview only: no real report was sent.",
      });
      return;
    }

    const result = await reportSafetyConcern({
      reportedUserId: userId,
      reason,
      details,
      conversationId,
      source: reportSource,
      blockAfterReport: shouldBlock,
    });

    setSubmitting(false);

    if (!result.reportSent) {
      setFormError(result.error || "The report was not sent. Check your connection and try again.");
      return;
    }

    if (result.blockError) {
      setReportSentWithoutBlock(true);
      setFormError("Report sent, but blocking didn't finish. Retry block; your report won't be sent twice.");
      return;
    }

    setOutcome({
      done: true,
      text: result.blocked
        ? `Report sent and ${reportedName} is blocked. Support will review it.`
        : "Report sent. Support will review it.",
    });
  };

  const handleRetryBlock = async () => {
    setFormError(null);

    if (!userId) {
      setFormError("This member could not be identified. Go back and try again.");
      return;
    }

    if (isSeedReport) {
      hideSeedMember(true);
      setReportSentWithoutBlock(false);
      setOutcome({ done: true, text: "Preview only: no real block was sent." });
      return;
    }

    setBlockRetrying(true);
    const result = await blockUser(userId);
    setBlockRetrying(false);

    if (!result.success) {
      setFormError(
        result.error || "Report sent. Blocking still didn't finish. You can block from the chat or profile menu.",
      );
      return;
    }

    setReportSentWithoutBlock(false);
    setOutcome({ done: true, text: `${reportedName} is blocked. Your report was already sent.` });
  };

  const busy = submitting || blockRetrying;
  const finished = Boolean(outcome?.done);

  const footer = finished ? (
    <Button label="Close" onPress={close} fullWidth />
  ) : reportSentWithoutBlock ? (
    <View style={styles.footer}>
      <Button label="Retry block" onPress={handleRetryBlock} loading={blockRetrying} disabled={busy} fullWidth />
      <Button label="Close" variant="ghost" onPress={close} disabled={busy} />
    </View>
  ) : (
    <Button
      label="Send report"
      onPress={handleSubmit}
      loading={submitting}
      disabled={busy}
      fullWidth
      accessibilityHint="Sends this private safety report to moderation"
    />
  );

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen
        scroll
        edges={["top", "bottom"]}
        header={
          <Header
            title={`Report ${reportedName}`}
            large={false}
            right={
              <IconButton
                label="Close report"
                icon={<X size={22} color={color.text} />}
                onPress={busy ? () => undefined : close}
              />
            }
          />
        }
        footer={footer}
      >
        {outcome || formError ? (
          <View style={styles.notice}>
            <Notice text={(outcome?.text ?? formError) as string} />
          </View>
        ) : null}

        {finished ? null : (
          <>
            <View style={styles.group}>
              <AppText variant="smallStrong" tone="secondary">
                What happened?
              </AppText>
              <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Report reason">
                {REASONS.map((item) => (
                  <Chip
                    key={item.value}
                    label={item.label}
                    selected={reason === item.value}
                    onPress={() => {
                      setReason(item.value);
                      setFormError(null);
                    }}
                  />
                ))}
              </View>
            </View>

            <View style={styles.group}>
              <TextField
                label="Details (optional)"
                value={details}
                onChangeText={(value) => setDetails(value.slice(0, MAX_DETAILS))}
                multiline
                textAlignVertical="top"
                style={styles.details}
                hint="No passwords, payment details or ID numbers."
              />
            </View>

            <Section>
              <ToggleRow
                label={`Also block ${reportedName}`}
                description={shouldBlock ? "Recommended" : "They may still be able to contact you."}
                value={shouldBlock}
                onChange={setShouldBlock}
                disabled={busy || reportSentWithoutBlock}
                last
              />
            </Section>

            <AppText variant="small" tone="muted" style={styles.note}>
              Private. They won't know it was you. This is not an emergency channel and
              {" "}does not promise an instant moderation action. If you're in danger, contact local emergency services.
            </AppText>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  notice: { marginTop: space.sm, marginBottom: space.md },
  group: { gap: space.sm, marginTop: space.lg },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  details: { minHeight: 112, paddingTop: space.md },
  note: { marginTop: space.lg },
  footer: { gap: space.xs },
});
