import { router } from "expo-router";
import {
  completeSocialAuthCallback,
  isPrivateRelayEmail,
  routeAfterSocialSignIn,
  saveSocialUserType,
} from "../socialAuth";
import { supabase } from "@/src/config/supabase";
import { ensureUserProfile } from "@/src/features/profile/api/ensureUserProfile";
import { saveBasicInfo } from "@/src/features/account/api/basicInfoApi";

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
}));

jest.mock("expo-linking", () => ({
  createURL: jest.fn(() => "pinaymate://social-auth-callback"),
}));

jest.mock("expo-web-browser", () => ({
  openAuthSessionAsync: jest.fn(),
}));

jest.mock("@/src/features/profile/api/ensureUserProfile", () => ({
  ensureUserProfile: jest.fn(),
}));

jest.mock("@/src/config/supabase", () => ({
  supabase: {
    auth: {
      exchangeCodeForSession: jest.fn(),
      getSession: jest.fn(),
      getUser: jest.fn(),
      signInWithOAuth: jest.fn(),
      updateUser: jest.fn(),
    },
    from: jest.fn(),
    rpc: jest.fn(),
  },
}));

const baseUser = {
  id: "social-user-1",
  email: "maria@example.com",
  user_metadata: {},
};

const session = { user: baseUser } as never;

function mockProfileQuery(data: Record<string, unknown> | null, error: unknown = null) {
  const maybeSingle = jest.fn().mockResolvedValue({ data, error });
  const eq = jest.fn(() => ({ maybeSingle }));
  const select = jest.fn(() => ({ eq }));
  (supabase.from as jest.Mock).mockReturnValue({ select });
  return { select, eq, maybeSingle };
}

describe("socialAuth", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("requires a new social user with a trigger-created profile to choose a location path", async () => {
    mockProfileQuery({
      user_type: "foreigner",
      first_name: "User",
      basic_info_completed: false,
      photos_completed: false,
      location_completed: false,
      preferences_completed: false,
    });

    await routeAfterSocialSignIn({
      user: {
        ...baseUser,
        user_metadata: { name: "Maria Santos" },
      },
    } as never);

    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/(auth)/user-type-selection",
      params: { social: "1", firstName: "Maria" },
    });
  });

  it("routes a returning social user to basic info using explicit metadata user_type instead of trigger fallback", async () => {
    mockProfileQuery({
      user_type: "foreigner",
      first_name: "User",
      basic_info_completed: false,
      photos_completed: false,
      location_completed: false,
      preferences_completed: false,
    });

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

  it("routes an existing completed account without metadata user_type straight to the app", async () => {
    mockProfileQuery({
      user_type: "filipina",
      first_name: "Maria",
      basic_info_completed: true,
      photos_completed: true,
      location_completed: true,
      preferences_completed: true,
    });

    await routeAfterSocialSignIn({
      user: {
        ...baseUser,
        user_metadata: {},
      },
    } as never);

    expect(router.replace).toHaveBeenCalledWith("/(main)");
  });

  it("routes an existing partially completed account without metadata user_type to its next incomplete step", async () => {
    mockProfileQuery({
      user_type: "foreigner",
      first_name: "Alex",
      basic_info_completed: true,
      photos_completed: false,
      location_completed: false,
      preferences_completed: false,
    });

    await routeAfterSocialSignIn({
      user: {
        ...baseUser,
        user_metadata: {},
      },
    } as never);

    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/(auth)/account-setup/profile-photos",
      params: { userType: "foreigner", firstName: "Alex" },
    });
  });

  it("avoids direct revoked profile writes in saveSocialUserType and delegates persistence to save_basic_info RPC", async () => {
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session },
      error: null,
    });
    (ensureUserProfile as jest.Mock).mockResolvedValue({
      id: "social-user-1",
      user_type: "foreigner",
      first_name: "User",
      basic_info_completed: false,
    });
    (supabase.auth.updateUser as jest.Mock).mockResolvedValue({ error: null });

    await expect(saveSocialUserType("filipina", "Maria")).resolves.toEqual({
      firstName: "Maria",
      userType: "filipina",
    });

    expect(ensureUserProfile).toHaveBeenCalledWith({
      userId: "social-user-1",
      email: "maria@example.com",
      userType: "filipina",
      firstName: "Maria",
    });
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      data: { user_type: "filipina", first_name: "Maria" },
    });
    expect(supabase.from).not.toHaveBeenCalled();

    // Confirm the next onboarding step persists user_type via save_basic_info RPC with no gender assumption.
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: baseUser },
      error: null,
    });
    (supabase.rpc as jest.Mock).mockResolvedValue({
      data: [
        {
          updated_at: "2026-12-28T10:00:00.000Z",
          gender: null,
          user_type: "filipina",
        },
      ],
      error: null,
    });

    const saved = await saveBasicInfo({
      firstName: "Maria",
      lastName: "Santos",
      age: 26,
      userType: "filipina",
    });

    expect(supabase.rpc).toHaveBeenCalledWith("save_basic_info", {
      p_first_name: "Maria",
      p_last_name: "Santos",
      p_age: 26,
      p_user_type: "filipina",
    });
    expect(saved.data.gender).toBeNull();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("preserves locked user_type when basic info is already completed", async () => {
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session },
      error: null,
    });
    (ensureUserProfile as jest.Mock).mockResolvedValue({
      id: "social-user-1",
      user_type: "filipina",
      first_name: "Maria",
      basic_info_completed: true,
    });

    await expect(saveSocialUserType("foreigner", "Maria")).resolves.toEqual({
      firstName: "Maria",
      userType: "filipina",
    });

    expect(supabase.auth.updateUser).not.toHaveBeenCalled();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("handles private relay emails and null names without deriving names from email", async () => {
    const relayEmail = "abc123@privaterelay.appleid.com";
    expect(isPrivateRelayEmail(relayEmail)).toBe(true);
    expect(isPrivateRelayEmail("maria@example.com")).toBe(false);
    expect(isPrivateRelayEmail(null)).toBe(false);

    mockProfileQuery(null);
    const relaySession = {
      user: {
        id: "relay-user-1",
        email: relayEmail,
        user_metadata: {},
      },
    } as never;

    await routeAfterSocialSignIn(relaySession, null);

    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/(auth)/user-type-selection",
      params: { social: "1", firstName: "" },
    });

    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: relaySession },
      error: null,
    });
    (ensureUserProfile as jest.Mock).mockResolvedValue({
      id: "relay-user-1",
      user_type: "foreigner",
      first_name: "User",
      basic_info_completed: false,
    });
    (supabase.auth.updateUser as jest.Mock).mockResolvedValue({ error: null });

    await expect(saveSocialUserType("foreigner", null)).resolves.toEqual({
      firstName: "",
      userType: "foreigner",
    });
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      data: { user_type: "foreigner" },
    });
  });

  it("exchanges a PKCE callback code and continues onboarding", async () => {
    mockProfileQuery(null);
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

  it("rejects OAuth error callbacks without attempting code exchange", async () => {
    await expect(
      completeSocialAuthCallback(
        "pinaymate://social-auth-callback?error=access_denied&code=ignored",
      ),
    ).rejects.toThrow("Google sign-in could not be completed.");

    expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });
});
