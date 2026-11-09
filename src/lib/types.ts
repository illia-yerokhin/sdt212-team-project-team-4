export type Role = "user" | "assistant" | "system";

export type ToolRisk = "read" | "write";
export type ToolRunsOn = "client" | "server";

export interface ToolCallRecord {
  toolCallId: string;
  toolName: string;
  args: any;
  risk: ToolRisk;
  result?: any;
  status: "pending_approval" | "approved" | "denied" | "executing" | "completed" | "failed";
  error?: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  toolCalls?: ToolCallRecord[];
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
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
