import { router } from "expo-router";
import {
  completeSocialAuthCallback,
  routeAfterSocialSignIn,
  saveSocialUserType,
} from "../socialAuth";
import { supabase } from "@/src/config/supabase";

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
}));

jest.mock("expo-linking", () => ({
  createURL: jest.fn(() => "pinaymate://social-auth-callback"),
}));

jest.mock("expo-web-browser", () => ({
  openAuthSessionAsync: jest.fn(),
}));

jest.mock("@/src/config/supabase", () => ({
  supabase: {
    auth: {
      exchangeCodeForSession: jest.fn(),
      getSession: jest.fn(),
      signInWithIdToken: jest.fn(),
      signInWithOAuth: jest.fn(),
      updateUser: jest.fn(),
    },
    from: jest.fn(),
  },
}));

const baseUser = {
  id: "social-user-1",
  email: "maria@example.com",
  user_metadata: {},
};

const session = { user: baseUser } as never;

describe("socialAuth", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("requires a new social user to choose a profile type", async () => {
    await routeAfterSocialSignIn({
      user: {
        ...baseUser,
        user_metadata: { name: "Maria Santos" },
      },
    } as never);

    expect(supabase.from).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/(auth)/user-type-selection",
      params: { social: "1", firstName: "Maria" },
    });
  });

  it("sends an existing social user to the first incomplete profile step", async () => {
    const maybeSingle = jest.fn().mockResolvedValue({
      data: {
        user_type: "filipina",
        first_name: "Maria",
        basic_info_completed: false,
        photos_completed: false,
        location_completed: false,
        preferences_completed: false,
      },
      error: null,
    });
    const eq = jest.fn(() => ({ maybeSingle }));
    const select = jest.fn(() => ({ eq }));
    (supabase.from as jest.Mock).mockReturnValue({ select });

    await routeAfterSocialSignIn({
      user: {
        ...baseUser,
        user_metadata: { user_type: "filipina", first_name: "Maria" },
      },
    } as never);

    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/(auth)/account-setup/basic-info",
      params: { userType: "filipina", firstName: "Maria" },
    });
  });

  it("persists an explicit social profile choice before basic info", async () => {
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session },
      error: null,
    });
    (supabase.auth.updateUser as jest.Mock).mockResolvedValue({ error: null });
    const upsert = jest.fn().mockResolvedValue({ error: null });
    (supabase.from as jest.Mock).mockReturnValue({ upsert });

    await expect(saveSocialUserType("filipina", "Maria")).resolves.toEqual({
      firstName: "Maria",
      userType: "filipina",
    });

    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      data: { user_type: "filipina", first_name: "Maria" },
    });
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "social-user-1",
        user_type: "filipina",
        gender: "female",
        looking_for_gender: "male",
      }),
    );
  });

  it("exchanges a PKCE callback code and continues onboarding", async () => {
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: null },
    });
    (supabase.auth.exchangeCodeForSession as jest.Mock).mockResolvedValue({
      data: { session },
      error: null,
    });

    await completeSocialAuthCallback(
      "pinaymate://social-auth-callback?code=safe-code",
    );

    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith(
      "safe-code",
    );
    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/(auth)/user-type-selection",
      params: { social: "1", firstName: "" },
    });
  });
});
