/**
 * Get verified (redesign, Dec 2026).
 * A selfie and an ID, reviewed privately. Opened from sign-up step 5 or from the
 * Get verified card on Profile (from=profile). Upload logic is unchanged.
 */
import type { UserType } from "@/src/features/auth/api/authApi";
import { useIsDemoSession } from "@/src/features/auth/demoMode";
import {
  AppText,
  Button,
  GET_VERIFIED_TITLE,
  Header,
  Notice,
  Screen,
  color,
  radius,
  space,
} from "@/src/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Camera, CircleCheck, FileText } from "lucide-react-native";
import React, { useCallback, useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useVerificationUpload, type VerificationStatus } from "../hooks/useVerificationUpload";

type StepRowProps = {
  icon: React.ReactNode;
  title: string;
  hint: string;
  done: boolean;
  busy: boolean;
  onPress: () => void;
};

function StepRow({ icon, title, hint, done, busy, onPress }: StepRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={done || busy}
      accessibilityRole="button"
      accessibilityLabel={done ? `${title}, done` : title}
      accessibilityState={{ disabled: done || busy }}
      style={({ pressed }) => [styles.step, pressed && styles.stepPressed]}
    >
      <View style={styles.stepIcon}>{icon}</View>
      <View style={styles.stepCopy}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="small" tone="secondary">
          {done ? "Done" : hint}
        </AppText>
      </View>
      {busy ? (
        <ActivityIndicator color={color.accent} />
      ) : done ? (
        <CircleCheck size={24} color={color.accentText} />
      ) : null}
    </Pressable>
  );
}

const isBusy = (status: VerificationStatus) => status === "processing";

export default function VerificationUploadScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userType?: string; from?: string }>();
  const isDemoMode = useIsDemoSession();
  const fromProfile = params.from === "profile";

  const userType = params.userType as UserType;
  const hasValidUserType = userType === "filipina" || userType === "foreigner";
  const setupUserType: UserType = hasValidUserType ? userType : "foreigner";

  const {
    selfieUri,
    documentUri,
    selfieStatus,
    documentStatus,
    loading,
    error,
    takeSelfie,
    uploadDocument,
    isSubmittedForReview,
  } = useVerificationUpload();

  useEffect(() => {
    if (!hasValidUserType && !isDemoMode && !fromProfile) {
      router.replace("/(auth)/signin");
    }
  }, [fromProfile, hasValidUserType, isDemoMode, router]);

  // Back to wherever Get verified was opened from
  const leave = useCallback(() => {
    if (fromProfile && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace({
      pathname: "/(auth)/account-setup/welcome-complete",
      params: { userType: setupUserType },
    });
  }, [fromProfile, router, setupUserType]);

  if (!hasValidUserType && !isDemoMode && !fromProfile) return null;

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      header={
<Header title={GET_VERIFIED_TITLE} onBack={leave} />
      }
      footer={
        isSubmittedForReview ? (
          <Button label="Done" onPress={leave} fullWidth />
        ) : (
          <Button label="Later" variant="ghost" onPress={leave} />
        )
      }
    >
      <View style={styles.intro}>
        <AppText tone="secondary">
          {isSubmittedForReview
            ? "Thanks. We'll review it and add your badge once it's approved."
            : "Two quick photos. Others see your profile once you're approved."}
        </AppText>
      </View>

      <View style={styles.steps}>
        <StepRow
          icon={<Camera size={22} color={color.text} />}
          title="Take a selfie"
          hint="Good light, just your face."
          done={Boolean(selfieUri)}
          busy={isBusy(selfieStatus)}
          onPress={takeSelfie}
        />
        <StepRow
          icon={<FileText size={22} color={color.text} />}
          title="Add a photo ID"
          hint="A valid government ID."
          done={Boolean(documentUri)}
          busy={isBusy(documentStatus) || (loading && Boolean(selfieUri))}
          onPress={uploadDocument}
        />
      </View>

      {error ? (
        <View style={styles.notice}>
          <Notice text={error} />
        </View>
      ) : null}

      <AppText variant="small" tone="muted" style={styles.privacy}>
        Only our review team sees these. A badge confirms who someone is, not their intentions.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { paddingTop: space.sm, paddingBottom: space.xl },
  steps: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
    overflow: "hidden",
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.lg,
    minHeight: 72,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
  },
  stepPressed: { backgroundColor: color.surfaceHigh },
  stepIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCopy: { flex: 1, gap: 2 },
  notice: { marginTop: space.lg },
  privacy: { marginTop: space.lg },
});
