/**
 * ChatScreen (redesign, Dec 2026)
 *
 * One conversation. Header: back, photo, name, and a ⋯ menu (Report, Block, Unmatch).
 * The safety tip shows once, in an empty chat. Voice and video calls are off for
 * the beta, so there are no call buttons.
 * Messaging logic (useMessages, upload, realtime, safety API) is unchanged.
 */

import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Image as ImageIcon, MoreHorizontal, Send } from "lucide-react-native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  FlatList,
  type ImageSourcePropType,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { supabase } from "@/src/config/supabase";
import { DateHeader } from "@/src/features/messaging/components/DateHeader";
import { ScrollToBottomFab } from "@/src/features/messaging/components/ScrollToBottomFab";
import { TypingIndicator } from "@/src/features/messaging/components/TypingIndicator";
import {
  DEMO_CURRENT_USER_ID,
  getSeedConversationPhotoSource,
  isSeedConversationId,
} from "@/src/features/messaging/data/seedConversations";
import { checkChatAccessBlocked } from "@/src/features/messaging/api/conversations.api";
import {
  MESSAGE_BLOCKED_ERROR,
  MESSAGE_RATE_LIMIT_ERROR,
} from "@/src/features/messaging/api/messages.api";
import { useChatRealtime } from "@/src/features/messaging/hooks/useChatRealtime";
import { useMessages } from "@/src/features/messaging/hooks/useMessages";
import { useMessageUpload } from "@/src/features/messaging/hooks/useMessageUpload";
import type { Message as MessageType } from "@/src/features/messaging/types/messaging.types";
import { blockUser, unmatchUser } from "@/src/features/safety/api/safetyApi";
import { useAuthStore } from "@/src/stores/authStore";
import { useMessageStore } from "@/src/stores/messageStore";
import {
  ActionSheet,
  AppText,
  Avatar,
  BLOCK_LABEL,
  EmptyState,
  IconButton,
  Notice,
  REPORT_LABEL,
  SAFETY_TIP,
  Screen,
  UNMATCH_LABEL,
  color,
  font,
  radius,
  size,
  space,
} from "@/src/ui";
import { MessageBubble } from "../components/MessageBubble";

type ChatScreenParams = {
  userId?: string | string[];
  userName?: string | string[];
  userImage?: string | string[];
  isOnline?: string | string[];
  conversationId?: string | string[];
  isDemo?: string | string[];
};

function firstParam(value?: string | string[]): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

const SEND_ERROR = "Message didn't send. Check your connection and try again.";
const PHOTO_AFTER_FIRST_MESSAGE = "Send a message first, then you can share photos.";
const PHOTO_ERROR = "Photo didn't send. Try again.";

function getDateKey(dateString: string): string {
  return new Date(dateString).toDateString();
}

function shouldShowDateHeader(messages: MessageType[], index: number): boolean {
  if (index === 0) return true;
  return getDateKey(messages[index].created_at) !== getDateKey(messages[index - 1].created_at);
}

function normalizeImageSource(source?: string | ImageSourcePropType | null): ImageSourcePropType | null {
  if (!source) return null;
  if (typeof source === "string") {
    const uri = source.trim();
    return uri ? { uri } : null;
  }
  return source;
}

export default function ChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<ChatScreenParams>();
  const paramUserId = firstParam(params.userId) ?? "";
  const paramUserName = firstParam(params.userName);
  const paramUserImage = firstParam(params.userImage);
  const paramConversationId = firstParam(params.conversationId);
  const paramIsDemo = firstParam(params.isDemo);
  const demoUserType = useAuthStore((state) => state.demoUserType);
  const inputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList<MessageType>>(null);
  const wasTypingRef = useRef(false);

  const handleSwipeToReply = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showScrollFab, setShowScrollFab] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [createdConversationId, setCreatedConversationId] = useState<string | undefined>(
    paramConversationId,
  );
  const [chatAccessBlocked, setChatAccessBlocked] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [safetyAction, setSafetyAction] = useState<"blocking" | "unmatching" | null>(null);
  const [safetyError, setSafetyError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDemoConversationClosed, setIsDemoConversationClosed] = useState(false);
  const hideDemoConversation = useMessageStore((state) => state.hideDemoConversation);

  const userName = paramUserName || "Member";
  const recipientId = paramUserId;
  const isSafetyActionPending = safetyAction !== null;
  const activeConversationId = paramConversationId ?? createdConversationId;
  const isDemoChat =
    paramIsDemo === "true" || Boolean(activeConversationId && isSeedConversationId(activeConversationId));
  const demoUserImage = activeConversationId
    ? getSeedConversationPhotoSource(activeConversationId, demoUserType)
    : null;
  const chatUserImage = useMemo(
    () => normalizeImageSource(isDemoChat ? demoUserImage ?? paramUserImage : paramUserImage),
    [demoUserImage, isDemoChat, paramUserImage],
  );
  const messagingUserId = isDemoChat ? currentUserId || DEMO_CURRENT_USER_ID : currentUserId;

  useEffect(() => {
    if (isDemoChat) {
      setCurrentUserId(DEMO_CURRENT_USER_ID);
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled && data?.user) setCurrentUserId(data.user.id);
    });
    return () => {
      cancelled = true;
    };
  }, [isDemoChat]);

  useEffect(() => {
    if (isDemoChat || !currentUserId || !recipientId) {
      setChatAccessBlocked(false);
      return;
    }
    let cancelled = false;
    checkChatAccessBlocked(currentUserId, recipientId).then((blocked) => {
      if (!cancelled) setChatAccessBlocked(blocked);
    });
    return () => {
      cancelled = true;
    };
  }, [currentUserId, isDemoChat, recipientId]);

  useEffect(() => {
    if (paramConversationId) {
      setCreatedConversationId(paramConversationId);
      setIsDemoConversationClosed(false);
    }
  }, [paramConversationId]);

  const {
    messages: dbMessages,
    loading,
    error,
    sendText,
    sendImage: sendImageToDb,
    markAsRead,
    refresh,
    catchUp,
    addMessage,
  } = useMessages({
    conversationId: activeConversationId,
    userId: messagingUserId,
    recipientId: recipientId || "",
    autoLoad: !chatAccessBlocked,
    demoUserType,
  });

  useEffect(() => {
    if (activeConversationId) return;
    const messageConversationId = dbMessages.find((message) => message.conversation_id)?.conversation_id;
    if (messageConversationId) setCreatedConversationId(messageConversationId);
  }, [activeConversationId, dbMessages]);

  useEffect(() => {
    if (!activeConversationId || !messagingUserId || dbMessages.length === 0) return;
    void markAsRead();
  }, [activeConversationId, messagingUserId, dbMessages.length, markAsRead]);

  const { uploadImage, uploading, error: uploadError, reset: resetUpload } = useMessageUpload();

  const handleRealtimeMessage = useCallback(
    (message: MessageType) => {
      addMessage(message);
      flatListRef.current?.scrollToEnd({ animated: true });
    },
    [addMessage],
  );
  const handleRealtimeTyping = useCallback((typing: boolean) => {
    setIsTyping(typing);
  }, []);

  // Setup realtime subscriptions
  const { sendTyping, isReconnecting } = useChatRealtime({
    conversationId: isDemoChat || chatAccessBlocked ? undefined : activeConversationId,
    userId: messagingUserId,
    recipientId: recipientId || "",
    onNewMessage: handleRealtimeMessage,
    onCatchUp: catchUp,
    onTyping: handleRealtimeTyping,
  });

  useEffect(() => {
    if (uploadError) setMediaError(PHOTO_ERROR);
  }, [uploadError]);

  useEffect(() => {
    if (showScrollFab) return;
    const timer = setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    return () => clearTimeout(timer);
  }, [dbMessages, showScrollFab]);

  useEffect(() => {
    if (inputText.length > 0) {
      wasTypingRef.current = true;
      sendTyping(true);
      const timer = setTimeout(() => sendTyping(false), 1000);
      return () => clearTimeout(timer);
    }
    if (wasTypingRef.current) {
      wasTypingRef.current = false;
      sendTyping(false);
    }
  }, [inputText, sendTyping]);

  const goToChats = useCallback(() => router.replace("/messages"), [router]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else goToChats();
  }, [goToChats, router]);

  const handleSend = useCallback(async () => {
    if (inputText.trim().length === 0 || isSafetyActionPending) return;
    const messageText = inputText.trim();
    setSendError(null);
    setInputText("");

    try {
      const sentMessage = await sendText(messageText);
      if (sentMessage?.conversation_id) {
        setCreatedConversationId(sentMessage.conversation_id);
      }
      flatListRef.current?.scrollToEnd({ animated: true });
    } catch (sendErr) {
      console.error("Error sending message.");
      if (sendErr instanceof Error && sendErr.message === MESSAGE_BLOCKED_ERROR) {
        setChatAccessBlocked(true);
        setSendError(MESSAGE_BLOCKED_ERROR);
        AccessibilityInfo.announceForAccessibility(MESSAGE_BLOCKED_ERROR);
        return;
      }
      if (sendErr instanceof Error && sendErr.message === MESSAGE_RATE_LIMIT_ERROR) {
        setSendError(MESSAGE_RATE_LIMIT_ERROR);
        AccessibilityInfo.announceForAccessibility(MESSAGE_RATE_LIMIT_ERROR);
        setInputText(messageText);
        return;
      }
      setSendError(SEND_ERROR);
      AccessibilityInfo.announceForAccessibility(SEND_ERROR);
      setInputText(messageText); // keep the draft so nothing is lost
    }
  }, [inputText, isSafetyActionPending, sendText]);

  const handleInputChange = useCallback(
    (text: string) => {
      setInputText(text);
      if (sendError) setSendError(null);
    },
    [sendError],
  );

  const handleImagePick = useCallback(async () => {
    resetUpload();
    setMediaError(null);
    if (uploading || isSafetyActionPending) return;

    if (!activeConversationId) {
      setMediaError(PHOTO_AFTER_FIRST_MESSAGE);
      AccessibilityInfo.announceForAccessibility(PHOTO_AFTER_FIRST_MESSAGE);
      return;
    }

    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        setMediaError("Allow photo access in Settings to share photos.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;
      const imageUri = result.assets[0].uri;

      if (isDemoChat) {
        await sendImageToDb(imageUri);
      } else {
        const imageUrl = await uploadImage(imageUri, activeConversationId);
        if (!imageUrl) throw new Error("upload");
        await sendImageToDb(imageUrl);
      }
      AccessibilityInfo.announceForAccessibility("Photo sent.");
      flatListRef.current?.scrollToEnd({ animated: true });
    } catch {
      console.error("Error sending photo.");
      setMediaError(PHOTO_ERROR);
    }
  }, [
    activeConversationId,
    isDemoChat,
    isSafetyActionPending,
    resetUpload,
    sendImageToDb,
    uploadImage,
    uploading,
  ]);

  // Demo chats: hide the seeded conversation on this device; nothing is sent.
  const closeDemoConversation = useCallback(() => {
    if (activeConversationId) hideDemoConversation(activeConversationId);
    setIsDemoConversationClosed(true);
    AccessibilityInfo.announceForAccessibility(`${userName} is hidden from your chats.`);
  }, [activeConversationId, hideDemoConversation, userName]);

  const runSafetyAction = useCallback(
    async (kind: "block" | "unmatch") => {
      if (!recipientId) {
        setSafetyError("Something went wrong. Go back and try again.");
        return;
      }
      setSafetyError(null);
      setSafetyAction(kind === "block" ? "blocking" : "unmatching");
      const result = kind === "block" ? await blockUser(recipientId) : await unmatchUser(recipientId);
      setSafetyAction(null);

      if (!result.success) {
        const message =
          kind === "block"
            ? "Block didn't finish. Check your connection and try again."
            : "Unmatch didn't finish. Check your connection and try again.";
        setSafetyError(message);
        AccessibilityInfo.announceForAccessibility(message);
        return;
      }
      AccessibilityInfo.announceForAccessibility(
        kind === "block" ? `${userName} is blocked.` : `${userName} is unmatched.`,
      );
      goToChats();
    },
    [goToChats, recipientId, userName],
  );

  // Alert.alert does nothing on web, so the confirm uses window.confirm there.
  const confirmSafetyAction = useCallback(
    (kind: "block" | "unmatch", title: string, message: string, actionLabel: string) => {
      if (Platform.OS === "web") {
        if (typeof window !== "undefined" && window.confirm(`${title} ${message}`)) {
          void runSafetyAction(kind);
        }
        return;
      }
      Alert.alert(title, message, [
        { text: "Cancel", style: "cancel" },
        { text: actionLabel, style: "destructive", onPress: () => void runSafetyAction(kind) },
      ]);
    },
    [runSafetyAction],
  );

  const handleBlockUser = useCallback(() => {
    if (isDemoChat) {
      closeDemoConversation();
      return;
    }
    confirmSafetyAction("block", `Block ${userName}?`, "They won't be able to message you again.", BLOCK_LABEL);
  }, [closeDemoConversation, confirmSafetyAction, isDemoChat, userName]);

  const handleUnmatchUser = useCallback(() => {
    if (isDemoChat) {
      closeDemoConversation();
      return;
    }
    confirmSafetyAction(
      "unmatch",
      `Unmatch ${userName}?`,
      "This removes the match and closes this chat.",
      UNMATCH_LABEL,
    );
  }, [closeDemoConversation, confirmSafetyAction, isDemoChat, userName]);

  const handleReportUser = useCallback(() => {
    if (!recipientId) {
      setSafetyError("Something went wrong. Go back and try again.");
      return;
    }
    router.push({
      pathname: "/(modals)/report-user",
      params: {
        userId: recipientId,
        userName,
        conversationId: activeConversationId,
        source: "chat",
        ...(isDemoChat ? { isDemo: "true" } : {}),
      },
    });
  }, [activeConversationId, isDemoChat, recipientId, router, userName]);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    setShowScrollFab(contentSize.height - layoutMeasurement.height - contentOffset.y > 200);
  }, []);

  const scrollToBottom = useCallback(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
  }, []);

  const keyExtractor = useCallback((item: MessageType) => item.id, []);

  const renderItem = useCallback(
    ({ item, index }: { item: MessageType; index: number }) => (
      <View>
        {shouldShowDateHeader(dbMessages, index) && <DateHeader date={item.created_at} />}
        <MessageBubble
          message={item}
          currentUserId={messagingUserId}
          userName={userName}
          onSwipeToReply={handleSwipeToReply}
          userImage={chatUserImage}
        />
      </View>
    ),
    [chatUserImage, dbMessages, handleSwipeToReply, messagingUserId, userName],
  );

  const header = (
    <View style={styles.header}>
      <IconButton label="Back" icon={<ArrowLeft size={24} color={color.text} />} onPress={handleBack} />
      <View style={styles.headerWho}>
        <Avatar name={userName} source={chatUserImage} size={36} />
        <AppText variant="bodyStrong" numberOfLines={1} accessibilityRole="header" style={styles.headerName}>
          {userName}
        </AppText>
      </View>
      <IconButton
        label={`More options for ${userName}`}
        icon={<MoreHorizontal size={24} color={color.text} />}
        onPress={() => setMenuOpen(true)}
      />
    </View>
  );

  if (chatAccessBlocked) {
    return (
      <Screen header={header}>
        <EmptyState
          title="Messaging is closed"
          body={MESSAGE_BLOCKED_ERROR}
          actionLabel="Back to chats"
          onAction={goToChats}
        />
      </Screen>
    );
  }

  if (loading && dbMessages.length === 0) {
    return (
      <Screen header={header}>
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={color.accent} accessibilityLabel={`Loading your chat with ${userName}`} />
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen header={header}>
        <EmptyState
          title="Messages didn't load"
          body="Check your connection and try again."
          actionLabel="Try again"
          onAction={refresh}
        />
      </Screen>
    );
  }

  if (isDemoChat && isDemoConversationClosed) {
    return (
      <Screen header={header}>
        <EmptyState
          title={`${userName} is hidden`}
          body="In the preview, nothing is sent. They won't show in your chats on this device."
          actionLabel="Back to chats"
          onAction={goToChats}
        />
      </Screen>
    );
  }

  const reconnecting = !isDemoChat && isReconnecting;
  const errorNotice = safetyError || sendError || (uploading ? "Sending photo..." : mediaError);
  // One notice at a time: errors first, then the realtime reconnect state (main #38).
  const notice = errorNotice || (reconnecting ? "Reconnecting… new messages will appear in a moment." : null);
  const canSend = inputText.trim().length > 0 && !isSafetyActionPending;

  return (
    <Screen header={header} padded={false}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.fill}>
          <FlatList
            ref={flatListRef}
            data={dbMessages}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            contentContainerStyle={[styles.messages, dbMessages.length === 0 && styles.fillGrow]}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={100}
            ListEmptyComponent={
              <View style={styles.firstMessage}>
                <Avatar name={userName} source={chatUserImage} size={88} />
                <AppText variant="heading" align="center">{`Say hello to ${userName}`}</AppText>
                <AppText variant="small" tone="secondary" align="center">
                  {SAFETY_TIP}
                </AppText>
              </View>
            }
            ListFooterComponent={isTyping ? <TypingIndicator /> : null}
          />
          <ScrollToBottomFab visible={showScrollFab} onPress={scrollToBottom} />
        </View>

        {notice ? (
          <View style={styles.noticeWrap}>
            <Notice
              text={notice}
              onDismiss={
                uploading || !errorNotice
                  ? undefined
                  : () => {
                      setSafetyError(null);
                      setSendError(null);
                      setMediaError(null);
                    }
              }
            />
          </View>
        ) : null}

        <View style={styles.composer}>
          <IconButton
            label="Send a photo"
            icon={<ImageIcon size={22} color={isSafetyActionPending ? color.textMuted : color.textSecondary} />}
            onPress={handleImagePick}
          />
          <TextInput
            ref={inputRef}
            style={styles.input}
            value={inputText}
            onChangeText={handleInputChange}
            placeholder={isSafetyActionPending ? "One moment..." : `Message ${userName}`}
            placeholderTextColor={color.textMuted}
            editable={!isSafetyActionPending}
            multiline
            numberOfLines={1}
            maxLength={1000}
            accessibilityLabel={`Message ${userName}`}
          />
          <Pressable
            onPress={handleSend}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !canSend }}
            style={[styles.send, !canSend && styles.sendDisabled]}
          >
            <Send size={20} color={color.onAccent} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <ActionSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        actions={[
          { label: REPORT_LABEL, onPress: handleReportUser },
          { label: BLOCK_LABEL, onPress: handleBlockUser, destructive: true },
          { label: UNMATCH_LABEL, onPress: handleUnmatchUser, destructive: true },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fillGrow: { flexGrow: 1 },
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    paddingHorizontal: space.sm,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
    backgroundColor: color.bg,
  },
  headerWho: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.sm },
  headerName: { flexShrink: 1 },
  messages: { paddingHorizontal: space.lg, paddingVertical: space.lg },
  firstMessage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
    paddingHorizontal: space.xxxl,
  },
  noticeWrap: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.line,
    backgroundColor: color.bg,
  },
  input: {
    flex: 1,
    minHeight: size.touch,
    maxHeight: 120,
    paddingHorizontal: space.lg,
    paddingTop: 11,
    paddingBottom: 11,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.lineStrong,
    backgroundColor: color.surface,
    color: color.text,
    fontFamily: font.body,
    fontSize: 16,
    lineHeight: 22,
  },
  send: {
    width: size.touch,
    height: size.touch,
    borderRadius: radius.pill,
    backgroundColor: color.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  sendDisabled: { opacity: 0.4 },
});
