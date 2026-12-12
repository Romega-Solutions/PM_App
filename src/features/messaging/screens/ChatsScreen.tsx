/**
 * ChatsScreen (redesign, Dec 2026)
 *
 * Replaces the "Liked You" and "Messages" tabs. New matches (no chat yet) sit in a
 * row of photos at the top; conversations are listed below.
 * Data comes from the same sources as before: useConversations, getMatches, and
 * the seeded demo conversations and profiles.
 */

import { supabase } from "@/src/config/supabase";
import { isBetaDemoModeEnabled } from "@/src/features/auth/demoMode";
import { getMatches } from "@/src/features/matching/api/matchingApi";
import { getSeedProfilesInOrder, isSeedProfileId } from "@/src/features/matching/data/seedProfiles";
import {
  DEMO_CURRENT_USER_ID,
  getSeedConversationForProfileId,
  getSeedConversations,
  isSeedConversationId,
} from "@/src/features/messaging/data/seedConversations";
import { useConversations } from "@/src/features/messaging/hooks/useConversations";
import { useAuthStore } from "@/src/stores/authStore";
import { useDemoMatchingStore } from "@/src/stores/demoMatchingStore";
import { useMessageStore } from "@/src/stores/messageStore";
import { AppText, Avatar, EmptyState, Header, Notice, Screen, TextField, color, radius, space } from "@/src/ui";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import type { ConversationWithUser, Message } from "../types/messaging.types";

const NO_IDS: string[] = []; // stable fallback for store selectors
const SEARCH_THRESHOLD = 10; // search shows only when there are enough chats to need it

type NewMatch = {
  id: string;
  name: string;
  image?: ImageSourcePropType;
  photoUrl?: string;
  demo: boolean;
};

function formatTime(timestamp?: string): string {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const diffMins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMins < 1) return "now";
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getMessagePreview(message: Message): string {
  if (message.type === "image") return "Photo";
  return message.text?.trim() || "Message";
}

function conversationErrorText(error: Error): string {
  const message = error.message?.toLowerCase() ?? "";
  if (message.includes("jwt") || message.includes("session") || message.includes("auth")) {
    return "Sign in again to load your chats.";
  }
  return "Chats didn't load. Check your connection and try again.";
}

export const ChatsScreen: React.FC = () => {
  const router = useRouter();
  const [currentUserId, setCurrentUserId] = useState("");
  const [search, setSearch] = useState("");
  const [liveMatches, setLiveMatches] = useState<NewMatch[]>([]);

  const isDemoMode = useAuthStore((state) => state.isDemoMode);
  const demoUserType = useAuthStore((state) => state.demoUserType);
  const demoMessagesByConversation = useMessageStore((state) => state.messagesByConversation);
  const hiddenDemoConversationIds = useMessageStore((state) => state.hiddenDemoConversationIds || NO_IDS);
  const hiddenSeedProfileIds = useDemoMatchingStore((state) => state.hiddenProfileIds || NO_IDS);
  const passedSeedProfileIds = useDemoMatchingStore((state) => state.passedProfileIds || NO_IDS);
  const matchedSeedProfileIds = useDemoMatchingStore((state) => state.matchedProfileIds || NO_IDS);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setCurrentUserId(data.user.id);
    });
  }, []);

  const { conversations, loading, error, refresh } = useConversations({
    userId: currentUserId,
    autoLoad: true,
  });

  // Live mutual matches; the new-matches row shows the ones without a chat.
  useEffect(() => {
    if (!currentUserId) return;
    let active = true;
    getMatches(currentUserId)
      .then(({ data }) => {
        if (!active || !data) return;
        setLiveMatches(
          data
            .filter((match) => match.is_mutual)
            .map((match) => ({
              id: match.profile.id,
              name: match.profile.first_name,
              photoUrl: match.profile.photos?.[0],
              demo: false,
            })),
        );
      })
      .catch(() => console.error("Failed to load matches."));
    return () => {
      active = false;
    };
  }, [currentUserId]);

  const seedConversations = useMemo(() => {
    return getSeedConversations(currentUserId, demoUserType)
      .filter((conv) => !hiddenDemoConversationIds.includes(conv.id))
      .map((conv) => {
        const cached = (demoMessagesByConversation[conv.id] || []).filter((m) => !m.is_deleted);
        if (cached.length === 0) return conv;
        const last = cached[cached.length - 1];
        const me = currentUserId || DEMO_CURRENT_USER_ID;
        const unread = cached.filter((m) => m.recipient_id === me && m.status !== "read").length;
        return {
          ...conv,
          last_message_id: last.id,
          last_message_text: getMessagePreview(last),
          last_message_sender_id: last.sender_id,
          last_message_at: last.created_at,
          participant_1_unread_count: unread,
          unread_count: unread,
          updated_at: last.updated_at || last.created_at,
        };
      });
  }, [currentUserId, demoMessagesByConversation, demoUserType, hiddenDemoConversationIds]);

  // The preview only fills an empty screen: a real user with a live match sees
  // that match, even before the first chat exists.
  const usingSeed =
    (isDemoMode || isBetaDemoModeEnabled()) &&
    !loading &&
    liveMatches.length === 0 &&
    (Boolean(error) || conversations.length === 0);
  const chats: ConversationWithUser[] = (usingSeed ? seedConversations : conversations).filter(
    (conv) => Boolean(conv.other_user),
  );

  const newMatches: NewMatch[] = useMemo(() => {
    if (usingSeed) {
      // Demo: profiles you liked in Discover that have no seeded chat yet.
      return getSeedProfilesInOrder(demoUserType)
        .filter(
          (profile) =>
            matchedSeedProfileIds.includes(profile.id) &&
            !hiddenSeedProfileIds.includes(profile.id) &&
            !passedSeedProfileIds.includes(profile.id) &&
            !getSeedConversationForProfileId(profile.id, undefined, demoUserType),
        )
        .map((profile) => ({ id: profile.id, name: profile.name, image: profile.image ?? undefined, demo: true }));
    }
    const chattingWith = new Set(conversations.map((conv) => conv.other_user?.id));
    return liveMatches.filter((match) => !chattingWith.has(match.id));
  }, [
    conversations,
    demoUserType,
    hiddenSeedProfileIds,
    liveMatches,
    matchedSeedProfileIds,
    passedSeedProfileIds,
    usingSeed,
  ]);

  const visibleChats = search
    ? chats.filter((conv) => conv.other_user.first_name?.toLowerCase().includes(search.toLowerCase()))
    : chats;

  const openChat = useCallback(
    (conv: ConversationWithUser) => {
      router.push({
        pathname: "/chat",
        params: {
          userId: conv.other_user.id,
          userName: conv.other_user.first_name,
          userImage: conv.other_user.photos?.[0] || undefined,
          isOnline: conv.other_user.is_active ? "true" : "false",
          conversationId: conv.id,
          ...(isSeedConversationId(conv.id) ? { isDemo: "true" } : {}),
        },
      });
    },
    [router],
  );

  const openNewMatch = useCallback(
    (match: NewMatch) => {
      router.push({
        pathname: "/chat",
        params: {
          userId: match.id,
          userName: match.name,
          userImage: match.photoUrl,
          isOnline: "false",
          ...(match.demo || isSeedProfileId(match.id) ? { isDemo: "true" } : {}),
        },
      });
    },
    [router],
  );

  const header = <Header title="Chats" preview={usingSeed} />;

  if (loading && chats.length === 0 && newMatches.length === 0) {
    return (
      <Screen header={header}>
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Loading chats" />
        </View>
      </Screen>
    );
  }

  if (chats.length === 0 && newMatches.length === 0) {
    return (
      <Screen header={header}>
        {error && !usingSeed ? (
          <EmptyState title="Chats didn't load" body={conversationErrorText(error)} actionLabel="Try again" onAction={refresh} />
        ) : (
          <EmptyState
            title="No chats yet"
            body="When you and someone like each other, they'll show up here."
            actionLabel="Go to Discover"
            onAction={() => router.push("/(main)")}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen header={header} padded={false}>
      <FlatList
        data={visibleChats}
        keyExtractor={(conv) => conv.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {error && !usingSeed ? <Notice text={conversationErrorText(error)} /> : null}
            {newMatches.length > 0 ? (
              <View style={styles.matchesBlock}>
                <AppText variant="smallStrong" tone="secondary" style={styles.sideInset}>
                  New matches
                </AppText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.matchRow}>
                  {newMatches.map((match) => (
                    <Pressable
                      key={match.id}
                      onPress={() => openNewMatch(match)}
                      accessibilityRole="button"
                      accessibilityLabel={`New match: ${match.name}. Send the first message`}
                      style={styles.match}
                    >
                      <Avatar name={match.name} source={match.image} uri={match.photoUrl} size={64} ring />
                      <AppText variant="caption" numberOfLines={1}>
                        {match.name}
                      </AppText>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}
            {chats.length > SEARCH_THRESHOLD ? (
              <View style={styles.sideInset}>
                <TextField label="Search chats" placeholder="Name" value={search} onChangeText={setSearch} />
              </View>
            ) : null}
            {chats.length > 0 ? (
              <AppText variant="smallStrong" tone="secondary" style={styles.sideInset}>
                Messages
              </AppText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          chats.length > 0 ? (
            <AppText tone="secondary" align="center" style={styles.noResults}>
              No chats match that name.
            </AppText>
          ) : null
        }
        renderItem={({ item: conv }) => {
          const unread = (conv.unread_count || 0) > 0;
          const name = conv.other_user.first_name || "Member";
          const preview = conv.last_message_text || "Say hello";
          return (
            <Pressable
              onPress={() => openChat(conv)}
              accessibilityRole="button"
              accessibilityLabel={`${name}. ${unread ? "Unread. " : ""}${preview}`}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <Avatar
                name={name}
                source={conv.other_user.demoPhotoSource}
                uri={conv.other_user.photos?.[0]}
                size={52}
              />
              <View style={styles.rowCopy}>
                <AppText variant={unread ? "bodyStrong" : "body"} numberOfLines={1}>
                  {name}
                </AppText>
                <AppText variant="small" tone={unread ? "primary" : "secondary"} numberOfLines={1}>
                  {preview}
                </AppText>
              </View>
              <View style={styles.rowMeta}>
                <AppText variant="caption" tone="muted">
                  {formatTime(conv.last_message_at || conv.updated_at)}
                </AppText>
                {unread ? <View style={styles.unreadDot} accessibilityElementsHidden /> : null}
              </View>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingBottom: space.xxxl },
  listHeader: { gap: space.lg, paddingTop: space.xs, paddingBottom: space.sm },
  sideInset: { paddingHorizontal: space.xl },
  matchesBlock: { gap: space.md },
  matchRow: { paddingHorizontal: space.xl, gap: space.lg },
  match: { width: 68, alignItems: "center", gap: space.xs },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    minHeight: 72,
  },
  rowPressed: { backgroundColor: color.surfaceHigh },
  rowCopy: { flex: 1, gap: 2 },
  rowMeta: { alignItems: "flex-end", gap: space.sm, minWidth: 32 },
  unreadDot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: color.accent },
  noResults: { padding: space.xxl },
});
