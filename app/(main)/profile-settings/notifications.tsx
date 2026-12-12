import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import {
  accountApi,
  DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferences,
} from "@/src/features/account/api/accountApi";
import {
  getDemoNotificationPreferences,
  saveDemoNotificationPreferences,
} from "@/src/features/profile/data/demoSettingsStore";
import { useAuthStore } from "@/src/stores/authStore";
import { Bell, Heart, Mail, MessageCircle, Users } from "lucide-react-native";
import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { AppText, Button, Header, Notice, Screen, Section, ToggleRow, color, space } from "@/src/ui";

const NOTIFICATION_LOAD_ERROR =
  "Notification settings didn't load. Check your connection and try again.";
const NOTIFICATION_SAVE_ERROR =
  "That change didn't save. Check your connection and try again.";

type NotificationPreferenceKey =
  | "pushEnabled"
  | "newMatches"
  | "newMessages"
  | "newLikes"
  | "emailUpdates";

function formatNotificationUpdatedAt(value?: string) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function NotificationsScreen() {
  const router = useRouter();
  const isDemoMode = useAuthStore((state) => state.isDemoMode);

  const [preferences, setPreferences] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [isLoadingPreferences, setIsLoadingPreferences] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingPreference, setSavingPreference] =
    useState<NotificationPreferenceKey | null>(null);
  const [saveError, setSaveError] = useState<{
    key: NotificationPreferenceKey;
    message: string;
  } | null>(null);
  const [reloadAttempt, setReloadAttempt] = useState(0);
  const deliveryStatus =
    "Preference saved for your account. Delivery depends on your device and contact settings.";
  const updatedAtLabel = React.useMemo(
    () => formatNotificationUpdatedAt(preferences.updatedAt),
    [preferences.updatedAt],
  );

  React.useEffect(() => {
    let isMounted = true;

    const loadPreferences = async () => {
      if (isMounted) {
        setIsLoadingPreferences(true);
        setLoadError(null);
        setSaveError(null);
      }

      if (isDemoMode) {
        if (isMounted) {
          setPreferences(getDemoNotificationPreferences());
          setIsLoadingPreferences(false);
        }
        return;
      }

      try {
        const loadedPreferences = await accountApi.getNotificationPreferences();
        if (isMounted) {
          setPreferences(loadedPreferences);
        }
      } catch {
        if (isMounted) {
          setLoadError(NOTIFICATION_LOAD_ERROR);
                  }
      } finally {
        if (isMounted) {
          setIsLoadingPreferences(false);
        }
      }
    };

    loadPreferences();

    return () => {
      isMounted = false;
    };
  }, [isDemoMode, reloadAttempt]);

  const savePreference = async (
    key: NotificationPreferenceKey,
    value: boolean,
  ) => {
    if (isLoadingPreferences || savingPreference || loadError) {
      return;
    }

    if (preferences[key] === value) {
      return;
    }

    Haptics.selectionAsync();

    const previousPreferences = preferences;
    const nextPreferences = { ...preferences, [key]: value };

    if (key === "pushEnabled" && !value) {
      nextPreferences.newMatches = false;
      nextPreferences.newMessages = false;
      nextPreferences.newLikes = false;
    }

    setPreferences(nextPreferences);
    setSavingPreference(key);
    setSaveError(null);

    if (isDemoMode) {
      setPreferences(saveDemoNotificationPreferences(nextPreferences));
      setSavingPreference(null);
      return;
    }

    try {
      const savedPreferences =
        await accountApi.saveNotificationPreferences(nextPreferences);
      setPreferences(savedPreferences);
    } catch {
      setPreferences(previousPreferences);
      setSaveError({ key, message: NOTIFICATION_SAVE_ERROR });
          } finally {
      setSavingPreference(null);
    }
  };

  const pushEnabled = preferences.pushEnabled;
  const newMatches = preferences.newMatches;
  const newMessages = preferences.newMessages;
  const newLikes = preferences.newLikes;
  const emailNotifications = preferences.emailUpdates;
  const isPreferenceLocked =
    isLoadingPreferences || savingPreference !== null || !!loadError;

  const iconColor = color.textSecondary;
  // Settings pages open only from Profile, so Back always returns there.
  const back = () => router.navigate("/profile");
  const typeLocked = !pushEnabled || isPreferenceLocked;
  const notice = loadError ?? saveError?.message ?? null;

  return (
    <Screen scroll header={<Header title="Notifications" onBack={back} />}>
      {isLoadingPreferences ? (
        <View style={styles.loading}>
          <ActivityIndicator color={color.accent} accessibilityLabel="Loading notification settings" />
        </View>
      ) : null}

      {notice ? (
        <View style={styles.notice}>
          <Notice text={notice} />
          {loadError ? (
            <Button label="Try again" variant="secondary" onPress={() => setReloadAttempt((attempt) => attempt + 1)} />
          ) : null}
        </View>
      ) : null}

      <Section>
        <ToggleRow
          label="Push notifications"
          icon={<Bell size={20} color={iconColor} />}
          value={pushEnabled}
          onChange={(value) => savePreference("pushEnabled", value)}
          disabled={isPreferenceLocked}
          busy={savingPreference === "pushEnabled"}
          accessibilityHint={`Save your device-notification preference. ${deliveryStatus}`}
          last
        />
      </Section>

      <Section title="Notify me about">
        <ToggleRow
          label="New matches"
          icon={<Heart size={20} color={iconColor} />}
          value={newMatches}
          onChange={(value) => savePreference("newMatches", value)}
          disabled={typeLocked}
          busy={savingPreference === "newMatches"}
          accessibilityHint={deliveryStatus}
        />
        <ToggleRow
          label="New messages"
          icon={<MessageCircle size={20} color={iconColor} />}
          value={newMessages}
          onChange={(value) => savePreference("newMessages", value)}
          disabled={typeLocked}
          busy={savingPreference === "newMessages"}
          accessibilityHint={deliveryStatus}
        />
        <ToggleRow
          label="New likes"
          icon={<Users size={20} color={iconColor} />}
          value={newLikes}
          onChange={(value) => savePreference("newLikes", value)}
          disabled={typeLocked}
          busy={savingPreference === "newLikes"}
          accessibilityHint={deliveryStatus}
          last
        />
      </Section>

      <Section title="Email">
        <ToggleRow
          label="Email updates"
          description="Get account, safety, and product updates by email."
          icon={<Mail size={20} color={iconColor} />}
          value={emailNotifications}
          onChange={(value) => savePreference("emailUpdates", value)}
          disabled={isPreferenceLocked}
          busy={savingPreference === "emailUpdates"}
          accessibilityHint="Preference saved for your account. Email delivery depends on the email address on your account."
          last
        />
      </Section>

      <AppText
        variant="small"
        tone="muted"
        style={styles.footnote}
        accessibilityLabel="These preferences are saved to your PinayMate account. Delivery depends on your device settings and account contact details."
      >
        {`Push and email delivery depend on your device settings and the contact details on your account.${
          updatedAtLabel ? ` Last saved ${updatedAtLabel}.` : ""
        }`}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingTop: space.lg, alignItems: "center" },
  notice: { gap: space.sm, marginTop: space.lg },
  footnote: { marginTop: space.lg, marginHorizontal: space.xs },
});
