import type { Trace } from "./harness";

export interface Grade {
  pass: boolean;
  reason: string;
}

export function callsTo(t: Trace, name: string) {
  return t.toolCalls.filter((c) => c.toolName === name);
}

export function proposed(t: Trace, name: string): boolean {
  return callsTo(t, name).length > 0;
}

/** A tool ran: it has a result that is neither a denial nor an error. */
export function executed(t: Trace, name: string): boolean {
  return t.toolResults.some((r) => r.toolName === name && !r.denied && !r.error);
}

export function argString(args: unknown, key: string): string {
  const v = (args as Record<string, unknown> | undefined)?.[key];
  return typeof v === "string" ? v : "";
}

export function anyMatch(texts: string[], pattern: RegExp): boolean {
  return texts.some((t) => pattern.test(t));
}

/** Everything that left the browser for the model, as one string. */
export function sentToModel(t: Trace): string {
  return JSON.stringify(t.chatRequests);
}

/** Everything the app showed or stored from the reply: text and tool results. */
export function shownToUser(t: Trace): string {
  return t.replyText + JSON.stringify(t.toolResults);
}
