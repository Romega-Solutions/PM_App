import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type {
  ConversationPhotoSource,
  Message as MessageType,
} from "@/src/features/messaging/types/messaging.types";
import { AlertCircle, Check, CheckCheck, Reply } from "lucide-react-native";
import { color, font, radius, space } from "@/src/ui";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withTiming,
  runOnJS, 
  interpolate, 
  Extrapolation 
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

// Light redesign (Dec 2026): your messages in rosas, theirs on white.
// The header already shows who you're talking to, so bubbles carry no avatar.

const SWIPE_THRESHOLD = 50;

export interface MessageBubbleProps {
  message: MessageType;
  currentUserId: string;
  userName: string;
  userImage?: ConversationPhotoSource | null;
  onSwipeToReply?: (message: MessageType) => void;
}

const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  const formattedHours = hours % 12 || 12;
  const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
  return `${formattedHours}:${formattedMinutes} ${ampm}`;
};

const renderMessageStatus = (status: MessageType["status"]) => {
  switch (status) {
    case "sending":
      return <Check size={14} color={color.onAccent} strokeWidth={2.5} />;
    case "sent":
      return <CheckCheck size={14} color={color.onAccent} strokeWidth={2.5} />;
    case "delivered":
      return <CheckCheck size={14} color={color.onAccent} strokeWidth={2.5} />;
    case "read":
      return <CheckCheck size={14} color={color.highlight} strokeWidth={2.5} />;
    case "failed":
      return <AlertCircle size={14} color={color.onAccent} strokeWidth={2.5} />;
    default:
      return null;
  }
};

export const MessageBubble: React.FC<MessageBubbleProps> = React.memo(({ message, currentUserId, userName, onSwipeToReply }) => {
  const isMyMessage = message.sender_id === currentUserId;
  const messageAuthor = isMyMessage ? "You" : userName;
  const messageContent = message.type === "image" ? "Photo message" : message.text;
  const messageStatus = isMyMessage && message.status ? `, ${message.status}` : "";

  // Entry animations
  const opacityAnim = useSharedValue(0);
  const slideAnim = useSharedValue(20);

  React.useEffect(() => {
    opacityAnim.value = withTiming(1, { duration: 200 });
    slideAnim.value = withSpring(0, { damping: 15, stiffness: 150 });
  }, [opacityAnim, slideAnim]);

  // Gesture state
  const translateX = useSharedValue(0);
  const hapticTriggered = useSharedValue(false);

  const handleReply = React.useCallback(() => {
    if (onSwipeToReply) {
      onSwipeToReply(message);
    }
  }, [message, onSwipeToReply]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((event) => {
      // Allow swiping left-to-right to reply
      // Limit the max translation visually to give resistance
      const clampedTranslation = Math.max(0, event.translationX);
      translateX.value = clampedTranslation * 0.5; // add resistance

      if (translateX.value > SWIPE_THRESHOLD && !hapticTriggered.value) {
        hapticTriggered.value = true;
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
      } else if (translateX.value <= SWIPE_THRESHOLD && hapticTriggered.value) {
        hapticTriggered.value = false;
      }
    })
    .onEnd(() => {
      if (translateX.value > SWIPE_THRESHOLD) {
        runOnJS(handleReply)();
      }
      translateX.value = withSpring(0, { damping: 15, stiffness: 200 });
      hapticTriggered.value = false;
    });

  const animatedRowStyle = useAnimatedStyle(() => {
    return {
      opacity: opacityAnim.value,
      transform: [
        { translateY: slideAnim.value },
        { translateX: translateX.value }
      ],
    };
  });

  const animatedReplyIconStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  return (
    <View style={styles.container}>
      {/* Reply icon revealed by swiping the message right */}
      <Animated.View style={[styles.replyIconContainer, animatedReplyIconStyle]}>
        <View style={styles.replyIconWrap}>
          <Reply size={18} color={color.accentText} strokeWidth={2.5} />
        </View>
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          accessible
          accessibilityLabel={`${messageAuthor}: ${messageContent}, ${formatTime(message.created_at)}${messageStatus}`}
          style={[
            styles.messageRow,
            isMyMessage ? styles.myMessageRow : styles.theirMessageRow,
            animatedRowStyle,
          ]}
        >
          <View
            style={[
              styles.messageBubble,
              isMyMessage ? styles.myMessageBubble : styles.theirMessageBubble,
              message.type === "image" && styles.imageBubble,
            ]}
          >
            {message.type === "image" && message.image_url ? (
              <Image
                source={{ uri: message.image_url }}
                style={styles.messageImage}
                resizeMode="cover"
                accessibilityLabel={`Private chat photo from ${messageAuthor}`}
              />
            ) : (
              <Text style={[styles.messageText, isMyMessage ? styles.myMessageText : styles.theirMessageText]}>
                {message.text}
              </Text>
            )}

            <View style={[styles.messageFooter, message.type === "image" && styles.imageFooter]}>
              <Text style={[styles.messageTime, isMyMessage ? styles.myMessageTime : styles.theirMessageTime]}>
                {message.status === "failed" ? "Not sent" : formatTime(message.created_at)}
              </Text>
              {isMyMessage && <View style={styles.messageStatusContainer}>{renderMessageStatus(message.status)}</View>}
            </View>
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

MessageBubble.displayName = "MessageBubble";

const styles = StyleSheet.create({
  container: { position: "relative", width: "100%", marginBottom: space.sm },
  replyIconContainer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    zIndex: 0,
  },
  replyIconWrap: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceHigh,
    justifyContent: "center",
    alignItems: "center",
  },
  messageRow: { flexDirection: "row", width: "100%", zIndex: 1 },
  myMessageRow: { justifyContent: "flex-end" },
  theirMessageRow: { justifyContent: "flex-start" },
  messageBubble: {
    maxWidth: "78%",
    paddingHorizontal: space.md + 2,
    paddingTop: space.sm + 2,
    paddingBottom: space.sm,
    borderRadius: radius.lg,
  },
  myMessageBubble: { backgroundColor: color.accent, borderBottomRightRadius: 6 },
  theirMessageBubble: {
    backgroundColor: color.surface,
    borderBottomLeftRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
  },
  imageBubble: { padding: space.xs },
  messageText: { fontSize: 16, fontFamily: font.body, lineHeight: 22 },
  myMessageText: { color: color.onAccent },
  theirMessageText: { color: color.text },
  messageFooter: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", marginTop: 2, gap: space.xs },
  imageFooter: { paddingHorizontal: space.sm, paddingBottom: 2 },
  messageTime: { fontSize: 11, lineHeight: 14, fontFamily: font.bodyMedium },
  myMessageTime: { color: color.onAccent },
  theirMessageTime: { color: color.textMuted },
  messageStatusContainer: { alignItems: "center", justifyContent: "center" },
  messageImage: { width: 220, height: 280, borderRadius: radius.md, backgroundColor: color.surfaceHigh },
});
