import { NextRequest, NextResponse } from "next/server";
import { streamText, tool, jsonSchema } from "ai";
import { getOpenRouterProvider } from "@/lib/provider";
import { CAREER_ASSISTANT_SYSTEM_PROMPT } from "@/lib/systemPrompt";
import { MAX_HISTORY_MESSAGES, validateMessage } from "@/lib/limits";
import { MAX_BODY_BYTES } from "@/lib/agentLimits";
import { getProviderErrorDiagnostics, mapProviderError } from "@/lib/errors";
import { isModelToolCapable } from "@/lib/settings";
import { discoverMcpTools } from "@/lib/mcp/client";

export async function POST(req: NextRequest) {
  let userKey = "";
  try {
    // 1. Authorization check
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { ok: false, error: "Missing Authorization header. Please provide an OpenRouter API key in Settings." },
        { status: 401 }
      );
    }
    userKey = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!userKey) {
      return NextResponse.json(
        { ok: false, error: "Empty API key provided. Please provide an OpenRouter API key in Settings." },
        { status: 401 }
      );
    }

    // 2. Body size check
    const contentLength = req.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: `Request body exceeds maximum allowed size of ${MAX_BODY_BYTES} bytes.` },
        { status: 413 }
      );
    }

    const rawBody = await req.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: `Request body exceeds maximum allowed size of ${MAX_BODY_BYTES} bytes.` },
        { status: 413 }
      );
    }

    let body: any;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON in request body." },
        { status: 400 }
      );
    }

    const { messages, model = "google/gemma-4-31b-it:free", tools: rawTools } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Messages array cannot be empty." },
        { status: 400 }
      );
    }

    if (messages.length > MAX_HISTORY_MESSAGES) {
      return NextResponse.json(
        { ok: false, error: `History exceeds maximum limit of ${MAX_HISTORY_MESSAGES} messages.` },
        { status: 400 }
      );
    }

    // Validate the last message length
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && typeof lastMsg.content === "string") {
      const val = validateMessage(lastMsg.content);
      if (!val.valid) {
        return NextResponse.json(
          { ok: false, error: val.error },
          { status: 400 }
        );
      }
    }

    // 3. Prepare provider
    const provider = getOpenRouterProvider(userKey);
    const modelInstance = provider(model);

    // 4. Configure local browser tools and allowlisted MCP tools for capable models.
    const toolCapable = isModelToolCapable(model);
    let configuredTools: Record<string, any> | undefined = undefined;

    if (toolCapable) {
      const mcpServerUrl = process.env.MCP_SERVER_URL?.trim();
      if (!mcpServerUrl) {
        throw new Error("MCP_SERVER_URL is required to connect to the allowlisted MCP server.");
      }

      const mcpTools = await discoverMcpTools(
        "job-search-assistant",
        mcpServerUrl,
      );

      for (const mcpTool of mcpTools) {
        if (mcpTool.risk !== "read") {
          throw new Error(
            `MCP tool "${mcpTool.name}" has risk "${mcpTool.risk}" and cannot be executed without an approval flow.`,
          );
        }
      }

      const mcpToolNames = new Set(mcpTools.map((mcpTool) => mcpTool.name));
      if (
        Array.isArray(rawTools) &&
        rawTools.some((browserTool: any) => mcpToolNames.has(browserTool?.name))
      ) {
        throw new Error("Browser tool definitions cannot shadow allowlisted MCP tools.");
      }

      const toolDefinitions: Record<string, any> = {};

      if (Array.isArray(rawTools)) {
        for (const t of rawTools) {
          if (t.name && t.parameters) {
            toolDefinitions[t.name] = tool({
              description: t.description || "",
              parameters: jsonSchema(t.parameters),
            });
          }
        }
      }

      for (const mcpTool of mcpTools) {
        toolDefinitions[mcpTool.name] = tool({
          description: mcpTool.description,
          parameters: jsonSchema<Record<string, unknown>>(
            mcpTool.jsonSchema,
          ),
          execute: async (args) => mcpTool.execute(args),
        });
      }

      if (Object.keys(toolDefinitions).length > 0) {
        configuredTools = toolDefinitions;
      }
    }

    // 5. Call LLM with streaming
    const result = streamText({
      model: modelInstance,
      system: CAREER_ASSISTANT_SYSTEM_PROMPT,
      messages,
      tools: configuredTools,
      maxSteps: 1,
      onError: ({ error }) => {
        const diagnostics = getProviderErrorDiagnostics(error, userKey);
        if (diagnostics) {
          console.error("OpenRouter stream error:", diagnostics);
        }
      },
    });

    return result.toDataStreamResponse({
      getErrorMessage: (err) => {
        const rawMsg = err instanceof Error ? err.message : String(err);
        return userKey ? rawMsg.split(userKey).join("[REDACTED]") : rawMsg;
      },
    });
  } catch (error: any) {
    const mapped = mapProviderError(error, userKey);
    const status = typeof error?.statusCode === "number" ? error.statusCode : 500;
    return NextResponse.json(
      {
        ok: false,
        kind: mapped.kind,
        message: mapped.message,
        isKeyError: mapped.isKeyError,
      },
      { status: status >= 400 && status < 600 ? status : 500 }
    );
  }
}
