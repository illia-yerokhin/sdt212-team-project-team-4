import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod/v3";

export const runtime = "nodejs";

const interviewTopics = [
  "Role fundamentals and core concepts",
  "Data structures and algorithms",
  "HTTP and REST APIs",
  "Databases and SQL",
  "Authentication and authorization",
  "System design",
  "Testing and debugging",
];

async function handleMcpRequest(request: Request): Promise<Response> {
  const server = new McpServer(
    { name: "job-search-assistant", version: "1.0.0" },
    { capabilities: { tools: {} } },
  );

  server.registerTool(
    "list_interview_topics",
    {
      description: "List fixed interview preparation topics for a job role.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        role: z.string().trim().min(1).max(100).describe("Job role"),
      },
    },
    async ({ role }) => ({
      content: [
        {
          type: "text",
          text: `Interview preparation topics for ${role}:\n${interviewTopics
            .map((topic) => `- ${topic}`)
            .join("\n")}`,
        },
      ],
    }),
  );

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  await server.connect(transport);
  return transport.handleRequest(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleMcpRequest(request);
}