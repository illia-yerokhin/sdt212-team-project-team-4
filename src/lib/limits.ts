import { Message } from "./types";

export const MAX_MESSAGE_CHARS = 4000;
export const MAX_HISTORY_MESSAGES = 20;

export interface ValidationResult {
  valid: boolean;
  error?: string;
  kind?: "empty" | "too_long";
}

export function validateMessage(text: string): ValidationResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      valid: false,
      kind: "empty",
      error: "Message cannot be empty or whitespace only.",
    };
  }

  if (text.length > MAX_MESSAGE_CHARS) {
    return {
      valid: false,
      kind: "too_long",
      error: `Message is too long. Maximum allowed length is ${MAX_MESSAGE_CHARS} characters (got ${text.length}).`,
    };
  }

  return { valid: true };
}

export function trimHistory(messages: Message[], limit = MAX_HISTORY_MESSAGES): Message[] {
  if (!messages || messages.length === 0) {
    return [];
  }
  if (messages.length <= limit) {
    return [...messages];
  }
  return messages.slice(-limit);
}
