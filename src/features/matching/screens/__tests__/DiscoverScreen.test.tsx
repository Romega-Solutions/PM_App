import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { supabase } from "@/src/config/supabase";
import { fetchDiscoverProfiles, likeProfile } from "../../api/matchingApi";
import { DiscoverScreen } from "../DiscoverScreen";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const CURRENT_USER_ID = "11111111-1111-4111-8111-111111111111";
const KYLA_ID = "22222222-2222-4222-8222-222222222222";
const ANA_ID = "33333333-3333-4333-8333-333333333333";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/src/config/supabase", () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
  },
}));

jest.mock("@/src/features/matching/data/seedProfiles", () => ({
  getSeedProfiles: jest.fn(() => []),
  isSeedProfileId: jest.fn(() => false),
}));

jest.mock("@/src/features/messaging/data/seedConversations", () => ({
  getSeedConversationForProfileId: jest.fn(() => null),
}));

jest.mock("@/src/features/profile/data/demoSettingsStore", () => ({
  getDemoMatchPreferences: jest.fn(() => ({
    ageMin: "18",
    ageMax: "65",
    relationshipGoal: "any",
  })),
}));

jest.mock("../../api/matchingApi", () => ({
  fetchDiscoverProfiles: jest.fn(),
  likeProfile: jest.fn(),
  passProfile: jest.fn(),
  superLikeProfile: jest.fn(),
  MATCHING_ERRORS: {
    LIKE: "Like did not send. Check your connection and try again.",
    PASS: "Pass did not save. Check your connection and try again.",
    UNDO: "Undo did not complete. Check your connection and try again.",
    SUPERLIKE: "Super like did not send. Check your connection and try again.",
    RATE_LIMITED: "You are swiping too quickly. Wait a moment and try again.",
  },
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
}));

jest.mock("expo-linear-gradient", () => ({
  LinearGradient: "LinearGradient",
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock("lucide-react-native", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  const icon = () => ReactModule.createElement("Icon");
  return new Proxy({}, { get: () => icon });
});

jest.mock("react-native", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  const host = (name: string) =>
    ({ children, ...props }: { children?: React.ReactNode }) =>
      ReactModule.createElement(name, props, children);

  class FakeValue {
    interpolate() {
      return 0;
    }
  }
  class FakeValueXY {
    x = new FakeValue();
    y = new FakeValue();
    setValue() {}
  }

  return {
    ActivityIndicator: host("ActivityIndicator"),
    Animated: {
      Value: FakeValue,
      ValueXY: FakeValueXY,
      spring: () => ({ start: (cb?: () => void) => cb?.() }),
      View: host("AnimatedView"),
    },
    Dimensions: { get: () => ({ width: 400, height: 800 }) },
    PanResponder: { create: () => ({ panHandlers: {} }) },
    Platform: { OS: "web" },
    StatusBar: host("StatusBar"),
    StyleSheet: { absoluteFill: {}, create: (styles: unknown) => styles },
    Text: host("Text"),
    TouchableOpacity: host("TouchableOpacity"),
    View: host("View"),
  };
});

jest.mock("@/src/theme/ThemeContext", () => {
  const theme = {
    colors: {
      dalisay: { 900: "#1F1033", 950: "#0F0814" },
      neutral: { white: "#FFFFFF", black: "#000000" },
    },
    semanticColors: {
      background: "#0F0814",
      surface: "#1A1026",
      primary: "#EF3E78",
    },
  };
  return {
    useAppTheme: () => theme,
  };
});

jest.mock("@/src/theme/makeStyles", () => ({
  makeStyles: (factory: (value: any) => unknown) => () =>
    factory({
      colors: {
        dalisay: { 900: "#1F1033", 950: "#0F0814" },
        neutral: { white: "#FFFFFF", black: "#000000" },
      },
      semanticColors: {
        background: "#0F0814",
        surface: "#1A1026",
        primary: "#EF3E78",
      },
    }),
}));

jest.mock("@/src/stores/authStore", () => ({
  useAuthStore: (selector: (state: { demoUserType: string }) => unknown) =>
    selector({ demoUserType: "foreigner" }),
}));

jest.mock("@/src/components/ui/LaunchStateNotice", () => ({
  LaunchStateNotice: "LaunchStateNotice",
}));

jest.mock("../../components/ActionButtons", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  return {
    ActionButtons: ({ onLike, onPass }: { onLike: () => void; onPass: () => void }) =>
      ReactModule.createElement(
        "View",
        null,
        ReactModule.createElement("Button", {
          testID: "like-button",
          onPress: onLike,
        }),
        ReactModule.createElement("Button", {
          testID: "pass-button",
          onPress: onPass,
        }),
      ),
  };
});

jest.mock("../../components/ProfileCard", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  return {
    ProfileCard: ({
      profile,
      isPreview,
    }: {
      profile: { id: string; name: string };
      isPreview?: boolean;
    }) =>
      ReactModule.createElement(
        "Text",
        { testID: isPreview ? "preview-card" : "top-card" },
        `${profile.name}:${profile.id}`,
      ),
  };
});

jest.mock("../../components/MatchModal", () => ({
  MatchModal: "MatchModal",
}));

jest.mock("../../components/ProfileDetailsModal", () => ({
  ProfileDetailsModal: "ProfileDetailsModal",
}));

function collectText(tree: TestRenderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType("Text" as React.ElementType)
    .map((node: any) => {
      const children = node.props.children;
      return Array.isArray(children) ? children.join("") : String(children ?? "");
    })
    .join(" ");
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe("DiscoverScreen", () => {
  const kyla = {
    id: KYLA_ID,
    first_name: "Kyla",
    age: 26,
    gender: "female",
    user_type: "filipina",
    photos: [],
    city: "Manila",
    country: "Philippines",
    is_verified: true,
    is_active: true,
    interests: [],
    looking_for_gender: "male",
    age_preference_min: 20,
    age_preference_max: 40,
    distance_preference_km: 50,
    is_premium: false,
    created_at: "2026-12-01T00:00:00.000Z",
    last_active_at: "2026-12-19T00:00:00.000Z",
  };

  const ana = {
    ...kyla,
    id: ANA_ID,
    first_name: "Ana",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: { id: CURRENT_USER_ID } },
      error: null,
    });
    (fetchDiscoverProfiles as jest.Mock).mockResolvedValue({
      data: [kyla, ana],
      error: null,
    });
    (likeProfile as jest.Mock).mockResolvedValue({
      success: true,
      isMatch: false,
    });
  });

  it("removes a liked profile immediately and advances the top card without duplicating it", async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<DiscoverScreen />);
      await flushPromises();
    });

    expect(
      tree.root.findByProps({ testID: "top-card" }).props.children,
    ).toBe(`Kyla:${KYLA_ID}`);
    expect(collectText(tree)).toContain("2 left");

    await act(async () => {
      await tree.root.findByProps({ testID: "like-button" }).props.onPress();
      await flushPromises();
    });

    expect(likeProfile).toHaveBeenCalledWith(CURRENT_USER_ID, KYLA_ID);
    expect(
      tree.root.findByProps({ testID: "top-card" }).props.children,
    ).toBe(`Ana:${ANA_ID}`);
    expect(collectText(tree)).toContain("1 left");
    expect(collectText(tree)).not.toContain(`Kyla:${KYLA_ID}`);

    tree.unmount();
  });
});
