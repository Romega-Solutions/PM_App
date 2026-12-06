// app/(auth)/welcome.tsx
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { BadgeCheck, HeartHandshake, ShieldCheck, UserRound, Users } from "lucide-react-native";
import React from "react";
import {
  Dimensions,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PrimaryButton from "../../src/components/ui/PrimaryButton";
import SecondaryButton from "../../src/components/ui/SecondaryButton";
import BanigEdge from "../../src/components/ui/BanigEdge";
import { colors } from "../../src/theme/colors";
import { spacing } from "@/src/shared/utils/spacing";
import {
  BETA_DEMO_COPY,
  type DemoPreviewUserType,
  isBetaDemoModeEnabled,
} from "../../src/features/auth/demoMode";
import { useAuthStore } from "../../src/stores/authStore";

const { width } = Dimensions.get("window");

// Brand-aligned colors
const BRAND_BG = colors.banig.plum; // Banig plum, as on the website's dark bands
const BURI = colors.banig.buri;
const WHITE = "#FFFFFF";
const TEXT_SECONDARY = "rgba(255, 255, 255, 0.88)";
// Plum wash over the photo so white and buri text stay readable on a bright image
const OVERLAY = [
  "rgba(52, 8, 57, 0.72)", // plum at the top, behind the logo and kicker
  "rgba(52, 8, 57, 0.66)", // lets the photo show through behind the headline
  "rgba(52, 8, 57, 0.90)", // dark base blend
  "rgba(52, 8, 57, 0.98)", // near-opaque base
] as const;

export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const startDemoSession = useAuthStore((state) => state.startDemoSession);

  const handleBetaPreview = (userType: DemoPreviewUserType) => {
    startDemoSession(userType);
    router.replace("/(main)");
  };

  return (
    <View style={{ flex: 1, backgroundColor: BRAND_BG }}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      {/* Background */}
      <View style={StyleSheet.absoluteFill}>
        <Image
          source={require("../../assets/images/onboarding/welcome-friends.webp")}
          style={styles.bgImage}
          resizeMode="cover"
          accessible
          accessibilityLabel="Friends talking and laughing outdoors at golden hour"
        />
        <LinearGradient
          colors={OVERLAY}
          locations={[0, 0.35, 0.75, 1]}
          style={styles.gradient}
        />
      </View>

      {/* Content */}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(insets.bottom + 24, 36),
            paddingHorizontal: 24,
          },
        ]}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {/* Center header */}
        <View style={styles.header}>
          <View
            style={styles.logoContainer}
            accessible
            accessibilityRole="image"
            accessibilityLabel="PinayMate logo"
          >
            <Image
              source={require("../../assets/images/brand/logo-no-bg.webp")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          {/* Messaging */}
          <View style={styles.heroTextWrap} accessible>
            <Text style={styles.kicker} maxFontSizeMultiplier={1.2}>
              Filipino-first, made with care
            </Text>
            <Text
              style={[styles.heroHeading, { fontFamily: "HelloParis-Bold" }]}
              maxFontSizeMultiplier={1.22}
            >
              Real people.{"\n"}Shared values.{"\n"}Meaningful connections.
            </Text>
            <Text
              style={[styles.subtitle, { fontFamily: "Lora-Regular" }]}
              maxFontSizeMultiplier={1.25}
            >
              A bridge between the Philippines and the world. Build an honest
              profile with safety prompts and privacy-aware setup first.
            </Text>
          </View>

          <View
            style={styles.trustGrid}
            accessible
            accessibilityLabel="PinayMate trust signals include profile-first setup, review cues, and clear privacy terms"
          >
            <View style={styles.trustPill}>
              <ShieldCheck size={16} color={WHITE} strokeWidth={2.4} />
              <Text style={styles.trustText}>Safety cues</Text>
            </View>
            <View style={styles.trustPill}>
              <BadgeCheck size={16} color={WHITE} strokeWidth={2.4} />
              <Text style={styles.trustText}>Review cues</Text>
            </View>
            <View style={styles.trustPill}>
              <Users size={16} color={WHITE} strokeWidth={2.4} />
              <Text style={styles.trustText}>Mutual intent</Text>
            </View>
          </View>
        </View>

        {/* Bottom actions */}
        <View style={[styles.actions, { paddingBottom: insets.bottom + 8 }]}>
          <BanigEdge height={12} style={styles.banigEdge} />
          <PrimaryButton
            title="Start Profile Setup"
            onPress={() => router.push("/(auth)/user-type-selection")}
            accessibilityLabel="Start PinayMate profile setup"
            accessibilityHint="Starts onboarding for your PinayMate profile"
          />
          <SecondaryButton
            title="Sign In"
            variant="purple"
            onPress={() => router.push("/(auth)/signin")}
            accessibilityLabel="Sign In"
            accessibilityHint="Log in to your existing account"
          />
          {isBetaDemoModeEnabled() ? (
            <View style={styles.demoPreviewGroup}>
              <View style={styles.demoPreviewHeader}>
                <Text style={styles.demoPreviewTitle}>
                  {BETA_DEMO_COPY.title}
                </Text>
                <Text style={styles.demoPreviewText}>
                  Explore the main tabs with seeded data. No account is created.
                </Text>
              </View>
              <View style={styles.demoPreviewOptions}>
                <Pressable
                  style={styles.demoPreviewOption}
                  onPress={() => handleBetaPreview("foreigner")}
                  accessibilityRole="button"
                  accessibilityLabel="Preview as a member from abroad"
                  accessibilityHint="Opens demo profiles from the Philippines, with likes, messages, and profile screens, without login"
                >
                  <UserRound size={19} color={WHITE} strokeWidth={2.4} />
                  <View style={styles.demoPreviewOptionCopy}>
                    <Text style={styles.demoPreviewOptionTitle}>
                      Member abroad preview
                    </Text>
                    <Text style={styles.demoPreviewOptionText}>
                      Browse demo profiles from the Philippines
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  style={styles.demoPreviewOption}
                  onPress={() => handleBetaPreview("filipina")}
                  accessibilityRole="button"
                  accessibilityLabel="Preview as a Filipina member"
                  accessibilityHint="Opens demo profiles from abroad, with likes, messages, and profile screens, without login"
                >
                  <HeartHandshake size={19} color={WHITE} strokeWidth={2.4} />
                  <View style={styles.demoPreviewOptionCopy}>
                    <Text style={styles.demoPreviewOptionTitle}>
                      Filipina member preview
                    </Text>
                    <Text style={styles.demoPreviewOptionText}>
                      Browse demo profiles from abroad
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>
          ) : null}
          <View style={styles.legalWrap}>
            <Text style={[styles.legal, { fontFamily: "DMSans-Regular" }]}>
              By continuing, you agree to PinayMate's terms and privacy policy.
            </Text>
            <View style={styles.legalLinks}>
              <Pressable
                onPress={() => router.push("/(auth)/terms")}
                accessibilityRole="button"
                accessibilityLabel="Read PinayMate terms of service"
                accessibilityHint="Opens the PinayMate terms overview"
                hitSlop={10}
              >
                <Text
                  style={[styles.legalLink, { fontFamily: "DMSans-SemiBold" }]}
                >
                  Terms of Service
                </Text>
              </Pressable>
              <Text style={styles.legalSeparator}>and</Text>
              <Pressable
                onPress={() => router.push("/(auth)/privacy")}
                accessibilityRole="button"
                accessibilityLabel="Read PinayMate privacy policy"
                accessibilityHint="Opens the PinayMate privacy overview"
                hitSlop={10}
              >
                <Text
                  style={[styles.legalLink, { fontFamily: "DMSans-SemiBold" }]}
                >
                  Privacy Policy
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bgImage: { width: "100%", height: "100%", position: "absolute" },
  gradient: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },

  content: {
    flexGrow: 1,
    justifyContent: "space-between",
    rowGap: spacing.lg,
    zIndex: 2,
  },
  header: { alignItems: "center", flex: 1, justifyContent: "center" },

  logoContainer: {
    width: Math.min(width * 0.42, 170),
    height: Math.min(width * 0.42, 170),
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
    shadowColor: "#EF3E78",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 40,
    elevation: 20,
  },
  logoImage: {
    width: Math.min(width * 0.28, 118),
    height: Math.min(width * 0.28, 118),
  },

  heroTextWrap: { alignItems: "center", marginBottom: 24 },
  kicker: {
    color: BURI,
    fontFamily: "DMSans-SemiBold",
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    marginBottom: 12,
    textAlign: "center",
  },
  banigEdge: {
    borderRadius: 3,
    opacity: 0.95,
  },
  heroHeading: {
    fontSize: 27,
    color: WHITE,
    textAlign: "center",
    lineHeight: 34,
    marginBottom: 16,
    textShadowColor: "rgba(239, 62, 120, 0.5)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 12,
    letterSpacing: 0,
    paddingHorizontal: 10,
  },
  subtitle: {
    fontSize: 16,
    color: TEXT_SECONDARY,
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 16,
    textShadowColor: "rgba(0, 0, 0, 0.6)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  trustGrid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 4,
  },
  trustPill: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    backgroundColor: "rgba(255, 255, 255, 0.10)",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  trustText: {
    color: WHITE,
    fontFamily: "DMSans-SemiBold",
    fontSize: 12,
    lineHeight: 16,
  },
  actions: {
    gap: 14,
  },
  demoPreviewGroup: {
    width: "100%",
    maxWidth: Platform.OS === "web" ? 420 : undefined,
    alignSelf: "center",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.24)",
    backgroundColor: "rgba(255, 255, 255, 0.10)",
    padding: 14,
    gap: 12,
  },
  demoPreviewHeader: {
    alignItems: "center",
  },
  demoPreviewTitle: {
    color: WHITE,
    fontFamily: "DMSans-SemiBold",
    fontSize: 14,
    marginBottom: 4,
    textAlign: "center",
  },
  demoPreviewText: {
    color: "rgba(255, 255, 255, 0.72)",
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
  },
  demoPreviewOptions: {
    gap: 10,
  },
  demoPreviewOption: {
    minHeight: 58,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(236, 214, 174, 0.36)", // buri
    backgroundColor: "rgba(52, 8, 57, 0.58)",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  demoPreviewOptionCopy: {
    flex: 1,
  },
  demoPreviewOptionTitle: {
    color: WHITE,
    fontFamily: "DMSans-Bold",
    fontSize: 13,
    lineHeight: 18,
  },
  demoPreviewOptionText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  legal: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.65)",
    textAlign: "center",
    lineHeight: 17,
    paddingHorizontal: 16,
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  legalWrap: {
    alignItems: "center",
    marginTop: 16,
    gap: 4,
  },
  legalLinks: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  legalLink: {
    minHeight: 44,
    paddingHorizontal: 4,
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 44,
    textAlign: "center",
    textDecorationLine: "underline",
  },
  legalSeparator: {
    color: "rgba(255, 255, 255, 0.65)",
    fontSize: 12,
    lineHeight: 18,
  },
});
