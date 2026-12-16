import type { Message } from "../../types/messaging.types";
import { mergeMessagesChronologically } from "../mergeMessages";

const message = (id: string, createdAt: string, text = id): Message => ({
  id,
  conversation_id: "33333333-3333-4333-8333-333333333333",
  sender_id: "11111111-1111-4111-8111-111111111111",
  recipient_id: "22222222-2222-4222-8222-222222222222",
  text,
  type: "text",
  status: "sent",
  is_deleted: false,
  created_at: createdAt,
  updated_at: createdAt,
});

describe("mergeMessagesChronologically", () => {
  it("handles an empty catch-up", () => {
    const existing = [message("one", "2026-12-01T00:00:00.000Z")];
    expect(mergeMessagesChronologically(existing, [])).toEqual(existing);
  });

  it("updates duplicate IDs instead of adding them twice", () => {
    const original = message("one", "2026-12-01T00:00:00.000Z", "old");
    const updated = { ...original, text: "updated" };
    expect(mergeMessagesChronologically([original], [updated])).toEqual([updated]);
  });

  it("orders realtime and catch-up messages oldest first", () => {
    const first = message("one", "2026-12-01T00:00:00.000Z");
    const second = message("two", "2026-12-01T00:01:00.000Z");
    const third = message("three", "2026-12-01T00:02:00.000Z");
    expect(mergeMessagesChronologically([first, third], [second])).toEqual([
      first,
      second,
      third,
    ]);
  });
});
