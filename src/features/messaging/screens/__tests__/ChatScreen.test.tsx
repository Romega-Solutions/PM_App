import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { supabase } from "@/src/config/supabase";
import { useMessageStore } from "@/src/stores/messageStore";
import { MESSAGE_RATE_LIMIT_ERROR } from "../../api/messages.api";
import ChatScreen from "../ChatScreen";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const CURRENT_USER_ID = "11111111-1111-4111-8111-111111111111";
const RECIPIENT_ID = "22222222-2222-4222-8222-222222222222";

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();
const mockAlert = jest.fn();
const mockAnnounce = jest.fn();
const mockCheckChatAccessBlocked = jest.fn();

let mockSearchParams: Record<string, string | undefined> = {
  userId: RECIPIENT_ID,
  userName: "Kyla",
  isOnline: "true",
};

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
    from: jest.fn(),
    rpc: jest.fn(),
    storage: {
      from: jest.fn(),
    },
  },
}));

jest.mock("@/src/features/messaging/data/seedConversations", () => ({
  DEMO_CURRENT_USER_ID: "demo-user-id",
  getSeedConversationPhotoSource: jest.fn(() => null),
  isSeedConversationId: jest.fn(() => false),
  createSeedOutgoingMessage: jest.fn(),
  createSeedOutgoingImageMessage: jest.fn(),
  getSeedMessages: jest.fn(() => []),
}));

jest.mock("../../api/conversations.api", () => ({
  checkChatAccessBlocked: (...args: unknown[]) =>
    mockCheckChatAccessBlocked(...args),
}));

jest.mock("../../api/realtime.api", () => ({
  realtimeApi: {
    subscribeToMessages: jest.fn(() => jest.fn()),
    subscribeToTyping: jest.fn(() => jest.fn()),
    subscribeToReadReceipts: jest.fn(() => jest.fn()),
    broadcastTyping: jest.fn().mockResolvedValue(undefined),
    broadcastReadReceipt: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => mockSearchParams,
}));

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

jest.mock("expo-linear-gradient", () => ({
  LinearGradient: "LinearGradient",
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children?: React.ReactNode }) =>
    jest.requireActual<typeof React>("react").createElement("SafeAreaView", null, children),
}));

jest.mock("lucide-react-native", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  const icon = () => ReactModule.createElement("Icon");
  return new Proxy(
    {},
    {
      get: () => icon,
    },
  );
});

jest.mock("react-native", () => {
  const ReactModule = jest.requireActual<typeof React>("react");
  const host = (name: string) =>
    ({ children, ...props }: { children?: React.ReactNode }) =>
      ReactModule.createElement(name, props, children);

  const FlatList = ({
    data = [],
    renderItem,
    keyExtractor,
    ListEmptyComponent,
    ListFooterComponent,
  }: {
    data?: any[];
    renderItem?: (info: { item: any; index: number }) => React.ReactNode;
    keyExtractor?: (item: any, index: number) => string;
    ListEmptyComponent?: React.ReactNode;
    ListFooterComponent?: React.ReactNode;
  }) =>
    ReactModule.createElement(
      "FlatList",
      null,
      data.length === 0
        ? ListEmptyComponent
        : data.map((item, index) =>
            ReactModule.createElement(
              "View",
              { key: keyExtractor ? keyExtractor(item, index) : String(index) },
              renderItem ? renderItem({ item, index }) : null,
            ),
          ),
      ListFooterComponent,
    );

  return {
    ActionSheetIOS: { showActionSheetWithOptions: jest.fn() },
    ActivityIndicator: host("ActivityIndicator"),
    AccessibilityInfo: {
      announceForAccessibility: (...args: unknown[]) => mockAnnounce(...args),
    },
    Alert: { alert: (...args: unknown[]) => mockAlert(...args) },
    AppState: {
      currentState: "active",
      addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    },
    FlatList,
    Image: host("Image"),
    KeyboardAvoidingView: host("KeyboardAvoidingView"),
    Modal: host("Modal"),
    Pressable: host("Pressable"),
    ScrollView: host("ScrollView"),
    Switch: host("Switch"),
    Platform: { OS: "web", select: (obj: Record<string, unknown>) => obj.web ?? obj.default },
    StatusBar: host("StatusBar"),
    StyleSheet: {
      absoluteFill: {},
      absoluteFillObject: {},
      hairlineWidth: 1,
      flatten: (style: unknown) => style,
      create: (styles: unknown) => styles,
    },
    Text: host("Text"),
    TextInput: ReactModule.forwardRef((props: any, _ref) =>
      ReactModule.createElement("TextInput", props),
    ),
    TouchableOpacity: host("TouchableOpacity"),
    View: host("View"),
  };
});

jest.mock("@/src/theme", () => {
  const theme = {
    colors: {
      dalisay: { 500: "#8D69F6", 900: "#1F1033", 950: "#0F0814" },
      amihan: { 500: "#EF3E78" },
      neutral: { white: "#FFFFFF", black: "#000000" },
    },
    semanticColors: {
      background: "#0F0814",
      surface: "#1A1026",
      primary: "#EF3E78",
      secondary: "#8D69F6",
      error: "#EF3E78",
      success: "#10B981",
      warning: "#F59E0B",
    },
  };
  return {
    useAppTheme: () => theme,
    makeStyles: (factory: (value: typeof theme) => unknown) => () =>
      factory(theme),
  };
});

jest.mock("@/src/stores/authStore", () => ({
  useAuthStore: (selector: (state: { demoUserType: string }) => unknown) =>
    selector({ demoUserType: "foreigner" }),
}));

jest.mock("../../components/MessageBubble", () => ({
  MessageBubble: "MessageBubble",
}));
jest.mock("../../components/DateHeader", () => ({
  DateHeader: "DateHeader",
}));
jest.mock("../../components/ScrollToBottomFab", () => ({
  ScrollToBottomFab: "ScrollToBottomFab",
}));
jest.mock("../../components/TypingIndicator", () => ({
  TypingIndicator: "TypingIndicator",
}));

function createMessagesQueryMock(rows: unknown[] = []) {
  const query: any = {
    select: jest.fn(() => query),
    or: jest.fn(() => query),
    eq: jest.fn(() => query),
    gt: jest.fn(() => query),
    order: jest.fn(() => query),
    limit: jest.fn().mockResolvedValue({ data: rows, error: null }),
  };
  return query;
}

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

describe("ChatScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useMessageStore.getState().clearCache();
    mockSearchParams = {
      userId: RECIPIENT_ID,
      userName: "Kyla",
      isOnline: "true",
    };
    mockCheckChatAccessBlocked.mockResolvedValue(false);
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: { id: CURRENT_USER_ID } },
      error: null,
    });
    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "messages") return createMessagesQueryMock([]);
      throw new Error(`Unexpected table: ${table}`);
    });
  });

  it("mounts with a real match payload and empty message store without a render loop", async () => {
    let renderCount = 0;
    const onRender = () => {
      renderCount += 1;
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <React.Profiler id="ChatScreen" onRender={onRender}>
          <ChatScreen />
        </React.Profiler>,
      );
      await flushPromises();
    });

    expect(renderCount).toBeLessThan(15);
    expect(collectText(tree)).toContain("Say hello to Kyla");
    expect(collectText(tree)).not.toContain("Messages didn't load");
    tree.unmount();
  });

  it("handles PT429 rate-limit errors with a friendly banner and no retry loop", async () => {
    const errorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    (supabase.rpc as jest.Mock).mockResolvedValue({
      data: null,
      error: {
        code: "PT429",
        message: "Too many requests. Please wait and try again.",
      },
    });

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<ChatScreen />);
      await flushPromises();
    });

    await act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: "Message Kyla" })
        .props.onChangeText("Hi Kyla!");
    });

    await act(async () => {
      await tree.root
        .findByProps({ accessibilityLabel: "Send" })
        .props.onPress();
      await flushPromises();
    });

    const text = collectText(tree);
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
    expect(text).toContain(MESSAGE_RATE_LIMIT_ERROR);
    expect(text).not.toContain("Messages didn't load");
    expect(
      tree.root.findByProps({ accessibilityLabel: "Message Kyla" }).props.value,
    ).toBe("Hi Kyla!");

    errorSpy.mockRestore();
    tree.unmount();
  });

  it("blocks access and hides the composer when the member is blocked", async () => {
    mockCheckChatAccessBlocked.mockResolvedValue(true);

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<ChatScreen />);
      await flushPromises();
    });

    const text = collectText(tree);
    expect(text).toContain("Messaging is closed");
    expect(
      tree.root.findAllByProps({ accessibilityLabel: "Message Kyla" }),
    ).toHaveLength(0);
    expect(supabase.rpc).not.toHaveBeenCalled();

    tree.unmount();
  });
});
