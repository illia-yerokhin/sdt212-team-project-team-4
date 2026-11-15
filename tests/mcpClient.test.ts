import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { defaultToolRegistry } from "../src/lib/tools";
import { discoverMcpTools } from "../src/lib/mcp/client";
import type { ToolDefinition } from "../src/lib/tools/registry";

const mockState = vi.hoisted(() => ({
  clients: [] as any[],
  transports: [] as any[],
  discoveredTools: [] as any[],
  callArguments: [] as any[],
  connectError: null as Error | null,
  discoveryError: null as Error | null,
  executionError: null as Error | null,
  callResult: null as any,
}));

vi.mock("@modelcontextprotocol/sdk/client/index.js", () => ({
  Client: class {
    transport: any;
    connect = vi.fn(async (transport: any) => {
      this.transport = transport;
      if (mockState.connectError) {
        throw mockState.connectError;
      }
    });
    listTools = vi.fn(async () => {
      if (mockState.discoveryError) {
        throw mockState.discoveryError;
      }
      return { tools: mockState.discoveredTools };
    });
    callTool = vi.fn(async (params: any) => {
      mockState.callArguments.push(params);
      if (mockState.executionError) {
        throw mockState.executionError;
      }
      return mockState.callResult;
    });
    close = vi.fn(async () => {
      await this.transport?.close();
    });

    constructor() {
      mockState.clients.push(this);
    }
  },
}));

vi.mock("@modelcontextprotocol/sdk/client/streamableHttp.js", () => ({
  StreamableHTTPClientTransport: class {
    close = vi.fn(async () => {});

    constructor(public url: URL) {
      mockState.transports.push(this);
    }
  },
}));

const SERVER_ID = "job-search-assistant";
const SERVER_URL = "https://example.test/mcp";
const TOOL_NAME = "list_interview_topics";
const inputSchema = {
  type: "object",
  properties: { role: { type: "string" } },
  required: ["role"],
};

function makeTool(name = TOOL_NAME, description = "List interview topics") {
  return {
    name,
    description,
    inputSchema,
    annotations: { readOnlyHint: false },
  };
}

function expectConnectionsClosed(): void {
  expect(mockState.clients.length).toBeGreaterThan(0);
  expect(mockState.clients.every((client) => client.close.mock.calls.length === 1)).toBe(true);
  expect(mockState.transports.every((transport) => transport.close.mock.calls.length === 1)).toBe(true);
}

describe("discoverMcpTools", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockState.clients = [];
    mockState.transports = [];
    mockState.discoveredTools = [makeTool()];
    mockState.callArguments = [];
    mockState.connectError = null;
    mockState.discoveryError = null;
    mockState.executionError = null;
    mockState.callResult = {
      content: [{ type: "text", text: "Interview topics" }],
      isError: false,
    };
  });

  it("discovers allowed tools and maps their registry metadata", async () => {
    const [tool] = await discoverMcpTools(SERVER_ID, SERVER_URL);

    expect(tool).toMatchObject({
      name: TOOL_NAME,
      description: "List interview topics",
      jsonSchema: inputSchema,
      runsOn: "server",
      risk: "read",
      source: "mcp",
    });
    expect(mockState.clients[0].listTools).toHaveBeenCalledOnce();
    expectConnectionsClosed();
  });

  it("removes root schema metadata without mutating or changing the discovered schema", async () => {
    const discoveredSchema = {
      type: "object",
      properties: {
        role: {
          type: "string",
          minLength: 1,
          maxLength: 100,
          description: "Job role",
        },
      },
      required: ["role"],
      additionalProperties: false,
      $schema: "http://json-schema.org/draft-07/schema#",
    };
    mockState.discoveredTools = [
      { ...makeTool(), inputSchema: discoveredSchema },
    ];

    const [tool] = await discoverMcpTools(SERVER_ID, SERVER_URL);

    expect(tool.jsonSchema).toEqual({
      type: "object",
      properties: {
        role: {
          type: "string",
          minLength: 1,
          maxLength: 100,
          description: "Job role",
        },
      },
      required: ["role"],
      additionalProperties: false,
    });
    expect(discoveredSchema).toEqual({
      type: "object",
      properties: {
        role: {
          type: "string",
          minLength: 1,
          maxLength: 100,
          description: "Job role",
        },
      },
      required: ["role"],
      additionalProperties: false,
      $schema: "http://json-schema.org/draft-07/schema#",
    });
    expectConnectionsClosed();
  });

  it("rejects a server that is not allowlisted", async () => {
    await expect(discoverMcpTools("unknown-server", SERVER_URL)).rejects.toThrow(
      "not allowlisted",
    );
    expect(mockState.clients).toHaveLength(0);
  });

  it("rejects server URLs that do not use HTTP or HTTPS", async () => {
    await expect(discoverMcpTools(SERVER_ID, "ftp://example.test/mcp")).rejects.toThrow(
      "must use HTTP or HTTPS",
    );
    expect(mockState.clients).toHaveLength(0);
  });

  it("excludes tools that are not allowlisted", async () => {
    mockState.discoveredTools = [makeTool("unapproved_tool")];

    await expect(discoverMcpTools(SERVER_ID, SERVER_URL)).resolves.toEqual([]);
    expectConnectionsClosed();
  });

  it("rejects a discovered tool that collides with a local tool", async () => {
    const localTool: ToolDefinition = {
      name: TOOL_NAME,
      description: "Local tool",
      parameters: z.object({}),
      jsonSchema: {},
      risk: "read",
      runsOn: "client",
      execute: () => null,
    };
    vi.spyOn(defaultToolRegistry, "get").mockReturnValue(localTool);

    await expect(discoverMcpTools(SERVER_ID, SERVER_URL)).rejects.toThrow(
      "conflicts with a local tool",
    );
    expectConnectionsClosed();
  });

  it("rejects duplicate names in the discovered tool list", async () => {
    mockState.discoveredTools = [makeTool(), makeTool()];

    await expect(discoverMcpTools(SERVER_ID, SERVER_URL)).rejects.toThrow(
      "duplicate tool name",
    );
    expectConnectionsClosed();
  });

  it("executes an adapted tool using only its arguments", async () => {
    const [tool] = await discoverMcpTools(SERVER_ID, SERVER_URL);
    const args = { role: "backend developer" };
    const context = { conversationId: "not-forwarded", message: "not-forwarded" };

    await expect(tool.execute(args, context)).resolves.toEqual(mockState.callResult);
    expect(mockState.callArguments).toEqual([
      { name: TOOL_NAME, arguments: args },
    ]);
    expectConnectionsClosed();
  });

  it("treats an MCP result with isError as a failed execution", async () => {
    mockState.callResult = {
      content: [{ type: "text", text: "Sensitive server error detail" }],
      isError: true,
    };
    const [tool] = await discoverMcpTools(SERVER_ID, SERVER_URL);

    await expect(tool.execute({ role: "backend developer" })).rejects.toThrow(
      "reported an error",
    );
    expectConnectionsClosed();
  });

  it("reports connection errors and closes the connection", async () => {
    mockState.connectError = new Error("connection refused");

    await expect(discoverMcpTools(SERVER_ID, SERVER_URL)).rejects.toThrow(
      "MCP tool discovery failed: connection refused",
    );
    expectConnectionsClosed();
  });

  it("reports discovery errors and closes the connection", async () => {
    mockState.discoveryError = new Error("listTools unavailable");

    await expect(discoverMcpTools(SERVER_ID, SERVER_URL)).rejects.toThrow(
      "MCP tool discovery failed: listTools unavailable",
    );
    expectConnectionsClosed();
  });

  it("reports execution errors and closes the connection", async () => {
    const [tool] = await discoverMcpTools(SERVER_ID, SERVER_URL);
    mockState.executionError = new Error("callTool unavailable");

    await expect(tool.execute({ role: "backend developer" })).rejects.toThrow(
      "MCP tool execution failed: callTool unavailable",
    );
    expectConnectionsClosed();
  });
});
