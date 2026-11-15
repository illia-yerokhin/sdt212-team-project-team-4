import { CitationSource, Message, ToolRisk } from "./types";

export interface TextEvent {
  type: "text";
  text: string;
}

export interface ToolCallEvent {
  type: "tool_call";
  toolCallId: string;
  toolName: string;
  args: any;
  risk: ToolRisk;
  /** Untrusted content (attached materials, read sources) was in this reply's context. */
  tainted?: boolean;
}

export interface ToolResultEvent {
  type: "tool_result";
  toolCallId: string;
  toolName: string;
  result?: any;
  error?: string;
  /** The user denied a write tool. */
  denied?: boolean;
}

export interface ToolApprovalEvent {
  type: "tool_approval";
  toolCallId: string;
  toolName: string;
  args: any;
  resolve: (approved: boolean) => void;
}

export interface SourcesEvent {
  type: "sources";
  sources: CitationSource[];
}

export type ResponderEvent = TextEvent | ToolCallEvent | ToolResultEvent | ToolApprovalEvent | SourcesEvent;

export interface ResponderParams {
  history: Message[];
  signal?: AbortSignal;
  onEvent?: (event: ResponderEvent) => void;
  context?: any;
}

export type Responder = (params: ResponderParams) => AsyncIterable<ResponderEvent>;
