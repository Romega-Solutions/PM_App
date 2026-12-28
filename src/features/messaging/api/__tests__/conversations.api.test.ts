import { supabase } from "@/src/config/supabase";
import {
  checkChatAccessBlocked,
  getConversationsForUser,
} from "../conversations.api";

jest.mock("@/src/config/supabase", () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(),
    rpc: jest.fn(),
  },
}));

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_F = "22222222-2222-4222-8222-222222222222";

describe("conversations.api", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe("getConversationsForUser", () => {
    it("deduplicates duplicate conversations for the same unordered pair and keeps the newest", async () => {
      (supabase.rpc as jest.Mock).mockResolvedValue({
        data: [
          {
            id: "conv-older",
            participant_1_id: USER_A,
            participant_2_id: USER_F,
            last_message_text: "First hello",
            last_message_at: "2026-12-19T08:00:00.000Z",
            created_at: "2026-12-19T08:00:00.000Z",
            updated_at: "2026-12-19T08:00:00.000Z",
            other_user_id: USER_F,
            other_user_first_name: "Kyla",
            other_user_photos: [],
            other_user_is_active: true,
            unread_count: 1,
          },
          {
            id: "conv-newer",
            participant_1_id: USER_F,
            participant_2_id: USER_A,
            last_message_text: "Latest reply",
            last_message_at: "2026-12-19T09:00:00.000Z",
            created_at: "2026-12-19T08:30:00.000Z",
            updated_at: "2026-12-19T09:00:00.000Z",
            other_user_id: USER_F,
            other_user_first_name: "Kyla",
            other_user_photos: [],
            other_user_is_active: true,
            unread_count: 2,
          },
        ],
        error: null,
      });

      const result = await getConversationsForUser(USER_A);

      expect(result.error).toBeNull();
      expect(result.data).toHaveLength(1);
      expect(result.data?.[0].id).toBe("conv-newer");
      expect(result.data?.[0].last_message_text).toBe("Latest reply");
      expect(result.data?.[0].unread_count).toBe(2);
    });
  });

  describe("checkChatAccessBlocked", () => {
    it("returns true when the current user has blocked the recipient", async () => {
      const limit = jest.fn().mockResolvedValue({
        data: [{ id: "block-1" }],
        error: null,
      });
      const eqBlocked = jest.fn(() => ({ limit }));
      const eqBlocker = jest.fn(() => ({ eq: eqBlocked }));
      const select = jest.fn(() => ({ eq: eqBlocker }));
      (supabase.from as jest.Mock).mockReturnValue({ select });

      const blocked = await checkChatAccessBlocked(USER_A, USER_F);

      expect(blocked).toBe(true);
      expect(supabase.from).toHaveBeenCalledWith("user_blocks");
      expect(eqBlocker).toHaveBeenCalledWith("blocker_id", USER_A);
      expect(eqBlocked).toHaveBeenCalledWith("blocked_user_id", USER_F);
    });

    it("returns false when no block row exists", async () => {
      const limit = jest.fn().mockResolvedValue({
        data: [],
        error: null,
      });
      const eqBlocked = jest.fn(() => ({ limit }));
      const eqBlocker = jest.fn(() => ({ eq: eqBlocked }));
      const select = jest.fn(() => ({ eq: eqBlocker }));
      (supabase.from as jest.Mock).mockReturnValue({ select });

      const blocked = await checkChatAccessBlocked(USER_A, USER_F);

      expect(blocked).toBe(false);
    });
  });
});
