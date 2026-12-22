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
    Alert: { alert: jest.fn() },
    Platform: { OS: "web" },
    ScrollView: ReactModule.forwardRef(
      ({ children }: { children?: React.ReactNode }, _ref: unknown) =>
        ReactModule.createElement("ScrollView", null, children),
    ),
    StatusBar: host("StatusBar"),
    StyleSheet: { absoluteFill: {}, create: (styles: unknown) => styles },
    Text: host("Text"),
    TouchableOpacity: host("TouchableOpacity"),
    View: host("View"),
  };
});

jest.mock("@/src/stores/authStore", () => ({
  useAuthStore: (selector: (state: { demoUserType: string }) => unknown) =>
    selector({ demoUserType: "foreigner" }),
}));

jest.mock("@/src/features/safety/api/safetyApi", () => ({
  blockUser: jest.fn(),
}));

// The redesign's UI kit, reduced to plain host elements. Screen renders its footer
// (where Like and Pass live) and Button keeps its label and onPress.
jest.mock("@/src/ui", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  const host = (name: string) =>
    ({ children, ...props }: { children?: React.ReactNode }) =>
      ReactModule.createElement(name, props, children);
  return {
    ActionSheet: host("ActionSheet"),
    BLOCK_LABEL: "Block",
    REPORT_LABEL: "Report",
    Button: (props: { label: string; onPress: () => void }) =>
      ReactModule.createElement("Button", { testID: `${props.label.toLowerCase()}-button`, ...props }),
    EmptyState: (props: { title: string }) => ReactModule.createElement("Text", null, props.title),
    Header: host("Header"),
    IconButton: host("IconButton"),
    Notice: (props: { text: string }) => ReactModule.createElement("Text", null, props.text),
    Screen: ({ children, footer }: { children?: React.ReactNode; footer?: React.ReactNode }) =>
      ReactModule.createElement("Screen", null, children, footer),
    color: new Proxy({}, { get: () => "#000000" }),
    space: new Proxy({}, { get: () => 8 }),
  };
});

jest.mock("../../components/ProfileView", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  return {
    ProfileView: ({ profile }: { profile: { id: string; name: string } }) =>
      ReactModule.createElement("Text", { testID: "top-card" }, `${profile.name}:${profile.id}`),
  };
});

jest.mock("../../components/MatchDialog", () => ({
  MatchDialog: "MatchDialog",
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

  it("removes a liked profile immediately and shows the next one without duplicating it", async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<DiscoverScreen />);
      await flushPromises();
    });

    expect(
      tree.root.findByProps({ testID: "top-card" }).props.children,
    ).toBe(`Kyla:${KYLA_ID}`);

    await act(async () => {
      await tree.root.findByProps({ testID: "like-button" }).props.onPress();
      await flushPromises();
    });

    expect(likeProfile).toHaveBeenCalledWith(CURRENT_USER_ID, KYLA_ID);
    expect(
      tree.root.findByProps({ testID: "top-card" }).props.children,
    ).toBe(`Ana:${ANA_ID}`);
    expect(collectText(tree)).not.toContain(`Kyla:${KYLA_ID}`);

    tree.unmount();
  });
});
