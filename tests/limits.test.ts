import { describe, it, expect } from "vitest";
import { validateMessage, trimHistory, MAX_MESSAGE_CHARS, MAX_HISTORY_MESSAGES } from "../src/lib/limits";
import { Message } from "../src/lib/types";

describe("limits", () => {
  it("rejects empty or whitespace-only messages", () => {
    expect(validateMessage("").valid).toBe(false);
    expect(validateMessage("   \n\t ").valid).toBe(false);
    expect(validateMessage("").kind).toBe("empty");
  });

  it("accepts valid messages within limit", () => {
    const res = validateMessage("Hello career assistant!");
    expect(res.valid).toBe(true);
    expect(res.error).toBeUndefined();
  });

  it("rejects messages exceeding MAX_MESSAGE_CHARS", () => {
    const longText = "a".repeat(MAX_MESSAGE_CHARS + 1);
    const res = validateMessage(longText);
    expect(res.valid).toBe(false);
    expect(res.kind).toBe("too_long");
    expect(res.error).toContain(String(MAX_MESSAGE_CHARS));
  });

  it("accepts message exactly at MAX_MESSAGE_CHARS", () => {
    const text = "a".repeat(MAX_MESSAGE_CHARS);
    expect(validateMessage(text).valid).toBe(true);
  });

  it("trimHistory keeps at most MAX_HISTORY_MESSAGES in chronological order", () => {
    const messages: Message[] = Array.from({ length: 30 }, (_, i) => ({
      id: `msg-${i}`,
      role: i % 2 === 0 ? "user" : "assistant",
      content: `Message ${i}`,
      createdAt: i,
    }));

    const trimmed = trimHistory(messages);
    expect(trimmed.length).toBe(MAX_HISTORY_MESSAGES);
    expect(trimmed[0].id).toBe(`msg-${30 - MAX_HISTORY_MESSAGES}`);
    expect(trimmed[trimmed.length - 1].id).toBe("msg-29");
  });

  it("trimHistory returns all messages if under limit", () => {
    const messages: Message[] = [
      { id: "1", role: "user", content: "Hi", createdAt: 1 },
      { id: "2", role: "assistant", content: "Hello", createdAt: 2 },
    ];
    expect(trimHistory(messages).length).toBe(2);
  });
});
