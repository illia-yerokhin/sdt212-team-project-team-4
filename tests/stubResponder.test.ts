import { describe, it, expect } from "vitest";
import { stubResponder } from "../src/lib/stubResponder";
import { Message } from "../src/lib/types";

describe("stubResponder", () => {
  it("yields several text events and mentions received history count", async () => {
    const history: Message[] = [
      { id: "1", role: "user", content: "Hello", createdAt: 1 },
      { id: "2", role: "assistant", content: "Hi", createdAt: 2 },
      { id: "3", role: "user", content: "How are you?", createdAt: 3 },
    ];

    const events = [];
    for await (const ev of stubResponder({ history })) {
      events.push(ev);
    }

    expect(events.length).toBeGreaterThan(1);
    const fullText = events.map((e) => (e.type === "text" ? e.text : "")).join("");
    expect(fullText).toContain("Demo reply, no AI connected yet");
    expect(fullText).toContain("3 history messages");
  });

  it("throws an error when message contains /fail", async () => {
    const history: Message[] = [
      { id: "1", role: "user", content: "Please test /fail", createdAt: 1 },
    ];

    const iterator = stubResponder({ history })[Symbol.asyncIterator]();
    await expect(iterator.next()).rejects.toThrow("Demo responder simulated failure");
  });

  it("stops when the abort signal fires", async () => {
    const history: Message[] = [
      { id: "1", role: "user", content: "Hello", createdAt: 1 },
    ];

    const controller = new AbortController();
    const events = [];
    controller.abort(); // already aborted

    for await (const ev of stubResponder({ history, signal: controller.signal })) {
      events.push(ev);
    }

    expect(events.length).toBe(0);
  });
});
