import { Responder, ResponderEvent, ResponderParams } from "./responder";
import { getKey } from "./keyStore";
import { getSettings } from "./settings";
import { defaultToolRegistry } from "./tools";
import { mapProviderError } from "./errors";
import { MAX_TOOL_STEPS } from "./agentLimits";

export const agentResponder: Responder = async function* ({
  history,
  signal,
  context,
}: ResponderParams): AsyncIterable<ResponderEvent> {
  const key = getKey();
  if (!key) {
    const mapped = mapProviderError(401);
    throw new Error(mapped.message);
  }

  const settings = getSettings();
  const model = settings.selectedModel;

  // Tool definitions for server
  const clientTools = defaultToolRegistry.list().map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.jsonSchema,
  }));

  // Build message list formatted for the API
  let currentMessages = history.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let stepCount = 0;

  while (stepCount < MAX_TOOL_STEPS) {
    stepCount++;
    if (signal?.aborted) break;

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        messages: currentMessages,
        model,
        tools: clientTools,
      }),
      signal,
    });

    if (!res.ok) {
      let errKind = res.status;
      let detailedMsg = "";
      try {
        const errorJson = await res.json();
        detailedMsg = errorJson.message || errorJson.error || "";
      } catch {
        // ignore JSON parse error
      }
      const mapped = mapProviderError(detailedMsg ? new Error(detailedMsg) : errKind, key);
      throw new Error(mapped.message);
    }

    if (!res.body) {
      throw new Error("No response body received from server.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let stepToolCall: { toolCallId: string; toolName: string; args: any } | null = null;
    let accumulatedText = "";

    try {
      while (true) {
        if (signal?.aborted) break;
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          // AI SDK Data Stream protocol:
          // 0:"text"
          // 9:{"toolCallId":"...","toolName":"...","args":{...}}
          // 3:"error"
          const colonIdx = trimmed.indexOf(":");
          if (colonIdx === -1) continue;

          const prefix = trimmed.slice(0, colonIdx);
          const payload = trimmed.slice(colonIdx + 1);

          if (prefix === "0") {
            try {
              const textChunk = JSON.parse(payload);
              accumulatedText += textChunk;
              yield { type: "text", text: textChunk };
            } catch {
              // ignore parse errors
            }
          } else if (prefix === "9") {
            try {
              const tc = JSON.parse(payload);
              stepToolCall = tc;
            } catch {
              // ignore parse errors
            }
          } else if (prefix === "3") {
            try {
              const rawErr = JSON.parse(payload);
              const mapped = mapProviderError(new Error(rawErr), key);
              throw new Error(mapped.message);
            } catch (e: any) {
              const mapped = mapProviderError(e, key);
              throw new Error(mapped.message);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    if (signal?.aborted) break;

    // If no tool call was made, the agent finished its response
    if (!stepToolCall) {
      break;
    }

    // A tool was called! Handle execution and approval
    const tool = defaultToolRegistry.get(stepToolCall.toolName);
    const risk = tool ? tool.risk : "read";

    yield {
      type: "tool_call",
      toolCallId: stepToolCall.toolCallId,
      toolName: stepToolCall.toolName,
      args: stepToolCall.args,
      risk,
    };

    let toolResult: any;

    if (!tool) {
      toolResult = { error: `Tool "${stepToolCall.toolName}" is not registered.` };
      yield {
        type: "tool_result",
        toolCallId: stepToolCall.toolCallId,
        toolName: stepToolCall.toolName,
        result: toolResult,
        error: toolResult.error,
      };
    } else if (tool.risk === "read") {
      // Execute read tool immediately
      const exec = await defaultToolRegistry.execute(tool.name, stepToolCall.args, context);
      toolResult = exec.success ? exec.result : { error: exec.error };
      yield {
        type: "tool_result",
        toolCallId: stepToolCall.toolCallId,
        toolName: tool.name,
        result: toolResult,
        error: exec.error,
      };
    } else {
      // Write tool: requires user approval
      let resolveApproval!: (approved: boolean) => void;
      const approvalPromise = new Promise<boolean>((resolve) => {
        resolveApproval = resolve;
      });

      yield {
        type: "tool_approval",
        toolCallId: stepToolCall.toolCallId,
        toolName: tool.name,
        args: stepToolCall.args,
        resolve: resolveApproval,
      };

      const approved = await approvalPromise;

      if (approved) {
        const exec = await defaultToolRegistry.execute(tool.name, stepToolCall.args, context);
        toolResult = exec.success ? exec.result : { error: exec.error };
      } else {
        toolResult = { error: "Action denied by the user." };
      }

      yield {
        type: "tool_result",
        toolCallId: stepToolCall.toolCallId,
        toolName: tool.name,
        result: toolResult,
      };
    }

    // Add tool call and tool result to currentMessages to allow the model to continue
    currentMessages = [
      ...currentMessages,
      {
        role: "assistant",
        content: accumulatedText || `[Tool Call: ${stepToolCall.toolName}]`,
      },
      {
        role: "system",
        content: `Tool Result for ${stepToolCall.toolName}: ${JSON.stringify(toolResult)}`,
      },
    ];
  }
};
