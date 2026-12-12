/**
 * useChatRealtime Hook
 *
 * Subscribes to realtime updates for a conversation.
 * Handles new messages, typing indicators, read receipts.
 *
 * @module features/messaging/hooks/useChatRealtime
 */

import NetInfo from "@react-native-community/netinfo";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { realtimeApi } from "../api/realtime.api";
import type { Message } from "../types/messaging.types";

interface UseChatRealtimeOptions {
  conversationId?: string;
  userId: string;
  recipientId: string;
  onNewMessage?: (message: Message) => void;
  onCatchUp?: () => Promise<void>;
  onTyping?: (isTyping: boolean) => void;
  onReadReceipt?: (messageIds: string[]) => void;
}

export function useChatRealtime({
  conversationId,
  userId,
  recipientId,
  onNewMessage,
  onCatchUp,
  onTyping,
  onReadReceipt,
}: UseChatRealtimeOptions): {
  sendTyping: (isTyping: boolean) => Promise<void>;
  sendReadReceipt: (messageIds: string[]) => Promise<void>;
  isReconnecting: boolean;
} {
  const [isReconnecting, setIsReconnecting] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);
  const subscribeRef = useRef<(() => void) | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const subscriptionActiveRef = useRef(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const wasConnectedRef = useRef<boolean | null>(null);

  const subscribe = useCallback(() => {
    if (!conversationId || !userId || !onNewMessage) return;

    cleanupRef.current?.();
    cleanupRef.current = realtimeApi.subscribeToMessages(
      conversationId,
      userId,
      onNewMessage,
      (status) => {
        if (!subscriptionActiveRef.current) return;
        if (status === "SUBSCRIBED") {
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          setIsReconnecting(false);
          void onCatchUp?.();
          return;
        }
        setIsReconnecting(true);
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(() => subscribeRef.current?.(), 1500);
      },
    );
  }, [conversationId, onCatchUp, onNewMessage, userId]);

  useEffect(() => {
    subscribeRef.current = subscribe;
  }, [subscribe]);

  /**
   * Subscribe to new messages
   */
  useEffect(() => {
    subscriptionActiveRef.current = true;
    subscribe();

    return () => {
      subscriptionActiveRef.current = false;
      cleanupRef.current?.();
      cleanupRef.current = null;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [subscribe]);

  useEffect(() => {
    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextState) => {
        const returnedToForeground =
          appStateRef.current !== "active" && nextState === "active";
        appStateRef.current = nextState;
        if (returnedToForeground) {
          setIsReconnecting(true);
          subscribe();
        }
      },
    );

    const networkSubscription = NetInfo.addEventListener((state) => {
      const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
      if (!connected) setIsReconnecting(true);
      if (wasConnectedRef.current === false && connected) subscribe();
      wasConnectedRef.current = connected;
    });

    return () => {
      appStateSubscription.remove();
      networkSubscription();
    };
  }, [subscribe]);

  /**
   * Subscribe to typing indicators
   */
  useEffect(() => {
    if (!conversationId || !onTyping) return;

    const unsubscribe = realtimeApi.subscribeToTyping(
      conversationId,
      (typingUserId, isTyping) => {
        // Only notify if it's the other user typing
        if (typingUserId === recipientId) {
          onTyping(isTyping);
        }
      },
    );

    return () => {
      unsubscribe();
    };
  }, [conversationId, recipientId, onTyping]);

  /**
   * Subscribe to read receipts
   */
  useEffect(() => {
    if (!conversationId || !onReadReceipt) return;

    const unsubscribe = realtimeApi.subscribeToReadReceipts(
      conversationId,
      onReadReceipt,
    );

    return () => {
      unsubscribe();
    };
  }, [conversationId, onReadReceipt]);

  /**
   * Send typing indicator
   */
  const sendTyping = useCallback(
    async (isTyping: boolean) => {
      if (!conversationId || !userId) return;

      try {
        await realtimeApi.broadcastTyping(conversationId, userId, isTyping);
      } catch {
        console.error("Unable to broadcast typing status.");
      }
    },
    [conversationId, userId],
  );

  /**
   * Send read receipt
   */
  const sendReadReceipt = useCallback(
    async (messageIds: string[]) => {
      if (!conversationId || !userId || messageIds.length === 0) return;

      try {
        await realtimeApi.broadcastReadReceipt(conversationId, messageIds);
      } catch {
        console.error("Unable to broadcast read receipt.");
      }
    },
    [conversationId, userId],
  );

  return {
    sendTyping,
    sendReadReceipt,
    isReconnecting,
  };
}
