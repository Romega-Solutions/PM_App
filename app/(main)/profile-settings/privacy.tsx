import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import {
  accountApi,
  DEFAULT_PRIVACY_SETTINGS,
  type PrivacySettings,
} from "@/src/features/account/api/accountApi";
import {
  getDemoPrivacySettings,
  saveDemoPrivacySettings,
} from "@/src/features/profile/data/demoSettingsStore";
import { useAuthStore } from "@/src/stores/authStore";
import { Eye, EyeOff, Lock, Shield, type LucideIcon, UserX } from "lucide-react-native";
import React from "react";
import { ActivityIndicator, Alert, Platform, StyleSheet, View } from "react-native";
import { AppText, Button, Header, ListRow, Notice, Screen, Section, ToggleRow, color, space } from "@/src/ui";

const PRIVACY_LOAD_ERROR =
  "Privacy settings didn't load. Check your connection and try again.";
const PRIVACY_SAVE_ERROR =
  "That change didn't save. Check your connection and try again.";
const DELETION_REQUEST_ERROR =
  "Your deletion request was not sent. Check your connection and try again.";

type PrivacySettingKey =
  | "showOnlineStatus"
  | "showDistance"
  | "readReceipts"
  | "profileVisible";

type DeletionRequestFeedback = {
  type: "success" | "error";
  title: string;
  message: string;
};

function formatPrivacyUpdatedAt(value?: string) {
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

export default function PrivacyScreen() {
  const router = useRouter();
  const isDemoMode = useAuthStore((state) => state.isDemoMode);
  const [isRequestingDeletion, setIsRequestingDeletion] = React.useState(false);
  const [settings, setSettings] = React.useState<PrivacySettings>(
    DEFAULT_PRIVACY_SETTINGS,
  );
  const [isLoadingSettings, setIsLoadingSettings] = React.useState(true);
  const [savingSetting, setSavingSetting] =
    React.useState<PrivacySettingKey | null>(null);
  const [deletionFeedback, setDeletionFeedback] =
    React.useState<DeletionRequestFeedback | null>(null);
  const [settingsLoadError, setSettingsLoadError] = React.useState<
    string | null
  >(null);
  const [reloadAttempt, setReloadAttempt] = React.useState(0);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const updatedAtLabel = React.useMemo(
    () => formatPrivacyUpdatedAt(settings.updatedAt),
    [settings.updatedAt],
  );

  React.useEffect(() => {
    let isMounted = true;

    const loadPrivacySettings = async () => {
      if (isMounted) {
        setIsLoadingSettings(true);
        setSettingsLoadError(null);
      }

      if (isDemoMode) {
        if (isMounted) {
          setSettings(getDemoPrivacySettings());
          setIsLoadingSettings(false);
        }
        return;
      }

      try {
        const loadedSettings = await accountApi.getPrivacySettings();
        if (isMounted) {
          setSettings(loadedSettings);
        }
      } catch {
        if (isMounted) {
          setSettingsLoadError(PRIVACY_LOAD_ERROR);
        }
      } finally {
        if (isMounted) {
          setIsLoadingSettings(false);
        }
      }
    };

    loadPrivacySettings();

    return () => {
      isMounted = false;
    };
  }, [isDemoMode, reloadAttempt]);

  const saveSetting = async (key: PrivacySettingKey, value: boolean) => {
    if (isLoadingSettings || savingSetting || settingsLoadError) {
      return;
    }

    if (settings[key] === value) {
      return;
    }

    Haptics.selectionAsync();

    const previousSettings = settings;
    const nextSettings = { ...settings, [key]: value };

    setSettings(nextSettings);
    setSavingSetting(key);
    setSaveError(null);

    if (isDemoMode) {
      setSettings(saveDemoPrivacySettings(nextSettings));
      setSavingSetting(null);
      return;
    }

    try {
      const savedSettings = await accountApi.savePrivacySettings(nextSettings);
      setSettings(savedSettings);
    } catch {
      setSettings(previousSettings);
      setSaveError(PRIVACY_SAVE_ERROR);
    } finally {
      setSavingSetting(null);
    }
  };

  const privacySettings: {
    key: PrivacySettingKey;
    title: string;
    description: string;
    enabledLabel: string;
    disabledLabel: string;
    icon: LucideIcon;
  }[] = [
    {
      key: "showOnlineStatus",
      title: "Show when I'm active",
      description:
        "Matches can see when you're online.",
      enabledLabel: "Visible",
      disabledLabel: "Hidden",
      icon: Eye,
    },
    {
      key: "showDistance",
      title: "Show my distance",
      description:
        "An approximate distance on your profile.",
      enabledLabel: "Shown",
      disabledLabel: "Hidden",
      icon: Shield,
    },
    {
      key: "readReceipts",
      title: "Read receipts",
      description:
        "Matches can see when you've read a message.",
      enabledLabel: "On",
      disabledLabel: "Off",
      icon: EyeOff,
    },
    {
      key: "profileVisible",
      title: "Show me in Discover",
      description: "Turn off to take a break.",
      enabledLabel: "Discoverable",
      disabledLabel: "Hidden",
      icon: Lock,
    },
  ];

  const submitDeletionRequest = async () => {
    setDeletionFeedback(null);
    setIsRequestingDeletion(true);

    if (isDemoMode) {
      setIsRequestingDeletion(false);
      setDeletionFeedback({
        type: "success",
        title: "Demo request recorded",
        message:
          "No account deletion request was sent. This preview keeps the real support workflow ready for live accounts.",
      });
      return;
    }

    const result = await accountApi.requestAccountDeletion();
    setIsRequestingDeletion(false);

    if (!result.success) {
      setDeletionFeedback({
        type: "error",
        title: "Request not sent",
        message: DELETION_REQUEST_ERROR,
      });
      return;
    }

    setDeletionFeedback({
      type: "success",
      title: "Deletion request received",
      message: `Your request is ${
        result.status ?? "pending"
      } for support review. It does not instantly erase your account, matches, messages, or verification records, and support may contact you before closing the request.`,
    });
  };

  const confirmDeletionRequest = () => {
    if (Platform.OS === "web") {
      const shouldSubmit =
        typeof window !== "undefined" &&
        window.confirm(
          "Request account deletion? This sends a secure deletion request to PinayMate support. It does not instantly delete your account, matches, messages, or verification records.",
        );

      if (shouldSubmit) {
        void submitDeletionRequest();
      }
      return;
    }

    Alert.alert(
      "Request account deletion?",
      "This sends a secure deletion request to PinayMate support. It does not instantly delete your account, matches, messages, or verification records, and support may contact you before closing the request.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Submit Request",
          style: "destructive",
          onPress: submitDeletionRequest,
        },
      ],
    );
  };

  // Settings pages open only from Profile, so Back always returns there.
  const back = () => router.navigate("/profile");
  const locked = isLoadingSettings || savingSetting !== null || !!settingsLoadError;
  const notice =
    settingsLoadError ??
    saveError ??
    (deletionFeedback ? `${deletionFeedback.title}. ${deletionFeedback.message}` : null) ??
    (!isLoadingSettings && !settings.profileVisible
      ? "Your profile is hidden. New people won't see you in Discover while this is off."
      : null);

  return (
    <Screen scroll header={<Header title="Privacy and safety" onBack={back} />}>
      {isLoadingSettings ? (
        <View style={styles.loading}>
          <ActivityIndicator color={color.accent} accessibilityLabel="Loading privacy settings" />
        </View>
      ) : null}

      {notice ? (
        <View style={styles.notice}>
          <Notice text={notice} />
          {settingsLoadError ? (
            <Button label="Try again" variant="secondary" onPress={() => setReloadAttempt((attempt) => attempt + 1)} />
          ) : null}
        </View>
      ) : null}

      <Section>
        {privacySettings.map(({ key, title, description, icon: Icon }, index) => (
          <ToggleRow
            key={key}
            label={title}
            description={description}
            icon={<Icon size={20} color={color.textSecondary} />}
            value={settings[key]}
            onChange={(value) => saveSetting(key, value)}
            disabled={locked}
            busy={savingSetting === key}
            last={index === privacySettings.length - 1}
          />
        ))}
      </Section>

      <Section title="Account">
        <ListRow
          label={isRequestingDeletion ? "Sending request..." : "Request Account Deletion"}
          icon={<UserX size={20} color={color.danger} />}
          onPress={isRequestingDeletion ? undefined : confirmDeletionRequest}
          destructive
          chevron={false}
          accessibilityHint="Account deletion is reviewed by support, who may contact you before closing the request."
          last
        />
      </Section>

      {updatedAtLabel ? (
        <AppText variant="caption" tone="muted" style={styles.footnote}>
          {`Last saved ${updatedAtLabel}`}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingTop: space.lg, alignItems: "center" },
  notice: { gap: space.sm, marginTop: space.lg },
  footnote: { marginTop: space.lg, marginHorizontal: space.xs },
});
