import { describe, it, expect } from "vitest";
import { finalizeProcess, isPinnedToolCall, moveTextToProcess, stepLabel } from "../src/lib/agentProcess";
import type { Message, ToolCallRecord } from "../src/lib/types";

const tc = (over: Partial<ToolCallRecord> = {}): ToolCallRecord => ({
  toolCallId: "t1",
  toolName: "list_context_sources",
  args: {},
  risk: "read",
  status: "completed",
  ...over,
});

const msg = (over: Partial<Message> = {}): Message => ({ id: "m", role: "assistant", content: "", createdAt: 0, toolCalls: [], ...over });

describe("agent work log", () => {
  it("moves text written before a tool call into a note placed before that call", () => {
    const m = moveTextToProcess(msg({ content: "Let me check your materials.", toolCalls: [tc()] }));
    expect(m.content).toBe("");
    expect(m.processNotes).toEqual([{ beforeTool: 1, text: "Let me check your materials." }]);
    expect(moveTextToProcess(msg({ content: "  " })).processNotes).toBeUndefined();
  });

  it("keeps the final answer, or promotes the last note when no text followed the tools", () => {
    const withAnswer = msg({ content: "Final", processNotes: [{ beforeTool: 0, text: "step" }] });
    expect(finalizeProcess(withAnswer)).toBe(withAnswer);
    const noAnswer = finalizeProcess(msg({ processNotes: [{ beforeTool: 0, text: "a" }, { beforeTool: 1, text: "Here is your quiz" }] }));
    expect(noAnswer.content).toBe("Here is your quiz");
    expect(noAnswer.processNotes).toEqual([{ beforeTool: 0, text: "a" }]);
  });

  it("pins the quiz form and write actions outside the collapsed log", () => {
    expect(isPinnedToolCall(tc({ toolName: "create_quiz" }))).toBe(true);
    expect(isPinnedToolCall(tc({ toolName: "rename_conversation", risk: "write" }))).toBe(true);
    expect(isPinnedToolCall(tc())).toBe(false);
  });

  it("labels steps by tool and status", () => {
    expect(stepLabel(tc({ status: "executing" }))).toBe("Checking saved materials…");
    expect(stepLabel(tc({ toolName: "get_context_source", result: { source: { title: "Backend posting" } } }))).toBe("Read “Backend posting”");
    expect(stepLabel(tc({ toolName: "get_context_source", args: { id: "profile" }, status: "failed" }))).toBe("Reading your CV failed");
    expect(stepLabel(tc({ toolName: "mystery_tool" }))).toBe("Ran mystery_tool");
  });
});
