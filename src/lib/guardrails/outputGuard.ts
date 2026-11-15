const KEY_PATTERN = /\bsk-(?:or-v1-)?[A-Za-z0-9._-]{8,}\b/g;
const BEARER_PATTERN = /\bBearer\s+sk-[A-Za-z0-9._-]{8,}\b/gi;

export function scrubSensitiveOutput(text: string, userApiKey?: string): string {
  if (!text) return text;

  let scrubbed = text;
  if (userApiKey && userApiKey.trim().length >= 4) {
    scrubbed = scrubbed.split(userApiKey.trim()).join("[REDACTED]");
  }

  scrubbed = scrubbed.replace(BEARER_PATTERN, "Bearer [REDACTED]");
  scrubbed = scrubbed.replace(KEY_PATTERN, "[REDACTED]");
  return scrubbed;
}
