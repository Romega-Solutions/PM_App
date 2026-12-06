// app/(main)/_layout.tsx
// Redesign (Dec 2026): three tabs, Discover · Chats · Profile, on a light Banig bar.
// "Liked You" and "Messages" merged into Chats; the likes route stays for old links.
import { useRequireAuth } from "@/src/hooks/useAuthPersistence";
import { AppText, color, font, space } from "@/src/ui";
import { Redirect, Tabs } from "expo-router";
import { Compass, MessageCircle, User } from "lucide-react-native";
import React from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ICON_SIZE = 24;
const hidden = { href: null, tabBarStyle: { display: "none" as const } };

export default function MainLayout() {
  const { isAuthenticated, isDemoMode, isLoading } = useRequireAuth();
  const insets = useSafeAreaInsets();

  if (isLoading) {
    return (
      <View style={styles.authGate} accessibilityLiveRegion="polite">
        <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Checking session" />
        <AppText tone="secondary" align="center">
          {isDemoMode ? "Opening the preview" : "Getting PinayMate ready"}
        </AppText>
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/welcome" />;
  }

  return (
    <Tabs
      // Back returns to the screen you came from (e.g. Profile after a settings page),
      // not to the first tab.
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          { height: 60 + Math.max(insets.bottom, 8), paddingBottom: Math.max(insets.bottom, 8) },
        ],
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.textMuted,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarHideOnKeyboard: Platform.OS === "android",
        animation: "shift",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Discover",
          tabBarAccessibilityLabel: "Discover",
          tabBarIcon: ({ color: tint, focused }) => (
            <Compass size={ICON_SIZE} color={tint} strokeWidth={focused ? 2.4 : 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Chats",
          tabBarAccessibilityLabel: "Chats",
          tabBarIcon: ({ color: tint, focused }) => (
            <MessageCircle size={ICON_SIZE} color={tint} strokeWidth={focused ? 2.4 : 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarAccessibilityLabel: "Profile",
          tabBarIcon: ({ color: tint, focused }) => (
            <User size={ICON_SIZE} color={tint} strokeWidth={focused ? 2.4 : 2} />
          ),
        }}
      />

      {/* Not tabs: reached by navigation only */}
      <Tabs.Screen name="likes" options={{ ...hidden, title: "Matches" }} />
      <Tabs.Screen name="chat" options={{ ...hidden, title: "Chat" }} />
      <Tabs.Screen name="voice-call" options={{ ...hidden, title: "Voice call" }} />
      <Tabs.Screen name="video-call" options={{ ...hidden, title: "Video call" }} />
      {/* Reset the settings stack on leave, so Back from any settings page returns to Profile. */}
      <Tabs.Screen name="profile-settings" options={{ ...hidden, title: "Settings", popToTopOnBlur: true }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  authGate: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
    backgroundColor: color.bg,
    padding: space.xxl,
  },
  tabBar: {
    backgroundColor: color.surface,
    borderTopColor: color.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space.sm,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabBarLabel: { fontFamily: font.bodyStrong, fontSize: 12 },
});
