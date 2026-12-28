import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { supabase } from "@/src/config/supabase";
import { getMatches } from "../../api/matchingApi";
import LikesScreen from "../LikesScreen";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const CURRENT_USER_ID = "11111111-1111-4111-8111-111111111111";
const KYLA_ID = "22222222-2222-4222-8222-222222222222";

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
  getSeedProfilesInOrder: jest.fn(() => []),
  isSeedProfileId: jest.fn(() => false),
}));

jest.mock("@/src/features/messaging/data/seedConversations", () => ({
  getSeedConversationForProfileId: jest.fn(() => null),
}));

jest.mock("../../api/matchingApi", () => ({
  getMatches: jest.fn(),
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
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
    setValue() {}
    stopAnimation() {}
    interpolate() {
      return 0;
    }
  }

  return {
    AccessibilityInfo: { announceForAccessibility: jest.fn() },
    ActivityIndicator: host("ActivityIndicator"),
    Alert: { alert: jest.fn() },
    Animated: {
      Value: FakeValue,
      View: host("AnimatedView"),
    },
    Platform: {
      OS: "android",
      select: (obj: Record<string, unknown>) => obj.android ?? obj.default,
    },
    ScrollView: host("ScrollView"),
    StatusBar: host("StatusBar"),
    Text: host("Text"),
    TouchableOpacity: host("TouchableOpacity"),
    View: host("View"),
  };
});

jest.mock("@/src/theme/ThemeContext", () => ({
  useAppTheme: () => ({
    colors: { neutral: { white: "#FFFFFF", black: "#000000" } },
    semanticColors: { background: "#0F0814", primary: "#EF3E78" },
  }),
}));

jest.mock("@/src/theme/makeStyles", () => ({
  makeStyles: (factory: (value: any) => unknown) => () =>
    factory({
      colors: { neutral: { white: "#FFFFFF", black: "#000000" } },
      semanticColors: { background: "#0F0814", primary: "#EF3E78" },
    }),
}));

jest.mock("@/src/stores/authStore", () => ({
  useAuthStore: (selector: (state: { demoUserType: string }) => unknown) =>
    selector({ demoUserType: "foreigner" }),
}));

jest.mock("../../components/EmptyMatchesState", () => ({
  EmptyMatchesState: "EmptyMatchesState",
}));
jest.mock("../../components/LikesFilter", () => ({
  LikesFilter: "LikesFilter",
}));
jest.mock("../../components/LikesHeader", () => ({
  LikesHeader: "LikesHeader",
}));
jest.mock("../../components/MatchCard", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  return {
    MatchCard: ({ match }: { match: { id: string; name: string } }) =>
      ReactModule.createElement("Text", { testID: "match-card" }, match.name),
  };
});

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe("LikesScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: { id: CURRENT_USER_ID } },
      error: null,
    });
  });

  it("renders one unique MatchCard per profile ID with no duplicate-key warnings", async () => {
    const errorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const kylaProfile = {
      id: KYLA_ID,
      first_name: "Kyla",
      age: 26,
      gender: "female",
      user_type: "filipina",
      photos: [],
      city: "Manila",
      is_verified: true,
    };

    (getMatches as jest.Mock).mockResolvedValue({
      data: [
        {
          id: "like-a-to-f",
          profile: kylaProfile,
          matched_at: "2026-12-19T10:00:00.000Z",
          is_mutual: true,
        },
        {
          id: "like-f-to-a",
          profile: kylaProfile,
          matched_at: "2026-12-19T10:05:00.000Z",
          is_mutual: true,
        },
      ],
      error: null,
    });

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<LikesScreen />);
      await flushPromises();
    });

    const cards = tree.root.findAllByProps({ testID: "match-card" });
    expect(cards).toHaveLength(1);
    expect(cards[0].props.children).toBe("Kyla");

    const consoleErrors = errorSpy.mock.calls.flat().join(" ");
    expect(consoleErrors).not.toMatch(/two children with the same key/i);

    errorSpy.mockRestore();
    tree.unmount();
  });
});
