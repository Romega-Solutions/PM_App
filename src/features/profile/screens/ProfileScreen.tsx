/**
 * Profile tab (redesign, Dec 2026).
 * Your photo, name, age, city and verified state; one Get verified card until
 * you're verified; Edit and Preview; settings as one list; Log out.
 * Loading, logout and the demo preview switch are unchanged.
 */

import { useRouter } from "expo-router";
import {
  BadgeCheck,
  Bell,
  CircleHelp,
  Info,
  LogOut,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, StyleSheet, View } from "react-native";

import { supabase } from "@/src/config/supabase";
import { accountApi } from "@/src/features/account/api/accountApi";
import { UserType } from "@/src/features/auth/api/authApi";
import { type DemoPreviewUserType } from "@/src/features/auth/demoMode";
import { ProfileView } from "@/src/features/matching/components/ProfileView";
import { useDemoMatchingStore } from "@/src/stores/demoMatchingStore";
import { useAuthStore } from "@/src/stores/authStore";
import { useChatStore } from "@/src/stores/chatStore";
import { useMessageStore } from "@/src/stores/messageStore";
import { useProfileStore } from "@/src/stores/profileStore";
import { resolveProfilePhotoUrls } from "../api/profilePhotoUrls";
import {
  AppText,
  Avatar,
  Button,
  Chip,
  EmptyState,
  GET_VERIFIED_BODY,
  GET_VERIFIED_TITLE,
  Header,
  IconButton,
  ListRow,
  Screen,
  Section,
  color,
  radius,
  space,
} from "@/src/ui";
import {
  clearDemoProfileOverrides,
  getDemoProfileScreenData,
} from "../data/demoProfileStore";

/**
 * Profile data interface
 */
export interface ProfileData {
  firstName: string | null;
  lastName: string | null;
  age: number | null;
  userType: UserType | null;
  location: string | null;
  photoUri: string | null;
  isVerified: boolean;
}

type ProfileRow = {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  age?: number | null;
  user_type?: string | null;
  location_name?: string | null;
  photos?: string[] | null;
  is_verified?: boolean | null;
};

function cleanString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function cleanAge(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}

function cleanUserType(value: unknown): UserType | null {
  return value === "filipina" || value === "foreigner" ? value : null;
}

function cleanPhotos(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((photo): photo is string => cleanString(photo) !== null)
    : [];
}

export function createProfileData(profileFromDB: ProfileRow): ProfileData {
  const photosArray = cleanPhotos(profileFromDB.photos);
  const firstPhoto =
    photosArray.find((photo) => photo.startsWith("http")) ?? null;

  return {
    firstName: cleanString(profileFromDB.first_name),
    lastName: cleanString(profileFromDB.last_name),
    age: cleanAge(profileFromDB.age),
    userType: cleanUserType(profileFromDB.user_type),
    location: cleanString(profileFromDB.location_name),
    photoUri: firstPhoto,
    isVerified: profileFromDB.is_verified === true,
  };
}

/**
 * ProfileScreen Component
 *
 * Displays user profile with settings menu.
 * Integrates with Zustand for global state.
 */
export const ProfileScreen: React.FC = () => {
  const router = useRouter();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isDemoMode = useAuthStore((state) => state.isDemoMode);
  const demoUserType = useAuthStore((state) => state.demoUserType);
  const startDemoSession = useAuthStore((state) => state.startDemoSession);
  const endDemoSession = useAuthStore((state) => state.endDemoSession);
  const resetDemoMatching = useDemoMatchingStore(
    (state) => state.resetDemoMatching,
  );
  const clearChat = useChatStore((state) => state.clearChat);
  const clearMessageCache = useMessageStore((state) => state.clearCache);

  // Zustand store
  const { setProfile, clearProfile } = useProfileStore();

  // Fetch profile data on mount
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        if (isDemoMode) {
          setProfileData(getDemoProfileScreenData(demoUserType));
          setLoading(false);
          return;
        }

        // Get current session
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          setProfileData(null);
          setLoading(false);
          router.replace("/(auth)/welcome");
          return;
        }

        const userId = session.user.id;

        // Fetch profile from Supabase
        const { data: profileFromDB, error } = await supabase
          .from("profiles")
          .select(
            "id, email, first_name, last_name, age, user_type, gender, location_name, photos, is_verified",
          )
          .eq("id", userId)
          .single();

        if (error) {
          console.warn("Failed to fetch profile.");
          setProfileData(null);
          setLoading(false);
          return;
        }

        if (profileFromDB) {
          // profile-photos is private: turn stored paths into signed links.
          const photosArray = await resolveProfilePhotoUrls(
            cleanPhotos(profileFromDB.photos),
          );
          const data = createProfileData({
            ...profileFromDB,
            photos: photosArray,
          });

          // Update local state
          setProfileData(data);

          // Update Zustand store
          setProfile({
            id: profileFromDB.id,
            firstName: data.firstName ?? "",
            lastName: data.lastName ?? "",
            age: data.age ?? 0,
            location: data.location ?? "",
            photos: photosArray,
            isVerified: data.isVerified,
          });
        }
      } catch {
        console.warn("Failed to fetch profile data.");
        setProfileData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [demoUserType, isDemoMode, router, setProfile]);

  // Handle logout
  const handleLogout = async () => {
    try {
      if (isDemoMode) {
        endDemoSession();
        clearProfile();
        router.replace("/(auth)/welcome");
        return;
      }

      // Sign out from Supabase
      await supabase.auth.signOut();

      // Clear Zustand store
      clearProfile();

      // Clear local storage
      accountApi.clearBasicInfo();
      accountApi.clearLocation();
      accountApi.clearPreferences();
      accountApi.clearVerification();

      router.replace("/(auth)/welcome");
    } catch {
      console.error("Error during logout.");
      router.replace("/(auth)/welcome");
    }
  };

  const handleSwitchDemoPreview = (nextUserType: DemoPreviewUserType) => {
    if (nextUserType === demoUserType) return;

    resetDemoMatching();
    clearMessageCache();
    clearChat();
    clearDemoProfileOverrides();
    startDemoSession(nextUserType);
    setProfileData(getDemoProfileScreenData(nextUserType));
  };

  const iconColor = color.textSecondary;
  const go = (route: Parameters<typeof router.push>[0]) => router.push(route);

  if (loading) {
    return (
      <Screen header={<Header title="Profile" large />}>
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Loading your profile" />
        </View>
      </Screen>
    );
  }

  if (!profileData) {
    return (
      <Screen header={<Header title="Profile" large />}>
        <EmptyState
          title="Profile didn't load"
          body="Sign in again to see your profile."
          actionLabel="Go to sign in"
          onAction={() => router.replace("/(auth)/welcome")}
        />
      </Screen>
    );
  }

  const name = profileData.firstName || "You";
  const details = [profileData.age ? String(profileData.age) : null, profileData.location?.split(",")[0]]
    .filter(Boolean)
    .join(" · ");

  return (
    <Screen header={<Header title="Profile" large preview={isDemoMode} />} padded={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.identity}>
          <Avatar name={name} uri={profileData.photoUri} size={112} ring={profileData.isVerified} />
          <View style={styles.nameRow}>
            <AppText variant="name" accessibilityRole="header">
              {name}
            </AppText>
            {profileData.isVerified ? (
              <BadgeCheck size={22} color={color.verified} accessibilityLabel="Verified" />
            ) : null}
          </View>
          {details ? <AppText tone="secondary">{details}</AppText> : null}
          <View style={styles.identityActions}>
            <Button
              label="Edit profile"
              variant="secondary"
              icon={<Pencil size={18} color={color.text} />}
              onPress={() => go("/(main)/profile-settings/edit")}
            />
            <Button label="Preview" variant="secondary" onPress={() => setPreviewOpen(true)} />
          </View>
        </View>

        {!profileData.isVerified ? (
          <View style={styles.verifyCard}>
            <View style={styles.verifyCopy}>
              <AppText variant="heading">{GET_VERIFIED_TITLE}</AppText>
              <AppText tone="secondary">{GET_VERIFIED_BODY}</AppText>
            </View>
            <Button
              label={GET_VERIFIED_TITLE}
              icon={<ShieldCheck size={18} color={color.onAccent} />}
              onPress={() =>
                go({
                  pathname: "/(auth)/account-setup/verification-upload",
                  params: { from: "profile", ...(profileData.userType ? { userType: profileData.userType } : {}) },
                })
              }
              fullWidth
            />
          </View>
        ) : null}

        {isDemoMode ? (
          <Section title="Preview as" grouped={false}>
            <View style={styles.demoSwitch}>
              <Chip
                label="Outside the Philippines"
                selected={demoUserType === "foreigner"}
                onPress={() => handleSwitchDemoPreview("foreigner")}
              />
              <Chip
                label="In the Philippines"
                selected={demoUserType === "filipina"}
                onPress={() => handleSwitchDemoPreview("filipina")}
              />
            </View>
          </Section>
        ) : null}

        <Section title="Settings">
          <ListRow
            label="Discovery preferences"
            icon={<SlidersHorizontal size={20} color={iconColor} />}
            onPress={() => go("/(main)/profile-settings/preferences")}
          />
          <ListRow
            label="Notifications"
            icon={<Bell size={20} color={iconColor} />}
            onPress={() => go("/(main)/profile-settings/notifications")}
          />
          <ListRow
            label="Privacy and safety"
            icon={<ShieldCheck size={20} color={iconColor} />}
            onPress={() => go("/(main)/profile-settings/privacy")}
          />
          <ListRow
            label="Help"
            icon={<CircleHelp size={20} color={iconColor} />}
            onPress={() => go("/(main)/profile-settings/help")}
          />
          <ListRow
            label="About"
            icon={<Info size={20} color={iconColor} />}
            onPress={() => go("/(main)/profile-settings/about")}
            last
          />
        </Section>

        <Section>
          <ListRow
            label="Log out"
            icon={<LogOut size={20} color={color.danger} />}
            onPress={handleLogout}
            destructive
            chevron={false}
            last
          />
        </Section>
      </ScrollView>

      <Modal visible={previewOpen} animationType="slide" onRequestClose={() => setPreviewOpen(false)}>
        <Screen
          edges={["top", "bottom"]}
          header={
            <Header
              title="How others see you"
              right={
                <IconButton
                  label="Close preview"
                  icon={<X size={24} color={color.text} />}
                  onPress={() => setPreviewOpen(false)}
                />
              }
            />
          }
          scroll
        >
          <ProfileView
            profile={{
              id: "me",
              name,
              age: profileData.age ?? 0,
              location: profileData.location ?? "",
              distance: "",
              image: profileData.photoUri ? { uri: profileData.photoUri } : null,
              verified: profileData.isVerified,
              interests: [],
              bio: "",
            }}
          />
        </Screen>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: space.xl, paddingBottom: space.huge },
  identity: { alignItems: "center", gap: space.sm, paddingTop: space.md },
  nameRow: { flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.sm },
  identityActions: { flexDirection: "row", gap: space.sm, marginTop: space.md },
  verifyCard: {
    marginTop: space.xxl,
    padding: space.xl,
    gap: space.lg,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceHigh,
  },
  verifyCopy: { gap: space.xs },
  demoSwitch: { flexDirection: "row", gap: space.sm },
});
