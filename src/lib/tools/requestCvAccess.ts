import { z } from "zod";
import { ToolDefinition } from "./registry";
import { loadProfileSource } from "../context/profileSource";
import { sourceStore } from "../context/sourceStore";
import { MAX_SOURCE_CHARS } from "../context/schema";
import { UntrustedEnvelope, wrapUntrusted } from "../context/untrusted";

const ArgsSchema = z.object({
  reason: z.string().trim().min(3).max(200),
});

export type RequestCvAccessArgs = z.infer<typeof ArgsSchema>;

/**
 * Lets the agent ask the user to share their private-safe CV. It is a `privacy` tool,
 * so nothing happens until the user presses Approve on the card. Approving turns on
 * "Share my CV" (the same switch as in the Context panel) and returns the redacted CV.
 */
export const requestCvAccessTool: ToolDefinition<RequestCvAccessArgs, UntrustedEnvelope> = {
  name: "request_cv_access",
  description:
    "Ask the user to share their private-safe CV profile (personal details replaced with placeholders) when you need it and list_context_sources shows profileShared: false. The user approves or denies in the chat; on approval you receive the CV. Use only when the user's request needs their CV.",
  parameters: ArgsSchema,
  jsonSchema: {
    type: "object",
    properties: {
      reason: { type: "string", description: "One short sentence shown to the user: why you need the CV." },
    },
    required: ["reason"],
    additionalProperties: false,
  },
  // Shares the redacted CV with the model and turns on CV sharing: needs approval.
  risk: "privacy",
  runsOn: "client",
  execute: () => {
    const profile = loadProfileSource();
    if (!profile) {
      throw new Error("The user has no CV profile yet. Ask them to create one on the CV page (/cv), then try again.");
    }
    sourceStore.setShareProfile(true);
    return wrapUntrusted(
      { id: profile.id, title: profile.title, kind: profile.kind, origin: profile.origin },
      profile.text,
      MAX_SOURCE_CHARS
    );
  },
};
