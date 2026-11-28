import type { Conversation } from "./types";

export const STALE_APPROVAL_ERROR = "Not approved before the page was closed or reloaded. Nothing was run.";

/**
 * Approvals live only in memory. A write-tool card saved while it was still waiting
 * for approval can never run after a reload, so on load it is shown as denied.
 * Returns the same array when nothing changed.
 */
export function settleStaleApprovals(conversations: Conversation[]): Conversation[] {
  let changed = false;
  const settled = conversations.map((conversation) => {
    let conversationChanged = false;
    const messages = conversation.messages.map((message) => {
      if (!message.toolCalls?.some((call) => call.status === "pending_approval")) return message;
      conversationChanged = true;
      return {
        ...message,
        toolCalls: message.toolCalls.map((call) =>
          call.status === "pending_approval"
            ? { ...call, status: "denied" as const, error: STALE_APPROVAL_ERROR, result: { error: STALE_APPROVAL_ERROR } }
            : call,
        ),
      };
    });
    if (!conversationChanged) return conversation;
    changed = true;
    return { ...conversation, messages };
  });
  return changed ? settled : conversations;
}
