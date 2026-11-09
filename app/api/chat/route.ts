import { NextRequest, NextResponse } from "next/server";
import { streamText, tool, jsonSchema } from "ai";
import { getOpenRouterProvider } from "@/lib/provider";
import { CAREER_ASSISTANT_SYSTEM_PROMPT } from "@/lib/systemPrompt";
import { MAX_HISTORY_MESSAGES, validateMessage } from "@/lib/limits";
import { MAX_BODY_BYTES, MAX_TOOL_STEPS } from "@/lib/agentLimits";
import { mapProviderError } from "@/lib/errors";
import { isModelToolCapable } from "@/lib/settings";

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

    // 4. Configure tools only if model is marked tool-capable AND tools were sent
    const toolCapable = isModelToolCapable(model);
    let configuredTools: Record<string, any> | undefined = undefined;

    if (toolCapable && Array.isArray(rawTools) && rawTools.length > 0) {
      configuredTools = {};
      for (const t of rawTools) {
        if (t.name && t.parameters) {
          configuredTools[t.name] = tool({
            description: t.description || "",
            parameters: jsonSchema(t.parameters),
          });
        }
      }
    }

    // 5. Call LLM with streaming
    const result = streamText({
      model: modelInstance,
      system: CAREER_ASSISTANT_SYSTEM_PROMPT,
      messages,
      tools: configuredTools,
      maxSteps: MAX_TOOL_STEPS,
      onError: ({ error }) => {
        // Log technical error details on server without exposing the key
        const errMsg = error instanceof Error ? error.message : String(error);
        const scrubbed = userKey ? errMsg.split(userKey).join("[REDACTED]") : errMsg;
        console.error("OpenRouter stream error:", scrubbed);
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
