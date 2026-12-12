import type { Message } from "../types/messaging.types";

export function mergeMessagesChronologically(
  current: Message[],
  incoming: Message[],
  limit = 100,
): Message[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);

  return Array.from(byId.values())
    .sort((left, right) => {
      const timeDifference =
        new Date(left.created_at).getTime() - new Date(right.created_at).getTime();
      return timeDifference || left.id.localeCompare(right.id);
    })
    .slice(-limit);
}
