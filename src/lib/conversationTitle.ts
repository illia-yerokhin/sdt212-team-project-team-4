export const MAX_TITLE_CHARS = 80;
export const DEFAULT_TITLE = "New Conversation";

/** Cleans a title typed by the user or proposed by the agent; null when nothing is left. */
export function normalizeTitle(raw: string): string | null {
  const title = raw.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_CHARS).trim();
  return title || null;
}
