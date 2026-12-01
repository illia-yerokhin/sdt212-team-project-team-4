import { needsApproval, type Message, type ToolCallRecord } from "./types";

/**
 * Splits an assistant reply into its work log (tool steps and the text written
 * between them) and the final answer, so the UI can collapse the first and render
 * the second in full.
 */

/** Called when a tool call arrives: text written so far was a step note, not the answer. */
export function moveTextToProcess(message: Message): Message {
  if (!message.content.trim()) return { ...message, content: "" };
  return {
    ...message,
    content: "",
    processNotes: [...(message.processNotes ?? []), { beforeTool: message.toolCalls?.length ?? 0, text: message.content }],
  };
}

/**
 * Called when the reply ends. If the model wrote no text after its last tool step,
 * its last note was the answer (e.g. "Here is your quiz"), so it is shown as such.
 */
export function finalizeProcess(message: Message): Message {
  const notes = message.processNotes ?? [];
  if (message.content.trim() || notes.length === 0) return message;
  const last = notes[notes.length - 1];
  return { ...message, content: last.text, processNotes: notes.slice(0, -1) };
}

/** Cards the user must see or act on stay outside the collapsed log. */
export function isPinnedToolCall(tc: ToolCallRecord): boolean {
  return tc.toolName === "create_quiz" || needsApproval(tc.risk);
}

const LABELS: Record<string, [running: string, done: string]> = {
  list_context_sources: ["Checking saved materials", "Checked saved materials"],
  get_context_source: ["Reading", "Read"],
  fetch_job_posting: ["Fetching the job posting", "Fetched the job posting"],
  list_interview_topics: ["Looking up interview topics", "Looked up interview topics"],
  get_current_datetime: ["Checking the date", "Checked the date"],
  create_quiz: ["Building a quiz", "Built a quiz"],
  rename_conversation: ["Renaming the conversation", "Renamed the conversation"],
  request_cv_access: ["Asking to read your CV", "Read your shared CV"],
  request_source_access: ["Asking to read a saved material", "Read a saved material"],
};

function sourceTitle(tc: ToolCallRecord): string {
  const fromResult = tc.result?.source?.title;
  if (typeof fromResult === "string" && fromResult) return `“${fromResult}”`;
  if (tc.args?.id === "profile") return "your CV";
  return "a saved material";
}

export function stepLabel(tc: ToolCallRecord): string {
  const [running, done] = LABELS[tc.toolName] ?? [`Running ${tc.toolName}`, `Ran ${tc.toolName}`];
  const suffix = tc.toolName === "get_context_source" ? ` ${sourceTitle(tc)}` : "";
  switch (tc.status) {
    case "executing":
    case "approved":
      return `${running}${suffix}…`;
    case "pending_approval":
      return `Waiting for approval: ${running.toLowerCase()}${suffix}`;
    case "failed":
      return `${running}${suffix} failed`;
    case "denied":
      return `Denied: ${running.toLowerCase()}${suffix}`;
    default:
      return `${done}${suffix}`;
  }
}
