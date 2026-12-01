import { Responder, ResponderEvent, ResponderParams } from "./responder";
import { getKey } from "./keyStore";
import { getSettings } from "./settings";
import { defaultToolRegistry } from "./tools";
import { UNTRUSTED_RESULT_TOOLS } from "./tools/getContextSource";
import { mapProviderError } from "./errors";
import { MAX_TOOL_STEPS } from "./agentLimits";
import { needsApproval } from "./types";
import { buildAttachedBlock } from "./context/resolve";
import { MAX_CONTEXT_CHARS } from "./context/schema";
import { UNTRUSTED_NOTICE } from "./context/untrusted";
import type { ChatMessage } from "./chatRequest";
import {
  redactFreeText,
  restoreFreeText,
  inspectAndFrameInput,
  scrubSensitiveOutput,
  scrubSensitiveValue,
  defaultClientRateLimiter,
  ClientRateLimitError,
} from "./guardrails";
import { profileStore } from "./cv/profileStore";
import { vacancyStore } from "./jobs/store";
import { searchVacancies } from "./rag/search";
import { citationSources, RetrievalSchema } from "./rag/context";
import { CareerTaskSchema, careerMessageContext, sameCareerContext } from "./skills/context";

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
  blocked?: boolean;
}

type DataStreamChunk =
  | { type: "text"; text: string }
  | { type: "tool_call"; call: StreamToolCall }
  | { type: "tool_result"; toolCallId: string; result: unknown }
  | { type: "error"; message: string };

/** Wraps a tool result for the model. Envelopes from context tools are kept as they are. */
export function toModelToolResult(result: unknown): unknown {
  if (isRecord(result) && result.trust === "untrusted") return result;
  return { trust: "tool_output", notice: UNTRUSTED_NOTICE, result: result ?? null };
}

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

  // Guardrail: each message the user sends (one reply, however many tool steps it
  // takes) counts against the per-session limit. A burst is refused here, before any
  // request, so a reply is never cut off half-way after an approved action has run.
  const rate = defaultClientRateLimiter.checkAndRecord();
  if (!rate.allowed) {
    throw new ClientRateLimitError(
      rate.error ?? "Rate limit reached. Please wait before sending another message.",
      rate.retryAfterMs,
    );
  }

  const settings = getSettings();
  const customProvider = settings.connection?.kind === "custom";
  const model = settings.selectedModel;
  const careerTask = context?.careerTask ? CareerTaskSchema.parse(context.careerTask) : undefined;
  const careerStamp = careerTask ? careerMessageContext(careerTask) : undefined;

  // Attached materials (job-context): sent as a separate, server-validated data block.
  const conversationId: string | undefined = context?.conversationId;
  const attached = conversationId && !careerTask
    ? buildAttachedBlock(conversationId)
    : { items: [], totalChars: 0, overBudget: false };
  if (attached.overBudget) {
    throw new Error(
      `Attached materials are ${attached.totalChars.toLocaleString()} characters; the limit is ${MAX_CONTEXT_CHARS.toLocaleString()}. Detach a source in the Context panel and try again.`,
    );
  }
  // Untrusted content is in this reply's context from the start if anything is attached.
  let tainted = attached.items.length > 0 || Boolean(careerTask);

  const clientTools = defaultToolRegistry.list().filter((t) => !careerTask || t.name === "search_vacancy_materials").map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.jsonSchema,
  }));

  const storedProfile = profileStore.load().profile;
  const combinedMapping: Record<string, string> = {};

  // Only user/assistant text goes back; the system prompt is server-owned.
  // User messages go through the guardrails exactly as integrated on master.
  const lastUserIndex = history.findLastIndex((message) => message.role === "user");
  let currentMessages: ChatMessage[] = history
    .filter((message, index) => sameCareerContext(message.career, careerStamp) || Boolean(careerTask && index === lastUserIndex))
    .filter((m) => (m.role === "user" || m.role === "assistant") && m.content.trim())
    .map((m) => {
      if (m.role === "user") {
        const { redactedText, mapping } = redactFreeText(m.content, storedProfile);
        Object.assign(combinedMapping, mapping);
        const { sanitizedText } = inspectAndFrameInput(redactedText);
        return { role: "user" as const, content: sanitizedText };
      }
      return { role: "assistant" as const, content: m.sources?.length
        ? `${m.content}\nPreviously retrieved source IDs (reference metadata): ${JSON.stringify(m.sources.map((source) => ({ sourceId: source.sourceId, title: source.title, url: source.url })))}`
        : m.content };
    });

  const question = [...history].reverse().find((message) => message.role === "user")?.content ?? "";
  const retrieval = careerTask ? undefined : searchVacancies(vacancyStore.list(), question);
  if (careerTask) yield { type: "sources", sources: [{ sourceId: careerTask.vacancy.id, title: careerTask.vacancy.title, url: careerTask.vacancy.sourceUrl, fetchedAt: careerTask.vacancy.fetchedAt, importedManually: careerTask.vacancy.importedManually }] };
  else if (retrieval?.fragments.length) yield { type: "sources", sources: citationSources(retrieval.fragments) };

  if (retrieval?.fragments.length) tainted = true;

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
        connection: settings.connection,
        tools: clientTools,
        contextSources: attached.items.length > 0 ? attached.items : undefined,
        retrieval,
        careerTask,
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
      const mapped = mapProviderError(detailedMsg ? new Error(detailedMsg) : errKind, key, customProvider);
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

        const blocked = Boolean(careerTask && !["search_vacancy_materials", "load_skill"].includes(chunk.call.toolName));
        const localTool = blocked ? undefined : defaultToolRegistry.get(chunk.call.toolName);
        // A write proposed after untrusted content entered this reply (or next to a call
        // that reads untrusted content in the same step) is flagged on its approval card.
        const writeTainted =
          tainted || calls.some(({ call }) => UNTRUSTED_RESULT_TOOLS.has(call.toolName));
        const pending: PendingToolCall = {
          call: chunk.call,
          blocked,
          localTool,
          serverResultReceived: false,
        };

        if (needsApproval(localTool?.risk)) {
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
            tainted: needsApproval(localTool?.risk) ? writeTainted : undefined,
          },
        ];

        if (localTool && needsApproval(localTool.risk) && pending.resolveApproval) {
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
        const mapped = mapProviderError(new Error(chunk.message), key, customProvider);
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
        if (needsApproval(pending.localTool?.risk)) {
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
            ? scrubSensitiveValue(pending.serverResult, key)
            : { error: toolError },
          error: toolError,
        };
      }

      throw streamError;
    }

    if (calls.length === 0) {
      break;
    }

    const results: Array<{ call: StreamToolCall; result: unknown }> = [];

    for (const pending of calls) {
      const { call, localTool } = pending;

      let toolResult: unknown;
      let toolError: string | undefined;
      let denied: boolean | undefined;
      const execContext = { ...context, toolCallId: call.toolCallId };

      if (pending.blocked) {
        toolError = `Tool "${call.toolName}" is unavailable in the active career skill.`;
        toolResult = { error: toolError };
      } else if (!localTool) {
        if (pending.serverResultReceived) {
          toolResult = pending.serverResult;
          if (UNTRUSTED_RESULT_TOOLS.has(call.toolName)) tainted = true;
        } else {
          toolError = `No server-side result was received for tool "${call.toolName}".`;
          toolResult = { error: toolError };
        }
      } else if (localTool.risk === "read") {
        const execution = await defaultToolRegistry.execute(
          localTool.name,
          call.args,
          execContext,
        );
        toolResult = execution.success
          ? execution.result
          : { error: execution.error };
        toolError = execution.error;
        if (execution.success && UNTRUSTED_RESULT_TOOLS.has(localTool.name)) tainted = true;
      } else {
        if (!pending.approvalPromise) {
          throw new Error(`Missing approval state for tool "${localTool.name}".`);
        }
        const approved = signal ? await new Promise<boolean>((resolve) => {
          const abort = () => resolve(false);
          if (signal.aborted) { resolve(false); return; }
          signal.addEventListener("abort", abort, { once: true });
          pending.approvalPromise!.then((value) => {
            signal.removeEventListener("abort", abort);
            resolve(value);
          });
        }) : await pending.approvalPromise;

        if (signal?.aborted) return;

        if (approved) {
          const execution = await defaultToolRegistry.execute(
            localTool.name,
            call.args,
            execContext,
          );
          toolResult = execution.success
            ? execution.result
            : { error: execution.error };
          toolError = execution.error;
          denied = false;
        } else {
          toolResult = { error: "Action denied by the user." };
          denied = true;
        }
      }

      // Guardrail: no key-like string from a tool result is shown, stored or sent back.
      toolResult = scrubSensitiveValue(toolResult, key);
      if (toolError) toolError = scrubSensitiveOutput(toolError, key);

      yield {
        type: "tool_result",
        toolCallId: call.toolCallId,
        toolName: call.toolName,
        result: toolResult,
        error: toolError,
        ...(denied !== undefined ? { denied } : {}),
      };

      if (["search_dou_vacancies", "search_vacancy_materials"].includes(call.toolName)) {
        const material = RetrievalSchema.safeParse(toolResult);
        if (material.success && material.data.fragments.length) {
          tainted = true;
          yield { type: "sources", sources: citationSources(material.data.fragments) };
        }
      }
      results.push({ call, result: toolResult });
    }

    if (signal?.aborted) break;

    // Tool calls and results go back as proper assistant/tool messages (never `system`).
    currentMessages = [
      ...currentMessages,
      {
        role: "assistant",
        content: [
          ...(accumulatedText ? [{ type: "text" as const, text: accumulatedText }] : []),
          ...results.map(({ call }) => ({
            type: "tool-call" as const,
            toolCallId: call.toolCallId,
            toolName: call.toolName,
            args: call.args,
          })),
        ],
      },
      {
        role: "tool",
        content: results.map(({ call, result }) => ({
          type: "tool-result" as const,
          toolCallId: call.toolCallId,
          toolName: call.toolName,
          result: toModelToolResult(result),
        })),
      },
    ];
  }
};
