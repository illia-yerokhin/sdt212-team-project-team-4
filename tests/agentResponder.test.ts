import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { agentResponder } from "../src/lib/agentResponder";
import { defaultToolRegistry } from "../src/lib/tools";
import type { ToolDefinition } from "../src/lib/tools/registry";
import { MemoryStorage, vacancy } from "./jobsFixture";
import { VACANCY_STORAGE_KEY } from "../src/lib/jobs/store";
import { careerTask } from "./careerFixture";
import { careerMessageContext } from "../src/lib/skills/context";

const mockState = vi.hoisted(() => ({
  key: "test-openrouter-key",
  localTools: {} as Record<string, any>,
  executionCalls: [] as any[],
  executionOutcome: { success: true, result: { ok: true } } as any,
  responses: [] as any[],
  fetchCalls: [] as any[],
}));

vi.mock("../src/lib/keyStore", () => ({
  getKey: () => mockState.key,
}));

vi.mock("../src/lib/settings", () => ({
  getSettings: () => ({ selectedModel: "test-model" }),
}));

function dataStreamResponse(...chunks: string[]): Response {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
        }
        controller.close();
      },
    }),
  );
}

function openDataStreamResponse() {
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array>;
  let closed = false;
  const response = new Response(
    new ReadableStream<Uint8Array>({
      start(streamController) {
        controller = streamController;
      },
    }),
  );

  return {
    response,
    push(chunk: string) {
      controller.enqueue(encoder.encode(chunk));
    },
    close() {
      closed = true;
      controller.close();
    },
    isClosed() {
      return closed;
    },
  };
}

function toolCallChunk(
  toolCallId: string,
  toolName: string,
  args: Record<string, unknown> = {},
): string {
  return `9:${JSON.stringify({ toolCallId, toolName, args })}\n`;
}

function toolResultChunk(toolCallId: string, result: unknown): string {
  return `a:${JSON.stringify({ toolCallId, result })}\n`;
}

function localTool(name: string, risk: "read" | "write" | "privacy"): ToolDefinition {
  return {
    name,
    description: `Local ${name}`,
    parameters: z.record(z.string(), z.unknown()),
    jsonSchema: { type: "object", properties: {} },
    risk,
    runsOn: "client",
    execute: vi.fn(),
  };
}

function queueResponses(...responses: Response[]): void {
  mockState.responses = responses;
}

function setupLocalTools(...tools: ToolDefinition[]): void {
  mockState.localTools = Object.fromEntries(
    tools.map((tool) => [tool.name, tool]),
  );

  vi.spyOn(defaultToolRegistry, "list").mockImplementation(() =>
    Object.values(mockState.localTools),
  );
  vi.spyOn(defaultToolRegistry, "get").mockImplementation(
    (name) => mockState.localTools[name],
  );
  vi.spyOn(defaultToolRegistry, "execute").mockImplementation(
    async (name, args, context) => {
      mockState.executionCalls.push({ name, args, context });
      return mockState.executionOutcome;
    },
  );
}

async function collectEvents(): Promise<any[]> {
  const events = [];
  for await (const event of agentResponder({
    history: [
      { id: "user-1", role: "user", content: "Initial prompt", createdAt: 1 },
    ],
  })) {
    events.push(event);
  }
  return events;
}

describe("agentResponder", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    mockState.key = "test-openrouter-key";
    mockState.localTools = {};
    mockState.executionCalls = [];
    mockState.executionOutcome = { success: true, result: { ok: true } };
    mockState.responses = [];
    mockState.fetchCalls = [];

    vi.spyOn(defaultToolRegistry, "list").mockReturnValue([]);
    vi.spyOn(defaultToolRegistry, "get").mockReturnValue(undefined);
    vi.spyOn(defaultToolRegistry, "execute").mockImplementation(
      async (name, args, context) => {
        mockState.executionCalls.push({ name, args, context });
        return mockState.executionOutcome;
      },
    );

    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        mockState.fetchCalls.push({
          input: _input,
          body: JSON.parse(String(init?.body)),
        });
        return mockState.responses.shift() ?? dataStreamResponse('0:"done"\n');
      }),
    );
  });

  it("executes a local read tool in the browser and feeds its result once", async () => {
    setupLocalTools(localTool("local_read", "read"));
    mockState.executionOutcome = {
      success: true,
      result: { local: "read-result" },
    };
    queueResponses(
      dataStreamResponse(toolCallChunk("local-1", "local_read", { value: 1 })),
      dataStreamResponse('0:"finished"\n'),
    );

    const events = await collectEvents();

    expect(mockState.executionCalls).toEqual([
      { name: "local_read", args: { value: 1 }, context: { toolCallId: "local-1" } },
    ]);
    expect(events.map((event) => event.type)).toEqual([
      "tool_call",
      "tool_result",
      "text",
    ]);
    const nextRequestMessages = mockState.fetchCalls[1].body.messages;
    expect(
      nextRequestMessages.filter((message: any) =>
        JSON.stringify(message).includes('"local":"read-result"'),
      ),
    ).toHaveLength(1);
  });

  it("retrieves local passages automatically and emits source cards without tool calls", async () => {
    const storage = new MemoryStorage();
    storage.setItem(VACANCY_STORAGE_KEY, JSON.stringify([vacancy()]));
    vi.stubGlobal("window", { localStorage: storage });
    queueResponses(dataStreamResponse('0:"Docker is required."\n'));
    const events = [];
    for await (const event of agentResponder({ history: [{ id: "q", role: "user", content: "Docker requirements", createdAt: 1 }] })) events.push(event);
    expect(events[0]).toMatchObject({ type: "sources", sources: [{ url: vacancy().sourceUrl }] });
    expect(mockState.fetchCalls[0].body.retrieval.fragments[0].text).toContain("Docker");
    expect(mockState.fetchCalls[0].body.messages.every((message: any) => message.role !== "system")).toBe(true);
  });

  it("sends a complete selected career context without unrelated RAG retrieval or older private sessions", async () => {
    const task = careerTask();
    const stamp = careerMessageContext(task);
    queueResponses(dataStreamResponse('0:"A grounded comparison"\n'));
    const events = [];
    for await (const event of agentResponder({
      history: [
        { id: "old", role: "assistant", content: "Previously shared private information", createdAt: 1, career: { ...stamp, revision: "old-profile" } },
        { id: "q", role: "user", content: "Compare my CV", createdAt: 2, career: stamp },
      ], context: { careerTask: task },
    })) events.push(event);
    expect(events[0]).toMatchObject({ type: "sources", sources: [{ url: task.vacancy.sourceUrl }] });
    const body = mockState.fetchCalls[0].body;
    expect(body.careerTask.vacancy.description).toBe(task.vacancy.description);
    expect(body.retrieval).toBeUndefined();
    expect(JSON.stringify(body.messages)).not.toContain("Previously shared private information");
    expect(body.messages).toHaveLength(1);
  });

  it("continues the same interview using previous answers but omits skill messages in general chat", async () => {
    const task = careerTask("interview-preparation"); const stamp = careerMessageContext(task);
    const history = [
      { id: "answer", role: "user" as const, content: "I used PostgreSQL indexes.", createdAt: 1, career: stamp },
      { id: "question", role: "assistant" as const, content: "What tradeoff did you consider?", createdAt: 2, career: stamp },
      { id: "next", role: "user" as const, content: "Write performance versus read performance.", createdAt: 3, career: stamp },
    ];
    for await (const _event of agentResponder({ history, context: { careerTask: task } })) { /* collect requests */ }
    expect(mockState.fetchCalls[0].body.messages).toHaveLength(3);
    for await (const _event of agentResponder({ history: [...history, { id: "general", role: "user", content: "General question", createdAt: 4 }] })) { /* collect requests */ }
    expect(mockState.fetchCalls[1].body.careerTask).toBeUndefined();
    expect(mockState.fetchCalls[1].body.messages).toEqual([{ role: "user", content: "General question" }]);
  });

  it("waits for approval before executing a local write tool", async () => {
    setupLocalTools(localTool("local_write", "write"));
    queueResponses(
      dataStreamResponse(toolCallChunk("write-1", "local_write", { update: true })),
      dataStreamResponse('0:"finished"\n'),
    );

    const iterator = agentResponder({
      history: [
        { id: "user-1", role: "user", content: "Initial prompt", createdAt: 1 },
      ],
    })[Symbol.asyncIterator]();

    expect((await iterator.next()).value).toMatchObject({
      type: "tool_call",
      risk: "write",
    });
    const approval = (await iterator.next()).value;
    expect(approval.type).toBe("tool_approval");
    expect(mockState.executionCalls).toHaveLength(0);

    approval.resolve(true);
    expect((await iterator.next()).value).toMatchObject({
      type: "tool_result",
      result: { ok: true },
    });
    expect(mockState.executionCalls).toHaveLength(1);
    await iterator.return?.(undefined);
  });

  it("also waits for approval before executing a local privacy tool", async () => {
    setupLocalTools(localTool("local_share", "privacy"));
    queueResponses(
      dataStreamResponse(toolCallChunk("share-1", "local_share", {})),
      dataStreamResponse('0:"finished"\n'),
    );
    const iterator = agentResponder({
      history: [{ id: "user-1", role: "user", content: "Use my CV", createdAt: 1 }],
    })[Symbol.asyncIterator]();
    expect((await iterator.next()).value).toMatchObject({ type: "tool_call", risk: "privacy" });
    const approval = (await iterator.next()).value;
    expect(approval.type).toBe("tool_approval");
    approval.resolve(false);
    expect((await iterator.next()).value).toMatchObject({ type: "tool_result", denied: true });
    expect(mockState.executionCalls).toHaveLength(0);
    await iterator.return?.(undefined);
  });

  it("correlates and emits one MCP result without executing it locally", async () => {
    const serverResult = {
      content: [{ type: "text", text: "MCP topics" }],
      isError: false,
    };
    const eventsAfterToolCall = toolCallChunk(
      "mcp-1",
      "list_interview_topics",
      { role: "backend developer" },
    );
    setupLocalTools();
    queueResponses(
      dataStreamResponse(
        eventsAfterToolCall,
        toolResultChunk("other-call", { ignored: true }),
        toolResultChunk("mcp-1", serverResult),
        toolResultChunk("mcp-1", { duplicate: true }),
      ),
      dataStreamResponse('0:"finished"\n'),
    );

    const events = await collectEvents();

    expect(mockState.executionCalls).toHaveLength(0);
    expect(events.filter((event) => event.type === "tool_call")).toHaveLength(1);
    expect(events.filter((event) => event.type === "tool_result")).toEqual([
      {
        type: "tool_result",
        toolCallId: "mcp-1",
        toolName: "list_interview_topics",
        result: serverResult,
        error: undefined,
      },
    ]);

    const nextRequestMessages = mockState.fetchCalls[1].body.messages;
    expect(
      nextRequestMessages.filter((message: any) =>
        JSON.stringify(message).includes('"MCP topics"'),
      ),
    ).toHaveLength(1);
  });

  it("emits a tool_call event before the response stream finishes", async () => {
    setupLocalTools();
    const stream = openDataStreamResponse();
    queueResponses(stream.response);
    stream.push(toolCallChunk("early-call", "list_interview_topics"));

    const iterator = agentResponder({
      history: [
        { id: "user-1", role: "user", content: "Initial prompt", createdAt: 1 },
      ],
    })[Symbol.asyncIterator]();

    await expect(iterator.next()).resolves.toMatchObject({
      value: {
        type: "tool_call",
        toolCallId: "early-call",
        toolName: "list_interview_topics",
      },
      done: false,
    });
    expect(stream.isClosed()).toBe(false);

    stream.close();
    expect((await iterator.next()).value).toMatchObject({
      type: "tool_result",
      toolCallId: "early-call",
      error: expect.stringContaining("No server-side result"),
    });
    await iterator.return?.(undefined);
  });

  it("ignores an MCP result that has no matching pending call", async () => {
    setupLocalTools();
    queueResponses(
      dataStreamResponse(
        toolResultChunk("unknown-call", { shouldNotBeUsed: true }),
        '0:"finished"\n',
      ),
    );

    const events = await collectEvents();

    expect(events.map((event) => event.type)).toEqual(["text"]);
    expect(mockState.executionCalls).toHaveLength(0);
  });

  it("fails a pending non-local tool when the stream ends without its result", async () => {
    setupLocalTools();
    queueResponses(
      dataStreamResponse(toolCallChunk("missing-result", "unregistered_tool")),
      dataStreamResponse('0:"finished"\n'),
    );

    const events = await collectEvents();

    expect(mockState.executionCalls).toHaveLength(0);
    expect(events.find((event) => event.type === "tool_result")).toMatchObject({
      toolCallId: "missing-result",
      toolName: "unregistered_tool",
      error: "No server-side result was received for tool \"unregistered_tool\".",
    });
    const nextRequestMessages = mockState.fetchCalls[1].body.messages;
    expect(
      nextRequestMessages.filter((message: any) =>
        JSON.stringify(message).includes("No server-side result was received"),
      ),
    ).toHaveLength(1);
  });

  it("does not allow a server result to replace a registered local tool result", async () => {
    setupLocalTools(localTool("local_read", "read"));
    mockState.executionOutcome = {
      success: true,
      result: { source: "local" },
    };
    queueResponses(
      dataStreamResponse(
        toolCallChunk("local-1", "local_read"),
        toolResultChunk("local-1", { source: "server" }),
      ),
      dataStreamResponse('0:"finished"\n'),
    );

    const events = await collectEvents();

    expect(mockState.executionCalls).toHaveLength(1);
    expect(events.find((event) => event.type === "tool_result").result).toEqual({
      source: "local",
    });
  });

  it("parses tool calls and results split across stream reads", async () => {
    setupLocalTools();
    const callChunk = toolCallChunk("split-1", "list_interview_topics");
    const resultChunk = toolResultChunk("split-1", { answer: "split result" });
    queueResponses(
      dataStreamResponse(
        callChunk.slice(0, 7),
        callChunk.slice(7) + resultChunk.slice(0, 13),
        resultChunk.slice(13),
      ),
      dataStreamResponse('0:"finished"\n'),
    );

    const events = await collectEvents();

    expect(events.find((event) => event.type === "tool_result")).toMatchObject({
      toolCallId: "split-1",
      result: { answer: "split result" },
    });
  });

  it("preserves text streaming and error chunk handling", async () => {
    setupLocalTools();
    queueResponses(
      dataStreamResponse('0:"hello"\n', '0:" world"\n'),
    );

    const textEvents = await collectEvents();
    expect(
      textEvents
        .filter((event) => event.type === "text")
        .map((event) => event.text)
        .join(""),
    ).toBe("hello world");

    queueResponses(dataStreamResponse(`3:${JSON.stringify("provider broke")}\n`));
    await expect(collectEvents()).rejects.toThrow("provider broke");
  });

  it("fails pending server calls when execution ends with a stream error", async () => {
    setupLocalTools();
    queueResponses(
      dataStreamResponse(
        toolCallChunk("mcp-error", "list_interview_topics"),
        `3:${JSON.stringify("MCP execution failed")}\n`,
      ),
    );

    const iterator = agentResponder({
      history: [
        { id: "user-1", role: "user", content: "Initial prompt", createdAt: 1 },
      ],
    })[Symbol.asyncIterator]();

    expect((await iterator.next()).value).toMatchObject({
      type: "tool_call",
      toolCallId: "mcp-error",
    });
    expect((await iterator.next()).value).toMatchObject({
      type: "tool_result",
      toolCallId: "mcp-error",
      error: "MCP execution failed",
    });
    await expect(iterator.next()).rejects.toThrow("MCP execution failed");
    expect(mockState.executionCalls).toHaveLength(0);
  });

  it("keeps local calls visible and fails them if the stream errors", async () => {
    setupLocalTools(localTool("local_read", "read"));
    queueResponses(
      dataStreamResponse(
        toolCallChunk("local-error", "local_read", { value: "input" }),
        `3:${JSON.stringify("provider broke after tool call")}\n`,
      ),
    );

    const iterator = agentResponder({
      history: [
        { id: "user-1", role: "user", content: "Initial prompt", createdAt: 1 },
      ],
    })[Symbol.asyncIterator]();

    expect((await iterator.next()).value).toMatchObject({
      type: "tool_call",
      toolCallId: "local-error",
      toolName: "local_read",
    });
    expect((await iterator.next()).value).toMatchObject({
      type: "tool_result",
      toolCallId: "local-error",
      error: "provider broke after tool call",
    });
    await expect(iterator.next()).rejects.toThrow(
      "provider broke after tool call",
    );
    expect(mockState.executionCalls).toHaveLength(0);
  });

  it("keeps the browser-side tool loop capped at five steps", async () => {
    setupLocalTools();
    queueResponses(
      ...Array.from({ length: 5 }, (_, index) =>
        dataStreamResponse(
          toolCallChunk(`unknown-${index}`, `unregistered_${index}`),
        ),
      ),
    );

    const events = await collectEvents();

    expect(mockState.fetchCalls).toHaveLength(5);
    expect(
      events.filter((event) => event.type === "tool_result"),
    ).toHaveLength(5);
    expect(mockState.executionCalls).toHaveLength(0);
  });

  it("counts each reply once, however many tool steps it takes, and refuses the 16th without calling the server", async () => {
    for (let i = 0; i < 14; i++) {
      await collectEvents();
    }
    expect(mockState.fetchCalls).toHaveLength(14);

    // The 15th reply needs two requests (a tool step, then the answer); it is not cut off.
    setupLocalTools(localTool("local_read", "read"));
    queueResponses(
      dataStreamResponse(toolCallChunk("local-1", "local_read")),
      dataStreamResponse('0:"finished"\n'),
    );
    const events = await collectEvents();
    expect(events.at(-1)).toMatchObject({ type: "text", text: "finished" });
    expect(mockState.fetchCalls).toHaveLength(16);

    const refused = collectEvents();
    await expect(refused).rejects.toMatchObject({ name: "ClientRateLimitError" });
    await expect(refused).rejects.toThrow("Rate limit reached");
    expect(mockState.fetchCalls).toHaveLength(16);
  });

  it("scrubs key-like strings from server (MCP) tool results too", async () => {
    const leaked = "sk-or-v1-abcdef1234567890abcdef";
    queueResponses(
      dataStreamResponse(
        toolCallChunk("server-1", "list_interview_topics", { role: "qa" }),
        toolResultChunk("server-1", { topics: [`Never share ${leaked}`] }),
      ),
      dataStreamResponse('0:"finished"\n'),
    );

    const events = await collectEvents();

    const resultEvent = events.find((event) => event.type === "tool_result");
    expect(JSON.stringify(resultEvent.result)).not.toContain(leaked);
    expect(JSON.stringify(mockState.fetchCalls[1].body.messages)).not.toContain(leaked);
  });

  it("scrubs key-like strings from tool results before showing them or sending them back", async () => {
    const leaked = "sk-or-v1-abcdef1234567890abcdef";
    setupLocalTools(localTool("local_read", "read"));
    mockState.executionOutcome = {
      success: true,
      result: { note: `copied from a posting: ${leaked}`, nested: [mockState.key] },
    };
    queueResponses(
      dataStreamResponse(toolCallChunk("local-1", "local_read")),
      dataStreamResponse('0:"finished"\n'),
    );

    const events = await collectEvents();

    const resultEvent = events.find((event) => event.type === "tool_result");
    expect(JSON.stringify(resultEvent.result)).not.toContain(leaked);
    expect(JSON.stringify(resultEvent.result)).not.toContain(mockState.key);
    expect(JSON.stringify(resultEvent.result)).toContain("[REDACTED]");
    expect(JSON.stringify(mockState.fetchCalls[1].body.messages)).not.toContain(leaked);
  });
});
