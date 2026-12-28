/**
 * useConversations Hook
 *
 * React hook for managing conversation list state and operations
 * Integrates with Zustand chatStore for global state management
 *
 * REFACTORING RULES FOLLOWED:
 * - Feature-First: Lives in features/messaging/hooks
 * - Single Responsibility: Only manages conversation list
 * - Zustand Integration: Updates global chatStore
 * - Security: Uses validated API calls
 *
 * @module features/messaging/hooks/useConversations
 */

import type { ActiveConversation } from "@/src/stores/chatStore";
import { useChatStore } from "@/src/stores/chatStore";
import { useCallback, useEffect, useRef, useState } from "react";
import NetInfo from "@react-native-community/netinfo";
import { AppState, type AppStateStatus } from "react-native";
import { getConversationsForUser } from "../api/conversations.api";
import type { ConversationWithUser } from "../types/messaging.types";

const CONVERSATIONS_LOAD_ERROR =
  "Conversations could not be loaded. Check your connection and try again.";

interface UseConversationsProps {
  userId: string;
  autoLoad?: boolean;
}

interface UseConversationsReturn {
  conversations: ConversationWithUser[];
  loading: boolean;
  error: Error | null;
  totalUnread: number;
  refresh: () => Promise<void>;
}

export function useConversations({
  userId,
  autoLoad = true,
}: UseConversationsProps): UseConversationsReturn {
  // Local state for loading/error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Global state from Zustand
  const { setActiveConversations, totalUnreadCount } = useChatStore();

  // Use local state for conversations (feature-specific)
  const [conversations, setConversations] = useState<ConversationWithUser[]>(
    [],
  );
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const wasConnectedRef = useRef<boolean | null>(null);

  const loadConversations = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await getConversationsForUser(userId);

      if (fetchError) throw fetchError;

      // Update local state
      setConversations(data || []);

      // Sync with global chatStore for unread counts
      if (data) {
        const activeConvs: ActiveConversation[] = data.map((conv) => ({
          id: conv.id,
          recipientId: conv.other_user.id,
          recipientName: conv.other_user.first_name,
          recipientPhoto: conv.other_user.photos?.[0] || "",
          lastMessage: conv.last_message_text || "No messages yet",
          lastMessageTime: conv.last_message_at || conv.updated_at || "",
          unreadCount: conv.unread_count || 0,
          isOnline: conv.other_user.is_active || false,
        }));
        setActiveConversations(activeConvs);
      }
    } catch {
      console.error("Failed to load conversations.");
      setError(new Error(CONVERSATIONS_LOAD_ERROR));
    } finally {
      setLoading(false);
    }
  }, [setActiveConversations, userId]);

  const refresh = useCallback(async () => {
    await loadConversations();
  }, [loadConversations]);

  // Auto-load on mount if enabled
  useEffect(() => {
    if (autoLoad && userId) {
      loadConversations();
    }
  }, [autoLoad, userId, loadConversations]);

  useEffect(() => {
    if (!userId) return;

    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextState) => {
        const returnedToForeground =
          appStateRef.current !== "active" && nextState === "active";
        appStateRef.current = nextState;
        if (returnedToForeground) void loadConversations();
      },
    );

    const networkSubscription = NetInfo.addEventListener((state) => {
      const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
      if (wasConnectedRef.current === false && connected) {
        void loadConversations();
      }
      wasConnectedRef.current = connected;
    });

    return () => {
      appStateSubscription.remove();
      networkSubscription();
    };
  }, [loadConversations, userId]);

  return {
    conversations,
    loading,
    error,
    totalUnread: totalUnreadCount, // From global store
    refresh,
  };
}
