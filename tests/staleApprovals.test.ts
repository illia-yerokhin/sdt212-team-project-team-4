import { describe, expect, it } from "vitest";
import { settleStaleApprovals, STALE_APPROVAL_ERROR } from "../src/lib/staleApprovals";
import type { Conversation } from "../src/lib/types";

function conversation(status: "pending_approval" | "completed"): Conversation {
  return {
    id: `c-${status}`,
    title: "Chat",
    createdAt: 1,
    updatedAt: 1,
    messages: [
      { id: "u1", role: "user", content: "Rename this chat", createdAt: 1 },
      {
        id: "a1",
        role: "assistant",
        content: "",
        createdAt: 2,
        toolCalls: [
          { toolCallId: "t1", toolName: "rename_conversation", args: { title: "New" }, risk: "write", status },
        ],
      },
    ],
  } as Conversation;
}

describe("stale approvals after reload", () => {
  it("shows a write call still waiting for approval as denied, with nothing run", () => {
    const [settled] = settleStaleApprovals([conversation("pending_approval")]);
    const call = settled.messages[1].toolCalls![0];
    expect(call.status).toBe("denied");
    expect(call.error).toBe(STALE_APPROVAL_ERROR);
  });

  it("leaves finished calls and unchanged conversations as they are", () => {
    const input = [conversation("completed")];
    expect(settleStaleApprovals(input)).toBe(input);
  });
});
