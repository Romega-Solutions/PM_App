import { supabase } from "@/src/config/supabase";
import { realtimeApi } from "../realtime.api";

jest.mock("@/src/config/supabase", () => ({
  supabase: {
    channel: jest.fn(),
    removeChannel: jest.fn().mockResolvedValue(undefined),
  },
}));

const CONVERSATION_ID = "33333333-3333-4333-8333-333333333333";
const USER_ID = "11111111-1111-4111-8111-111111111111";

function createChannel() {
  const channel = {
    on: jest.fn(),
    subscribe: jest.fn(),
  };
  channel.on.mockReturnValue(channel);
  channel.subscribe.mockReturnValue(channel);
  return channel;
}

describe("realtimeApi message connection", () => {
  beforeEach(async () => {
    await realtimeApi.unsubscribeAll();
    jest.clearAllMocks();
  });

  it("forwards subscribed and failure statuses", () => {
    const channel = createChannel();
    (supabase.channel as jest.Mock).mockReturnValue(channel);
    const onStatus = jest.fn();

    realtimeApi.subscribeToMessages(
      CONVERSATION_ID,
      USER_ID,
      jest.fn(),
      onStatus,
    );
    const statusCallback = channel.subscribe.mock.calls[0][0];
    statusCallback("SUBSCRIBED");
    statusCallback("CHANNEL_ERROR");
    statusCallback("TIMED_OUT");
    statusCallback("CLOSED");

    expect(onStatus.mock.calls.map(([status]) => status)).toEqual([
      "SUBSCRIBED",
      "CHANNEL_ERROR",
      "TIMED_OUT",
      "CLOSED",
    ]);
  });

  it("removes the previous channel before replacing a conversation subscription", () => {
    const first = createChannel();
    const second = createChannel();
    (supabase.channel as jest.Mock)
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    realtimeApi.subscribeToMessages(CONVERSATION_ID, USER_ID, jest.fn());
    realtimeApi.subscribeToMessages(CONVERSATION_ID, USER_ID, jest.fn());

    expect(supabase.removeChannel).toHaveBeenCalledTimes(1);
    expect(supabase.removeChannel).toHaveBeenCalledWith(first);
  });
});
