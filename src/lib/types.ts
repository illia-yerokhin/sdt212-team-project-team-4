import type { CareerSelection, CareerMessageContext } from "./skills/context";

export type Role = "user" | "assistant" | "system";

/**
 * What a tool can do, shown as its label in the chat:
 * - read: only reads data the conversation may already use; runs at once.
 * - write: changes the user's data (renames a chat, saves vacancies); needs approval.
 * - privacy: shares private data with the model (the CV, an unattached material); needs approval.
 */
export type ToolRisk = "read" | "write" | "privacy";
export const TOOL_RISKS: readonly ToolRisk[] = ["read", "write", "privacy"];

/** Write and privacy tools wait for the user to press Approve. */
export function needsApproval(risk: ToolRisk | undefined): boolean {
  return risk === "write" || risk === "privacy";
}
export type ToolRunsOn = "client" | "server";

export interface CitationSource {
  sourceId: string;
  title: string;
  url: string;
  fetchedAt: number;
  importedManually: boolean;
}

export interface ToolCallRecord {
  toolCallId: string;
  toolName: string;
  args: any;
  risk: ToolRisk;
  result?: any;
  status: "pending_approval" | "approved" | "denied" | "executing" | "completed" | "failed";
  error?: string;
  /** The reply had received untrusted content before this call was proposed. */
  tainted?: boolean;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  toolCalls?: ToolCallRecord[];
  /**
   * Text the assistant wrote between tool steps. Shown in the collapsed work log,
   * not as the answer. `beforeTool` is the index of the tool call that followed it.
   */
  processNotes?: ProcessNote[];
  sources?: CitationSource[];
  career?: CareerMessageContext;
  /** CV evidence a career-skill answer cited, kept so its references render as readable chips. */
  cvEvidence?: Array<{ ref: string; label: string; text: string }>;
}

export interface ProcessNote {
  beforeTool: number;
  text: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  careerSelection?: CareerSelection;
}

export type ErrorKind =
  | "invalid_key"
  | "no_credit"
  | "rate_limit"
  | "provider_unavailable"
  | "network_error"
  | "validation_error"
  | "general_error";

export interface ChatError {
  kind: ErrorKind;
  message: string;
  isKeyError?: boolean;
}
