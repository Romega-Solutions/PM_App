import { supabase } from "@/src/config/supabase";
import { UserMetadata } from "@supabase/supabase-js";
import { authApi } from "@/src/features/auth/api/authApi";
import { isBetaDemoModeEnabled } from "@/src/features/auth/demoMode";
import { useSignupStore } from "@/src/stores/signupStore";
import { useAuthStore } from "@/src/stores/authStore";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";
import { MailCheck } from "lucide-react-native";
import { AppText, Button, Screen, color, radius, space } from "@/src/ui";

// Between sign-up steps 1 and 2 (redesign, Dec 2026). Email verification is a
// system step, so it has no step number. Polling and resend logic are unchanged.

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    email?: string;
    firstName?: string;
    userType?: string;
  }>();

  const getSignupData = useSignupStore((state) => state.getSignupData);
  const startDemoSession = useAuthStore((state) => state.startDemoSession);

  const [email, setEmail] = useState(params.email);
  const [firstName, setFirstName] = useState(params.firstName);
  const [userType, setUserType] = useState(params.userType);

  const didNavigate = useRef(false);
  const [isCheckingManually, setIsCheckingManually] = useState(false);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );


  // 📦 Load from Zustand if params missing
  useEffect(() => {
    if (!email || !firstName || !userType) {
      const storedData = getSignupData();

      if (storedData) {
        setEmail(storedData.email);
        setFirstName(storedData.firstName);
        setUserType(storedData.userType);
      } else {
        Alert.alert("Session Expired", "Please sign up again.", [
          {
            text: "OK",
            onPress: () => router.replace("/(auth)/signup"),
          },
        ]);
      }
    }
  }, [email, firstName, getSignupData, router, userType]);

  const goNext = useCallback(
    (metadata?: UserMetadata) => {
      if (didNavigate.current) return;
      didNavigate.current = true;

      const finalFirstName = metadata?.first_name || firstName || "";
      const finalUserType = metadata?.user_type || userType || "";

      router.replace({
        pathname: "/(auth)/verification-success",
        params: {
          firstName: finalFirstName,
          userType: finalUserType,
        },
      });
    },
    [router, firstName, userType],
  );

  useEffect(() => {
    const checkExistingSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user?.email_confirmed_at) {
        setTimeout(() => {
          goNext(session.user.user_metadata);
        }, 1000);
      }
    };

    checkExistingSession();

    // 🔄 Start auto-polling every 5 seconds to check if email was verified
    pollingIntervalRef.current = setInterval(async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user?.email_confirmed_at) {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
        }
        goNext(session.user.user_metadata);
      }
    }, 5000); // Check every 5 seconds

    // Cleanup on unmount
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [goNext]);

  const handleManualCheck = async () => {
    try {
      setIsCheckingManually(true);

      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();

      let verifiedSession = currentSession;

      if (currentSession) {
        const {
          data: { session: refreshedSession },
        } = await supabase.auth.refreshSession();

        verifiedSession = refreshedSession ?? currentSession;
      }

      if (verifiedSession?.user?.email_confirmed_at) {
        goNext(verifiedSession.user.user_metadata);
        return;
      }

      Alert.alert(
        "Not verified yet",
        "Tap the newest link in your email, then try again. Verified in another browser? Sign in instead.",
        [
          {
            text: "Open Email",
            onPress: openEmailApp,
          },
          {
            text: "Back to Sign In",
            onPress: handleBackToSignIn,
          },
          {
            text: "OK",
            style: "cancel",
          },
        ],
      );
    } catch {
      console.error("Manual email verification check failed.");
      Alert.alert(
        "Couldn't check",
        "Check your connection and try again.",
      );
    } finally {
      setIsCheckingManually(false);
    }
  };

  const openEmailApp = async () => {
    try {
      const gmailScheme = "googlegmail://";
      const mailto = "mailto:";
      if (await Linking.canOpenURL(gmailScheme)) {
        await Linking.openURL(gmailScheme);
        return;
      }
      if (await Linking.canOpenURL(mailto)) {
        await Linking.openURL(mailto);
        return;
      }
      await Linking.openURL("https://mail.google.com");
    } catch {
      console.error("Error opening email app.");
    }
  };

  const handleResend = async () => {
    if (!email) {
      Alert.alert("Error", "No email address found");
      return;
    }

    try {
      await authApi.resendVerificationEmail(email);

      Alert.alert(
        "Email sent",
        "We sent a new link. It works for 1 hour.",
      );
    } catch {
      console.error("Verification email resend failed.");
      Alert.alert("Error", "Something went wrong. Please try again.");
    }
  };

  const handleBackToSignIn = () => {
    router.replace("/(auth)/signin");
  };

  const handleBetaPreview = () => {
    startDemoSession();
    router.replace("/(main)");
  };

  return (
    <Screen
      edges={["top", "bottom"]}
      footer={
        <>
          <Button label="Open email app" onPress={openEmailApp} fullWidth />
          <Button
            label="I opened the link"
            variant="secondary"
            onPress={handleManualCheck}
            loading={isCheckingManually}
            fullWidth
          />
          <Button label="Send a new link" variant="ghost" onPress={handleResend} />
          {isBetaDemoModeEnabled() ? (
            <Button label="Continue in preview" variant="ghost" onPress={handleBetaPreview} />
          ) : null}
        </>
      }
    >
      <View style={styles.body}>
        <View style={styles.icon}>
          <MailCheck size={32} color={color.accentText} />
        </View>
        <AppText variant="title" align="center" accessibilityRole="header">
          Check your email
        </AppText>
        <AppText tone="secondary" align="center">
          {email ? `Tap the link we sent to ${email}.` : "Tap the link we sent you."}
        </AppText>
        <AppText variant="small" tone="muted" align="center">
          This screen moves on by itself once you do.
        </AppText>
        <Button label="Back to sign in" variant="ghost" onPress={handleBackToSignIn} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md },
  icon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.sm,
  },
});
