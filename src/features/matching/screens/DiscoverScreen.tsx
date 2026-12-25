/**
 * DiscoverScreen (redesign, Dec 2026)
 *
 * One member at a time: scroll their profile, then Pass or Like at the bottom.
 * Report and Block live in the ⋯ menu on the first photo.
 * Data, demo-mode and matching logic are unchanged from the swipe version.
 */

import { supabase } from "@/src/config/supabase";
import {
  fetchDiscoverProfiles,
  likeProfile,
  MATCHING_ERRORS,
  passProfile,
} from "@/src/features/matching/api/matchingApi";
import { Profile as DBProfile } from "@/src/features/matching/types";
import { blockUser } from "@/src/features/safety/api/safetyApi";
import { useRouter } from "expo-router";
import { Flag, SlidersHorizontal, UserX } from "lucide-react-native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, View } from "react-native";
import {
  ActionSheet,
  BLOCK_LABEL,
  Button,
  EmptyState,
  Header,
  IconButton,
  Notice,
  REPORT_LABEL,
  Screen,
  color,
  space,
} from "@/src/ui";
import { MatchDialog } from "../components/MatchDialog";
import type { MatchedProfile } from "../components/MatchModal";
import type { ProfileCardData } from "../components/ProfileCard";
import { ProfileView } from "../components/ProfileView";
import { getSeedProfiles, isSeedProfileId } from "../data/seedProfiles";
import { getSeedConversationForProfileId } from "@/src/features/messaging/data/seedConversations";
import { useDemoMatchingStore } from "@/src/stores/demoMatchingStore";
import { getDemoMatchPreferences } from "@/src/features/profile/data/demoSettingsStore";
import { isBetaDemoModeEnabled } from "@/src/features/auth/demoMode";
import { useAuthStore } from "@/src/stores/authStore";

const BLOCK_ERROR = "Block did not save. Check your connection and try again.";

function isMissingAuthSession(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "AuthSessionMissingError"
  );
}

/**
 * Convert database profile to display format
 */
function convertDBProfileToDisplay(dbProfile: DBProfile): ProfileCardData {
  const location = [dbProfile.city, dbProfile.country]
    .filter(Boolean)
    .join(", ");

  return {
    id: dbProfile.id,
    name: dbProfile.first_name,
    age: dbProfile.age,
    userType: dbProfile.user_type,
    location: location || "Location not shown",
    nationality: dbProfile.nationality?.trim() || undefined,
    distance: "Approximate area",
    image: dbProfile.photos?.[0] ? { uri: dbProfile.photos[0] } : null,
    verified: dbProfile.is_verified,
    interests: dbProfile.interests || [],
    bio: dbProfile.bio || "No bio yet",
    matchScore: dbProfile.matchScore,
    heightCm: dbProfile.height_cm,
    education: dbProfile.education,
    occupation: dbProfile.occupation,
    relationshipGoal: dbProfile.relationship_goal,
    languages: dbProfile.languages,
    bodyType: dbProfile.body_type,
  };
}

const NO_IDS: string[] = [];

function dedupeProfilesById(items: ProfileCardData[]): ProfileCardData[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function isSeedDisplayProfile(profile: ProfileCardData): boolean {
  return Boolean(profile.isSeedProfile || isSeedProfileId(profile.id));
}

function convertSeedProfileToMatch(profile: ProfileCardData): MatchedProfile {
  return {
    id: profile.id,
    first_name: profile.name,
    image: profile.image ?? undefined,
    demo: true,
  };
}

function normalizeRelationshipGoal(goal?: string): string {
  const normalized = (goal || "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized || normalized === "any") return "";
  if (normalized.includes("friend")) return "friendship";
  if (normalized.includes("marriage")) return "long-term";
  if (normalized.includes("serious") || normalized.includes("long")) {
    return "long-term";
  }
  if (
    normalized.includes("dating") ||
    normalized.includes("casual") ||
    normalized.includes("genuine") ||
    normalized.includes("connection") ||
    normalized.includes("not sure") ||
    normalized.includes("still deciding")
  ) {
    return "dating";
  }
  return normalized;
}

export const DiscoverScreen: React.FC = () => {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<ProfileCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [usingSeedProfiles, setUsingSeedProfiles] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<MatchedProfile | null>(null);

  // Only hidden ids are watched: Report (a modal) hides a seed profile from outside
  // this screen. Like and pass remove the card here, so they need no reload.
  const hiddenSeedProfileIds = useDemoMatchingStore((state) => state.hiddenProfileIds || NO_IDS);
  const recordSeedPass = useDemoMatchingStore((state) => state.recordPass);
  const recordSeedMatch = useDemoMatchingStore((state) => state.recordMatch);
  const hideSeedProfile = useDemoMatchingStore((state) => state.hideProfile);
  const demoUserType = useAuthStore((state) => state.demoUserType);

  const currentProfile = profiles[currentIndex] || null;
  const swipedProfileIdsRef = useRef<Set<string>>(new Set());
  const loadingMoreRef = useRef(false);
  const hasMoreProfilesRef = useRef(true);

  const getVisibleSeedProfiles = useCallback(() => {
    // Read the ids at load time instead of subscribing, so a seed like or pass
    // doesn't rerun the whole load (spinner, refetch, back to the first card).
    const demoMatching = useDemoMatchingStore.getState();
    const passedProfileIds = demoMatching.passedProfileIds || NO_IDS;
    const matchedProfileIds = demoMatching.matchedProfileIds || NO_IDS;
    const hiddenProfileIds = demoMatching.hiddenProfileIds || NO_IDS;
    const demoPreferences = getDemoMatchPreferences();
    const minAge = Number.parseInt(demoPreferences.ageMin, 10);
    const maxAge = Number.parseInt(demoPreferences.ageMax, 10);
    const relationshipGoal = normalizeRelationshipGoal(demoPreferences.relationshipGoal);

    return getSeedProfiles(demoUserType).filter(
      (profile) =>
        !passedProfileIds.includes(profile.id) &&
        !matchedProfileIds.includes(profile.id) &&
        !hiddenProfileIds.includes(profile.id) &&
        (!Number.isFinite(minAge) || profile.age >= minAge) &&
        (!Number.isFinite(maxAge) || profile.age <= maxAge) &&
        (!relationshipGoal ||
          normalizeRelationshipGoal(profile.relationshipGoal) === relationshipGoal),
    );
  }, [demoUserType]);

  // A seed profile hidden elsewhere (Report) leaves the feed without a reload.
  useEffect(() => {
    if (hiddenSeedProfileIds.length === 0) return;
    setProfiles((current) => {
      const next = current.filter(
        (profile) => !(isSeedDisplayProfile(profile) && hiddenSeedProfileIds.includes(profile.id)),
      );
      return next.length === current.length ? current : next;
    });
  }, [hiddenSeedProfileIds]);

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  const removeSeedProfile = useCallback(
    (profileId: string) => {
      setProfiles((current) => current.filter((profile) => profile.id !== profileId));
      setActionError(null);
      scrollToTop();
    },
    [scrollToTop],
  );

  // Take a liked, passed or blocked member out of the deck straight away, so the
  // same card can't stay on top, and remember them so a refill can't bring them back.
  const removeProfileFromDeck = useCallback(
    (profileId: string) => {
      swipedProfileIdsRef.current.add(profileId);
      setProfiles((current) => current.filter((profile) => profile.id !== profileId));
      setCurrentIndex(0);
      setActionError(null);
      scrollToTop();
    },
    [scrollToTop],
  );

  const loadMoreProfiles = useCallback(async () => {
    if (!userId || usingSeedProfiles || loadingMoreRef.current || !hasMoreProfilesRef.current) {
      return;
    }
    loadingMoreRef.current = true;
    try {
      const { data: dbProfiles } = await fetchDiscoverProfiles(userId, 10);
      if (!dbProfiles || dbProfiles.length === 0) {
        hasMoreProfilesRef.current = false;
        return;
      }
      const displayProfiles = dedupeProfilesById(dbProfiles.map(convertDBProfileToDisplay)).filter(
        (profile) => !swipedProfileIdsRef.current.has(profile.id),
      );
      if (displayProfiles.length === 0) {
        hasMoreProfilesRef.current = false;
        return;
      }
      let addedNewProfile = false;
      setProfiles((prev) => {
        const existingIds = new Set(prev.map((profile) => profile.id));
        const uniqueNewProfiles = displayProfiles.filter((profile) => !existingIds.has(profile.id));
        if (uniqueNewProfiles.length === 0) return prev;
        addedNewProfile = true;
        return [...prev, ...uniqueNewProfiles];
      });
      if (!addedNewProfile) hasMoreProfilesRef.current = false;
    } catch {
      console.error("Failed to load more profiles.");
    } finally {
      loadingMoreRef.current = false;
    }
  }, [userId, usingSeedProfiles]);

  useEffect(() => {
    if (loading || usingSeedProfiles || !hasMoreProfilesRef.current || profiles.length === 0) return;
    if (profiles.length - currentIndex <= 2) {
      loadMoreProfiles();
    }
  }, [currentIndex, loadMoreProfiles, loading, profiles.length, usingSeedProfiles]);

  const loadUserDataAndProfiles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setActionError(null);
    setCurrentIndex(0);
    swipedProfileIdsRef.current = new Set();
    loadingMoreRef.current = false;
    hasMoreProfilesRef.current = true;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        if (userError && !isMissingAuthSession(userError) && !isBetaDemoModeEnabled()) {
          console.error("Failed to fetch user.");
        }
        setUserId(null);
        setProfiles(getVisibleSeedProfiles());
        setUsingSeedProfiles(true);
        return;
      }

      setUserId(user.id);
      const { data: dbProfiles, error: profilesError } = await fetchDiscoverProfiles(user.id, 20);

      if (profilesError) {
        console.error("Failed to fetch profiles.");
        setProfiles(getVisibleSeedProfiles());
        setUsingSeedProfiles(true);
      } else if (dbProfiles && dbProfiles.length > 0) {
        setProfiles(dedupeProfilesById(dbProfiles.map(convertDBProfileToDisplay)));
        setUsingSeedProfiles(false);
      } else {
        setProfiles(getVisibleSeedProfiles());
        setUsingSeedProfiles(true);
      }
    } catch {
      console.error("Failed to fetch user data.");
      setProfiles(getVisibleSeedProfiles());
      setUsingSeedProfiles(true);
    } finally {
      setLoading(false);
    }
  }, [getVisibleSeedProfiles]);

  useEffect(() => {
    loadUserDataAndProfiles();
  }, [loadUserDataAndProfiles]);

  const handleLike = useCallback(async () => {
    if (!currentProfile || actionPending) return;

    if (isSeedDisplayProfile(currentProfile)) {
      recordSeedMatch(currentProfile.id);
      setMatchedProfile(convertSeedProfileToMatch(currentProfile));
      removeSeedProfile(currentProfile.id);
      return;
    }

    if (!userId) return;
    setActionPending(true);
    setActionError(null);

    try {
      const result = await likeProfile(userId, currentProfile.id);
      if (!result.success) {
        setActionError(result.error || MATCHING_ERRORS.LIKE);
        return;
      }
      if (result.isMatch) {
        setMatchedProfile(result.matchedProfile || null);
      }
      removeProfileFromDeck(currentProfile.id);
    } catch {
      console.error("Failed to like profile.");
      setActionError(MATCHING_ERRORS.LIKE);
    } finally {
      setActionPending(false);
    }
  }, [actionPending, currentProfile, removeProfileFromDeck, recordSeedMatch, removeSeedProfile, userId]);

  const handlePass = useCallback(async () => {
    if (!currentProfile || actionPending) return;

    if (isSeedDisplayProfile(currentProfile)) {
      recordSeedPass(currentProfile.id);
      removeSeedProfile(currentProfile.id);
      return;
    }

    if (!userId) return;
    setActionPending(true);
    setActionError(null);

    try {
      const result = await passProfile(userId, currentProfile.id);
      if (!result.success) {
        setActionError(result.error || MATCHING_ERRORS.PASS);
        return;
      }
      removeProfileFromDeck(currentProfile.id);
    } catch {
      console.error("Failed to pass profile.");
      setActionError(MATCHING_ERRORS.PASS);
    } finally {
      setActionPending(false);
    }
  }, [actionPending, currentProfile, removeProfileFromDeck, recordSeedPass, removeSeedProfile, userId]);

  const handleReport = useCallback(() => {
    if (!currentProfile) return;
    router.push({
      pathname: "/(modals)/report-user",
      params: {
        userId: currentProfile.id,
        userName: currentProfile.name,
        source: "discovery",
        ...(isSeedDisplayProfile(currentProfile) ? { isDemo: "true" } : {}),
      },
    });
  }, [currentProfile, router]);

  const runBlock = useCallback(async () => {
    if (!currentProfile || actionPending) return;

    if (isSeedDisplayProfile(currentProfile)) {
      hideSeedProfile(currentProfile.id);
      removeSeedProfile(currentProfile.id);
      return;
    }

    setActionPending(true);
    setActionError(null);
    try {
      const result = await blockUser(currentProfile.id);
      if (!result.success) {
        setActionError(result.error || BLOCK_ERROR);
        return;
      }
      removeProfileFromDeck(currentProfile.id);
    } catch {
      console.error("Failed to block profile.");
      setActionError(BLOCK_ERROR);
    } finally {
      setActionPending(false);
    }
  }, [actionPending, currentProfile, hideSeedProfile, removeProfileFromDeck, removeSeedProfile]);

  // Ask first, like Block in a chat. Alert.alert does nothing on web, so web uses window.confirm.
  const handleBlock = useCallback(() => {
    if (!currentProfile || actionPending) return;
    const title = `Block ${currentProfile.name}?`;
    const message = "You won't see each other again.";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(`${title} ${message}`)) void runBlock();
      return;
    }
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: BLOCK_LABEL, style: "destructive", onPress: () => void runBlock() },
    ]);
  }, [actionPending, currentProfile, runBlock]);

  const handleMessageMatch = useCallback(() => {
    const profile = matchedProfile;
    setMatchedProfile(null);

    if (profile?.demo || (profile?.id && isSeedProfileId(profile.id))) {
      const seedConversation = getSeedConversationForProfileId(profile.id, undefined, demoUserType);
      if (seedConversation) {
        router.push({
          pathname: "/chat",
          params: {
            userId: seedConversation.other_user.id,
            userName: seedConversation.other_user.first_name,
            isOnline: seedConversation.other_user.is_active ? "true" : "false",
            conversationId: seedConversation.id,
            isDemo: "true",
          },
        });
        return;
      }
    }

    router.push("/(main)/messages");
  }, [demoUserType, matchedProfile, router]);

  const openFilters = useCallback(() => router.push("/(modals)/filters"), [router]);

  const header = (
    <Header
      title="Discover"
      preview={usingSeedProfiles}
      right={
        <IconButton
          label="Discovery filters"
          icon={<SlidersHorizontal size={22} color={color.text} />}
          onPress={openFilters}
        />
      }
    />
  );

  if (loading) {
    return (
      <Screen header={header}>
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Loading profiles" />
        </View>
      </Screen>
    );
  }

  if (!currentProfile) {
    return (
      <Screen header={header}>
        {loadError ? (
          <EmptyState title="Profiles didn't load" body={loadError} actionLabel="Try again" onAction={loadUserDataAndProfiles} />
        ) : (
          <EmptyState
            title="You've seen everyone for now"
            body="New members join every day."
            actionLabel="Adjust filters"
            onAction={openFilters}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      header={header}
      footer={
        <View style={styles.footer}>
          {actionError ? <Notice text={actionError} /> : null}
          <View style={styles.actions}>
            <Button
              label="Pass"
              variant="secondary"
              onPress={handlePass}
              disabled={actionPending}
              accessibilityHint={`Skips ${currentProfile.name}'s profile`}
              style={styles.action}
            />
            <Button
              label="Like"
              onPress={handleLike}
              loading={actionPending}
              accessibilityHint={`Likes ${currentProfile.name}. You match if they like you too`}
              style={styles.action}
            />
          </View>
        </View>
      }
    >
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <ProfileView profile={currentProfile} onMore={() => setMenuOpen(true)} />
      </ScrollView>

      <ActionSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={currentProfile.name}
        actions={[
          { label: REPORT_LABEL, icon: <Flag size={20} color={color.danger} />, destructive: true, onPress: handleReport },
          { label: BLOCK_LABEL, icon: <UserX size={20} color={color.danger} />, destructive: true, onPress: handleBlock },
        ]}
      />

      <MatchDialog
        visible={!!matchedProfile}
        name={matchedProfile?.first_name}
        image={matchedProfile?.image}
        photoUrl={matchedProfile?.photos?.[0]}
        onMessage={handleMessageMatch}
        onClose={() => setMatchedProfile(null)}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingBottom: space.xxl },
  footer: { gap: space.sm },
  actions: { flexDirection: "row", gap: space.md },
  action: { flex: 1 },
});
