import { Responder, ResponderEvent, ResponderParams } from "./responder";
import { getKey } from "./keyStore";
import { getSettings } from "./settings";
import { defaultToolRegistry } from "./tools";
import { mapProviderError } from "./errors";
import { MAX_TOOL_STEPS } from "./agentLimits";
import { redactFreeText, restoreFreeText, inspectAndFrameInput, scrubSensitiveOutput } from "./guardrails";
import { profileStore } from "./cv/profileStore";

interface StreamToolCall {
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
}

type LocalTool = NonNullable<ReturnType<typeof defaultToolRegistry.get>>;

interface PendingToolCall {
  call: StreamToolCall;
  localTool?: LocalTool;
  serverResultReceived: boolean;
  serverResult?: unknown;
  approvalPromise?: Promise<boolean>;
  resolveApproval?: (approved: boolean) => void;
}

type DataStreamChunk =
  | { type: "text"; text: string }
  | { type: "tool_call"; call: StreamToolCall }
  | { type: "tool_result"; toolCallId: string; result: unknown }
  | { type: "error"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseDataStreamChunk(line: string): DataStreamChunk | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;

  const colonIndex = trimmed.indexOf(":");
  if (colonIndex === -1) return undefined;

  const prefix = trimmed.slice(0, colonIndex);
  const payload = trimmed.slice(colonIndex + 1);
  let value: unknown;

  try {
    value = JSON.parse(payload);
  } catch {
    if (prefix === "3") {
      return { type: "error", message: payload };
    }
    return undefined;
  }

  if (prefix === "0" && typeof value === "string") {
    return { type: "text", text: value };
  }

  if (
    prefix === "9" &&
    isRecord(value) &&
    typeof value.toolCallId === "string" &&
    typeof value.toolName === "string" &&
    isRecord(value.args)
  ) {
    return {
      type: "tool_call",
      call: {
        toolCallId: value.toolCallId,
        toolName: value.toolName,
        args: value.args,
      },
    };
  }

  if (
    prefix === "a" &&
    isRecord(value) &&
    typeof value.toolCallId === "string" &&
    Object.prototype.hasOwnProperty.call(value, "result")
  ) {
    return {
      type: "tool_result",
      toolCallId: value.toolCallId,
      result: value.result,
    };
  }

  if (prefix === "3") {
    return {
      type: "error",
      message: typeof value === "string" ? value : JSON.stringify(value),
    };
  }

  return undefined;
}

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

  const clientTools = defaultToolRegistry.list().map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.jsonSchema,
  }));

  const storedProfile = profileStore.load().profile;
  const combinedMapping: Record<string, string> = {};

  let currentMessages = history.map((m) => {
    if (m.role === "user") {
      const { redactedText, mapping } = redactFreeText(m.content, storedProfile);
      Object.assign(combinedMapping, mapping);
      const { sanitizedText } = inspectAndFrameInput(redactedText);
      return { role: m.role, content: sanitizedText };
    }
    return { role: m.role, content: m.content };
  });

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
    let accumulatedText = "";
    let streamError: Error | undefined;
    const calls: PendingToolCall[] = [];
    const callsById = new Map<string, PendingToolCall>();

    const acceptLine = (line: string): ResponderEvent[] => {
      if (streamError) return [];

      const chunk = parseDataStreamChunk(line);
      if (!chunk) return [];

      if (chunk.type === "text") {
        const safeText = restoreFreeText(scrubSensitiveOutput(chunk.text, key), combinedMapping);
        accumulatedText += safeText;
        return [{ type: "text", text: safeText }];
      }

      if (chunk.type === "tool_call") {
        if (callsById.has(chunk.call.toolCallId)) {
          return [];
        }

        const localTool = defaultToolRegistry.get(chunk.call.toolName);
        const pending: PendingToolCall = {
          call: chunk.call,
          localTool,
          serverResultReceived: false,
        };

        if (localTool?.risk === "write") {
          pending.approvalPromise = new Promise<boolean>((resolve) => {
            pending.resolveApproval = resolve;
          });
        }

        calls.push(pending);
        callsById.set(chunk.call.toolCallId, pending);

        const events: ResponderEvent[] = [
          {
            type: "tool_call",
            toolCallId: chunk.call.toolCallId,
            toolName: chunk.call.toolName,
            args: chunk.call.args,
            risk: localTool ? localTool.risk : "read",
          },
        ];

        if (localTool?.risk === "write" && pending.resolveApproval) {
          events.push({
            type: "tool_approval",
            toolCallId: chunk.call.toolCallId,
            toolName: localTool.name,
            args: chunk.call.args,
            resolve: pending.resolveApproval,
          });
        }

        return events;
      }

      if (chunk.type === "tool_result") {
        const pending = callsById.get(chunk.toolCallId);
        if (
          !pending ||
          pending.localTool ||
          pending.serverResultReceived
        ) {
          return [];
        }

        pending.serverResult = chunk.result;
        pending.serverResultReceived = true;
      }

      if (chunk.type === "error") {
        const mapped = mapProviderError(new Error(chunk.message), key);
        streamError = new Error(mapped.message);
      }

      return [];
    };

    try {
      streamRead: while (true) {
        if (signal?.aborted) break;
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          for (const event of acceptLine(line)) {
            yield event;
          }
          if (streamError) break streamRead;
        }
      }

      if (!signal?.aborted && !streamError) {
        buffer += decoder.decode();
        if (buffer) {
          for (const event of acceptLine(buffer)) {
            yield event;
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    if (signal?.aborted) break;

    if (streamError) {
      for (const pending of calls) {
        if (pending.localTool?.risk === "write") {
          pending.resolveApproval?.(false);
        }

        const serverResultAvailable =
          !pending.localTool && pending.serverResultReceived;
        const toolError = serverResultAvailable
          ? undefined
          : streamError.message;
        yield {
          type: "tool_result",
          toolCallId: pending.call.toolCallId,
          toolName: pending.call.toolName,
          result: serverResultAvailable
            ? pending.serverResult
            : { error: toolError },
          error: toolError,
        };
      }

      throw streamError;
    }

    if (calls.length === 0) {
      break;
    }

    const resultMessages: Array<{ role: "system"; content: string }> = [];
    const assistantContent =
      accumulatedText ||
      (calls.length === 1
        ? `[Tool Call: ${calls[0].call.toolName}]`
        : calls.map(({ call }) => `[Tool Call: ${call.toolName}]`).join("\n"));

    for (const pending of calls) {
      const { call, localTool } = pending;

      let toolResult: unknown;
      let toolError: string | undefined;

      if (!localTool) {
        if (pending.serverResultReceived) {
          toolResult = pending.serverResult;
        } else {
          toolError = `No server-side result was received for tool "${call.toolName}".`;
          toolResult = { error: toolError };
        }
      } else if (localTool.risk === "read") {
        const execution = await defaultToolRegistry.execute(
          localTool.name,
          call.args,
          context,
        );
        toolResult = execution.success
          ? execution.result
          : { error: execution.error };
        toolError = execution.error;
      } else {
        if (!pending.approvalPromise) {
          throw new Error(`Missing approval state for tool "${localTool.name}".`);
        }
        const approved = await pending.approvalPromise;

        if (approved) {
          const execution = await defaultToolRegistry.execute(
            localTool.name,
            call.args,
            context,
          );
          toolResult = execution.success
            ? execution.result
            : { error: execution.error };
        } else {
          toolResult = { error: "Action denied by the user." };
        }
      }

      yield {
        type: "tool_result",
        toolCallId: call.toolCallId,
        toolName: call.toolName,
        result: toolResult,
        error: toolError,
      };

      resultMessages.push({
        role: "system",
        content: `Tool Result for ${call.toolName}: ${JSON.stringify(toolResult)}`,
      });
    }

    currentMessages = [
      ...currentMessages,
      { role: "assistant", content: assistantContent },
      ...resultMessages,
    ];
  }
};
