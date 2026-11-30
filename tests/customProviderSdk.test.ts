import { beforeEach, describe, expect, it, vi } from "vitest";
import { streamText, tool } from "ai";
import { z } from "zod";
const state = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("../src/lib/providerTransport", () => ({ createProviderFetch: () => state.fetch }));
import { getCustomProvider } from "../src/lib/provider";

describe("compatible Chat Completions SDK transport", () => {
  beforeEach(() => vi.clearAllMocks());
  const model = () => getCustomProvider("fake-key", { kind: "custom", baseUrl: "https://api.provider.com/v1", supportsTools: true }).chat("custom-model");
  function sse(chunks: unknown[]) {
    return new Response(chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join("") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
  }
  it("streams a response with the selected model and credential to the configured path", async () => {
    state.fetch.mockResolvedValue(sse([
      { choices: [{ index: 0, delta: { role: "assistant", content: "Hello" }, finish_reason: null }] },
      { choices: [{ index: 0, delta: {}, finish_reason: "stop" }] },
    ]));
    const result = streamText({ model: model(), prompt: "Hi" });
    for await (const _part of result.fullStream) { /* Consume the stream as the route response does. */ }
    expect(await result.text).toBe("Hello");
    const [url, init] = state.fetch.mock.calls[0];
    expect(url).toBe("https://api.provider.com/v1/chat/completions");
    expect(JSON.parse(init.body)).toMatchObject({ model: "custom-model", stream: true });
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer fake-key");
  });
  it("preserves streamed tool calls for providers that explicitly support them", async () => {
    state.fetch.mockResolvedValue(sse([
      { choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: "call-1", type: "function", function: { name: "search", arguments: '{"query":"Docker"}' } }] }, finish_reason: null }] },
      { choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }] },
    ]));
    const result = streamText({ model: model(), prompt: "Search", tools: { search: tool({ parameters: z.object({ query: z.string() }) }) } });
    for await (const _part of result.fullStream) { /* Consume streamed tool-call events. */ }
    expect(await result.toolCalls).toMatchObject([{ toolName: "search", args: { query: "Docker" } }]);
    expect(JSON.parse(state.fetch.mock.calls[0][1].body).tools[0].function.name).toBe("search");
  });
});
