import { z } from "zod";
import { ToolDefinition, ToolContext } from "./registry";
import { sourceStore } from "../context/sourceStore";
import { MAX_SOURCE_CHARS } from "../context/schema";
import { UntrustedEnvelope, wrapUntrusted } from "../context/untrusted";

const ArgsSchema = z.object({
  id: z.string().trim().regex(/^src_[a-z0-9_]+$/, "Use the id of a saved material from list_context_sources (for the CV use request_cv_access)."),
  reason: z.string().trim().min(3).max(200),
});

export type RequestSourceAccessArgs = z.infer<typeof ArgsSchema>;

/**
 * Lets the agent ask to read a saved material that is not attached to this
 * conversation. It is a `privacy` tool, so nothing is read until the user presses
 * Approve. Approving attaches the material to the conversation and returns it.
 */
export const requestSourceAccessTool: ToolDefinition<RequestSourceAccessArgs, UntrustedEnvelope> = {
  name: "request_source_access",
  description:
    "Ask the user to let you read a saved material that is not attached to this conversation (attached: false in list_context_sources). The user approves or denies in the chat; on approval the material is attached and you receive its text. Ask only for materials the user's request needs. For the CV use request_cv_access instead.",
  parameters: ArgsSchema,
  jsonSchema: {
    type: "object",
    properties: {
      id: { type: "string", description: "Id of the saved material (src_…) from list_context_sources." },
      reason: { type: "string", description: "One short sentence shown to the user: why you need this material." },
    },
    required: ["id", "reason"],
    additionalProperties: false,
  },
  // Gives the model a material the user did not attach: needs approval.
  risk: "privacy",
  runsOn: "client",
  execute: ({ id }, context?: ToolContext) => {
    const conversationId: string | undefined = context?.conversationId;
    if (!conversationId) throw new Error("Missing conversation id in execution context.");
    const source = sourceStore.get(id);
    if (!source) throw new Error(`No saved material with id "${id}".`);
    sourceStore.setAttached(conversationId, id, true);
    return wrapUntrusted(
      { id: source.id, title: source.title, kind: source.kind, origin: source.origin },
      source.text,
      MAX_SOURCE_CHARS
    );
  },
};
