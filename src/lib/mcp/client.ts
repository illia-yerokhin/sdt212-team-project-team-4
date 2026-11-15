import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { z } from "zod";
import { defaultToolRegistry } from "../tools";
import type { ToolDefinition } from "../tools/registry";
import {
  getMcpToolRisk,
  isMcpServerAllowed,
  isMcpToolAllowed,
} from "./config";

export interface McpToolDefinition
  extends ToolDefinition<
    Record<string, unknown>,
    Awaited<ReturnType<Client["callTool"]>>
  > {
  source: "mcp";
}

type McpOperation = "tool discovery" | "tool execution";

function parseServerUrl(serverUrl: string | URL): URL {
  let url: URL;
  try {
    url = new URL(serverUrl);
  } catch {
    throw new Error("Invalid MCP server URL.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("MCP server URL must use HTTP or HTTPS.");
  }

  return url;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function withMcpClient<T>(
  serverUrl: URL,
  operation: McpOperation,
  request: (client: Client) => Promise<T>,
): Promise<T> {
  const client = new Client(
    { name: "job-search-assistant-mcp-client", version: "1.0.0" },
    { capabilities: {} },
  );
  const transport = new StreamableHTTPClientTransport(
    new URL(serverUrl.href),
  );

  try {
    await client.connect(transport);
    return await request(client);
  } catch (error) {
    throw new Error(`MCP ${operation} failed: ${errorMessage(error)}`, {
      cause: error,
    });
  } finally {
    await client.close();
  }
}

export async function discoverMcpTools(
  serverId: string,
  serverUrl: string | URL,
): Promise<McpToolDefinition[]> {
  if (!isMcpServerAllowed(serverId)) {
    throw new Error(`MCP server "${serverId}" is not allowlisted.`);
  }

  const url = parseServerUrl(serverUrl);

  return withMcpClient(url, "tool discovery", async (client) => {
    const { tools } = await client.listTools();
    const discoveredNames = new Set<string>();

    for (const tool of tools) {
      if (discoveredNames.has(tool.name)) {
        throw new Error(`MCP server returned duplicate tool name "${tool.name}".`);
      }
      discoveredNames.add(tool.name);
    }

    const allowedTools = tools.filter((tool) =>
      isMcpToolAllowed(serverId, tool.name),
    );

    for (const tool of allowedTools) {
      if (defaultToolRegistry.get(tool.name)) {
        throw new Error(`MCP tool name "${tool.name}" conflicts with a local tool.`);
      }
    }

    return allowedTools.map((tool): McpToolDefinition => {
      const jsonSchema = { ...tool.inputSchema };
      delete jsonSchema.$schema;

      return {
        name: tool.name,
        description: tool.description ?? "",
        // The server validates its full advertised schema; this only checks that arguments are an object.
        parameters: z.record(z.string(), z.unknown()),
        jsonSchema,
        risk: getMcpToolRisk(serverId, tool.name),
        runsOn: "server",
        source: "mcp",
        execute: async (args) =>
          withMcpClient(url, "tool execution", async (executionClient) => {
            const result = await executionClient.callTool({
              name: tool.name,
              arguments: args,
            });

            if ("isError" in result && result.isError) {
              throw new Error(`MCP tool "${tool.name}" reported an error.`);
            }

            return result;
          }),
      };
    });
  });
}
