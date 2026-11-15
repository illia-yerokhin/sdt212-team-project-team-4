import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod/v3";
import { fetchJobPosting } from "@/lib/context/fetchJobPosting";
import { wrapUntrusted } from "@/lib/context/untrusted";
import { MAX_SOURCE_CHARS } from "@/lib/context/schema";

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

  // job-context T9. Registered here, but deliberately NOT on the chat allowlist in
  // src/lib/mcp/config.ts: it reaches a third-party site, so the agent may call it only
  // once server-run tools have an approval flow. Users fetch links through
  // /api/context/fetch-link, which uses the same fetchJobPosting implementation.
  server.registerTool(
    "fetch_job_posting",
    {
      description:
        "Fetch one job posting page from an allowlisted job site and return its plain text as untrusted data.",
      annotations: { readOnlyHint: false, openWorldHint: true },
      inputSchema: {
        url: z.string().trim().min(1).max(2048).describe("https link to a job posting on an allowed site"),
      },
    },
    async ({ url }) => {
      const res = await fetchJobPosting(url);
      if (!res.ok) {
        return { isError: true, content: [{ type: "text", text: res.error }] };
      }
      const envelope = wrapUntrusted(
        { id: "fetched", title: res.title, kind: "job_posting", origin: { type: "url", url: res.url, host: res.host } },
        res.text,
        MAX_SOURCE_CHARS,
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ ...envelope, truncated: envelope.truncated || res.truncated }) }],
      };
    },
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