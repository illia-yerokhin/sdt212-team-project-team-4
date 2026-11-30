import { z } from "zod";
import { MAX_MESSAGE_CHARS, MAX_HISTORY_MESSAGES } from "./limits";
import { MAX_TOOL_STEPS } from "./agentLimits";
import { ContextBlockSchema } from "./context/schema";
import { CareerTaskSchema } from "./skills/context";
import { RetrievalSchema } from "./rag/context";
import { ProviderConnectionSchema } from "./providerConfig";

/**
 * Shape of the /api/chat body. The client can no longer send `system` messages:
 * the system prompt is server-owned, and tool results travel as `tool` messages.
 */

const MAX_PART_CHARS = 40_000;
/** Tool calls the model may make in one step (MCP T4 handles all of them). */
export const MAX_PARALLEL_TOOL_CALLS = 10;
const ToolCallId = z.string().min(1).max(128);
const ToolName = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);

const TextPart = z.object({ type: z.literal("text"), text: z.string().max(MAX_PART_CHARS) });
const ToolCallPart = z.object({
  type: z.literal("tool-call"),
  toolCallId: ToolCallId,
  toolName: ToolName,
  args: z.record(z.string(), z.unknown()),
});
const ToolResultPart = z.object({
  type: z.literal("tool-result"),
  toolCallId: ToolCallId,
  toolName: ToolName,
  result: z.unknown(),
});

export const ChatMessageSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("user"), content: z.string().max(MAX_PART_CHARS) }),
  z.object({
    role: z.literal("assistant"),
    content: z.union([z.string().max(MAX_PART_CHARS), z.array(z.union([TextPart, ToolCallPart])).max(MAX_PARALLEL_TOOL_CALLS + 1)]),
  }),
  z.object({ role: z.literal("tool"), content: z.array(ToolResultPart).min(1).max(MAX_PARALLEL_TOOL_CALLS) }),
]);
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** History plus the assistant/tool pairs that one reply's tool steps add. */
export const MAX_REQUEST_MESSAGES = MAX_HISTORY_MESSAGES + 2 * MAX_TOOL_STEPS;

export const ToolDefSchema = z.object({
  name: ToolName,
  description: z.string().max(2000).optional(),
  parameters: z.record(z.string(), z.unknown()),
});

export const ChatRequestSchema = z.object({
  messages: z.array(ChatMessageSchema).min(1).max(MAX_REQUEST_MESSAGES),
  model: z.string().min(1).max(200).optional(),
  tools: z.array(ToolDefSchema).max(32).optional(),
  contextSources: ContextBlockSchema.optional(),
  careerTask: CareerTaskSchema.optional(),
  retrieval: RetrievalSchema.optional(),
  connection: ProviderConnectionSchema.optional(),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

/**
 * Room for what the browser guardrails add to a typed message before sending: the
 * <untrusted_data> frame around flagged input and placeholders that are longer than the
 * values they replace. The composer itself enforces MAX_MESSAGE_CHARS.
 */
export const GUARDRAIL_ALLOWANCE_CHARS = 600;

/** The newest user-typed message must respect the composer limit (plus guardrail framing). */
export function lastUserMessageError(messages: ChatMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "user") {
      if (!m.content.trim()) return "Message cannot be empty.";
      if (m.content.length > MAX_MESSAGE_CHARS + GUARDRAIL_ALLOWANCE_CHARS) {
        return `Message is too long. Maximum allowed length is ${MAX_MESSAGE_CHARS} characters.`;
      }
      return null;
    }
  }
  return "The conversation has no user message.";
}
